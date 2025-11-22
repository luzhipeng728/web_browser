const Docker = require('dockerode');
const path = require('path');
const fs = require('fs');
const net = require('net');
const { Profile, ActiveContainer } = require('./db');

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

// 域名配置：支持环境变量或默认IP
const DOMAIN = process.env.BROWSER_FARM_DOMAIN || 'browser.luzhipeng.com';
const PUBLIC_IP = process.env.PUBLIC_IP || '172.93.101.237';

// Range of ports to use for Neko instances (TCP)
const START_PORT = 20000;
const MAX_TCP_PORT = 21000; // Allow 1000 concurrent instances
const END_PORT = 30000;

// Base UDP port for WebRTC (Start after TCP range)
const UDP_BASE = 21001;
const UDP_RANGE_SIZE = 10; // Ports per instance

// 检查端口是否实际可用
const isPortAvailable = (port) => {
    return new Promise((resolve) => {
        const server = net.createServer();
        server.once('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                resolve(false);
            } else {
                resolve(false);
            }
        });
        server.once('listening', () => {
            server.close();
            resolve(true);
        });
        server.listen(port, '0.0.0.0');
    });
};

const findFreePort = async () => {
    const activeContainers = await ActiveContainer.findAll();
    const usedPorts = activeContainers.map(c => c.port);

    for (let port = START_PORT; port <= MAX_TCP_PORT; port++) {
        // 先检查数据库中是否被使用
        if (usedPorts.includes(port)) {
            continue;
        }
        // 再检查端口是否实际可用
        const available = await isPortAvailable(port);
        if (available) {
            return port;
        }
    }
    throw new Error('No free ports available');
};

const IMAGE_NAME = 'neko-custom:latest';

const startProfile = async (profileId) => {
    const profile = await Profile.findByPk(profileId);
    if (!profile) throw new Error('Profile not found');

    const existing = await ActiveContainer.findOne({ where: { profileId } });
    if (existing) {
        try {
            const container = docker.getContainer(existing.containerId);
            await container.inspect();

            // 构建连接信息
            const connectionInfo = {
                port: profile.port,
                password: 'neko',
                status: 'running'
            };

            // 如果配置了域名，使用域名URL；否则使用IP
            if (DOMAIN) {
                connectionInfo.url = `https://p${profile.port}.${DOMAIN}/?pwd=admin&usr=admin`;
            } else {
                connectionInfo.url = `http://${PUBLIC_IP}:${profile.port}/?pwd=admin&usr=admin`;
            }

            return connectionInfo;
        } catch (e) {
            await existing.destroy();
        }
    }

    const port = profile.port;
    const udpStart = UDP_BASE + (port - START_PORT) * UDP_RANGE_SIZE;
    const udpEnd = udpStart + UDP_RANGE_SIZE - 1;
    const udpRange = `${udpStart}-${udpEnd}`;

    const profileDir = path.resolve(__dirname, `../data/profiles/${profileId}`);
    if (!fs.existsSync(profileDir)) {
        fs.mkdirSync(profileDir, { recursive: true });
        fs.chmodSync(profileDir, 0o777);
    }

    const env = [
        `NEKO_PASSWORD=neko`,
        `NEKO_PASSWORD_ADMIN=admin`,
        `NEKO_ICELITE=1`,
        `NEKO_IMPLICIT_CONTROL=1`,
        `NEKO_CLIPBOARD=1`,
        `NEKO_NAT1TO1=${PUBLIC_IP}`,
        `NEKO_EPR=${udpRange}`,
        `NEKO_SCREEN=1920x1080@30`,
        `NEKO_BIND=:8080`,
        `DISPLAY=:1`,
        `HOME=/data/home`,
        `NEKO_AUDIO_CODEC=`
    ];

    const portBindings = {
        '8080/tcp': [{ HostPort: String(port) }]
    };

    // Bind UDP ports
    const exposedPorts = { '8080/tcp': {} };
    for (let i = udpStart; i <= udpEnd; i++) {
        portBindings[`${i}/udp`] = [{ HostPort: String(i) }];
        exposedPorts[`${i}/udp`] = {};
    }

    console.log(`Starting container for ${profile.name} on TCP ${port}, UDP ${udpRange}`);

    const container = await docker.createContainer({
        Image: IMAGE_NAME,
        name: `neko-${profileId.split('-')[0]}-${port}`,
        Env: env,
        HostConfig: {
            PortBindings: portBindings,
            Binds: [
                `${profileDir}:/home/neko/.config/google-chrome`,
                `/dev/shm:/dev/shm`
            ],
            CapAdd: ['SYS_ADMIN'],
            Dns: ['8.8.8.8']
        },
        ExposedPorts: exposedPorts
    });

    await container.start();

    await ActiveContainer.create({
        containerId: container.id,
        profileId,
        port
    });

    // 构建连接信息
    const connectionInfo = {
        port,
        password: 'neko',
        status: 'started'
    };

    // 如果配置了域名，使用域名URL；否则使用IP
    if (DOMAIN) {
        connectionInfo.url = `https://p${port}.${DOMAIN}/?pwd=admin&usr=admin`;
    } else {
        connectionInfo.url = `http://${PUBLIC_IP}:${port}/?pwd=admin&usr=admin`;
    }

    return connectionInfo;
};

const stopProfile = async (profileId) => {
    const active = await ActiveContainer.findOne({ where: { profileId } });
    if (!active) return;

    try {
        const container = docker.getContainer(active.containerId);
        await container.stop();
        await container.remove();
    } catch (e) {
        console.warn('Container error:', e.message);
    }

    await active.destroy();
    return { status: 'stopped' };
};

module.exports = { startProfile, stopProfile };