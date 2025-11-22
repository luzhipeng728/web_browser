const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { initDb, Profile, ActiveContainer } = require('./db');
const { startProfile, stopProfile } = require('./docker-manager');
const { generateFingerprint } = require('./fingerprint-generator');

const app = express();
const PORT = 7001;

app.use(cors());
app.use(bodyParser.json());

// Port allocation
const START_PORT = 20000;
const MAX_TCP_PORT = 21000;

const findNextAvailablePort = async () => {
    const allProfiles = await Profile.findAll({ attributes: ['port'], order: [['port', 'ASC']] });
    const usedPorts = allProfiles.map(p => p.port);

    for (let port = START_PORT; port <= MAX_TCP_PORT; port++) {
        if (!usedPorts.includes(port)) {
            return port;
        }
    }
    throw new Error('No available ports');
};

// Routes

// Get all profiles
app.get('/api/profiles', async (req, res) => {
    const profiles = await Profile.findAll();
    const active = await ActiveContainer.findAll();

    const result = profiles.map(p => {
        const a = active.find(ac => ac.profileId === p.id);
        return {
            ...p.toJSON(),
            status: a ? 'running' : 'stopped'
        };
    });

    res.json(result);
});

// Create profile
app.post('/api/profiles', async (req, res) => {
    try {
        const { name, proxy, osType } = req.body;

        // Allocate a fixed port for this profile
        const port = await findNextAvailablePort();

        // Generate complete fingerprint
        const fingerprint = generateFingerprint(osType || 'windows');

        const profile = await Profile.create({
            name,
            proxy,
            osType: osType || 'windows',
            port,
            ...fingerprint
        });
        res.json(profile);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Update profile
app.put('/api/profiles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const profile = await Profile.findByPk(id);
        if (!profile) return res.status(404).json({ error: 'Not found' });
        
        await profile.update(req.body);
        res.json(profile);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Start profile
app.post('/api/profiles/:id/start', async (req, res) => {
    try {
        const result = await startProfile(req.params.id);
        res.json(result);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

// Stop profile
app.post('/api/profiles/:id/stop', async (req, res) => {
    try {
        const result = await stopProfile(req.params.id);
        res.json(result);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Delete profile
app.delete('/api/profiles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const profile = await Profile.findByPk(id);
        if (!profile) return res.status(404).json({ error: 'Not found' });

        // Stop container if running
        const active = await ActiveContainer.findOne({ where: { profileId: id } });
        if (active) {
            await stopProfile(id);
        }

        // Delete profile directory
        const fs = require('fs');
        const path = require('path');
        const profileDir = path.resolve(__dirname, `../data/profiles/${id}`);
        if (fs.existsSync(profileDir)) {
            fs.rmSync(profileDir, { recursive: true, force: true });
        }

        await profile.destroy();
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Caddy on-demand TLS 域名验证接口
app.get('/caddy/check-domain', (req, res) => {
    const domain = req.query.domain;

    // 允许的域名模式
    const allowedPatterns = [
        /^browser\.luzhipeng\.com$/,
        /^api\.browser\.luzhipeng\.com$/,
        /^p\d+\.browser\.luzhipeng\.com$/
    ];

    const isAllowed = allowedPatterns.some(pattern => pattern.test(domain));

    if (isAllowed) {
        res.status(200).send('OK');
    } else {
        res.status(403).send('Forbidden');
    }
});

// Start Server
initDb().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
});
