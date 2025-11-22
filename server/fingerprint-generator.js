const UserAgent = require('user-agents');

// Chrome versions (recent stable versions)
const CHROME_VERSIONS = [
    '120.0.6099.109', '120.0.6099.130', '120.0.6099.199',
    '121.0.6167.85', '121.0.6167.139', '121.0.6167.160',
    '122.0.6261.94', '122.0.6261.112', '122.0.6261.128'
];

// Screen resolutions
const SCREEN_RESOLUTIONS = {
    common: [
        { width: 1920, height: 1080 },
        { width: 1366, height: 768 },
        { width: 1440, height: 900 },
        { width: 1536, height: 864 },
        { width: 2560, height: 1440 }
    ],
    macos: [
        { width: 1440, height: 900 },
        { width: 1680, height: 1050 },
        { width: 1920, height: 1080 },
        { width: 2560, height: 1440 },
        { width: 2880, height: 1800 }
    ],
    windows: [
        { width: 1920, height: 1080 },
        { width: 1366, height: 768 },
        { width: 1536, height: 864 },
        { width: 2560, height: 1440 },
        { width: 1600, height: 900 }
    ]
};

// GPU renderers
const GPU_RENDERERS = {
    windows: [
        'ANGLE (NVIDIA GeForce GTX 1660 Ti Direct3D11 vs_5_0 ps_5_0)',
        'ANGLE (NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)',
        'ANGLE (AMD Radeon RX 580 Series Direct3D11 vs_5_0 ps_5_0)',
        'ANGLE (Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)',
        'ANGLE (NVIDIA GeForce RTX 2060 Direct3D11 vs_5_0 ps_5_0)'
    ],
    macos: [
        'ANGLE (Apple, Apple M1, OpenGL 4.1)',
        'ANGLE (Apple, Apple M2, OpenGL 4.1)',
        'ANGLE (Intel Inc., Intel Iris Plus Graphics 655, OpenGL 4.1)',
        'ANGLE (AMD, AMD Radeon Pro 5500M, OpenGL 4.1)',
        'ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)'
    ]
};

const VENDORS = {
    windows: 'Google Inc. (NVIDIA)',
    macos: 'Google Inc. (Apple)'
};

// Hardware concurrency (CPU cores)
const HARDWARE_CONCURRENCY = {
    low: [2, 4],
    medium: [6, 8],
    high: [12, 16]
};

// Device memory (GB)
const DEVICE_MEMORY = [4, 8, 16, 32];

// Platform strings
const PLATFORMS = {
    windows: 'Win32',
    macos: 'MacIntel',
    linux: 'Linux x86_64'
};

// Generate realistic timezone
const TIMEZONES = [
    'America/New_York', 'America/Chicago', 'America/Los_Angeles',
    'Europe/London', 'Europe/Paris', 'Europe/Berlin',
    'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Singapore'
];

// Languages
const LANGUAGES = {
    us: ['en-US', 'en'],
    uk: ['en-GB', 'en'],
    cn: ['zh-CN', 'zh'],
    jp: ['ja-JP', 'ja']
};

function randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function generateUserAgent(osType) {
    const chromeVersion = randomChoice(CHROME_VERSIONS);
    const platform = PLATFORMS[osType] || PLATFORMS.windows;

    let osString;
    if (osType === 'windows') {
        osString = 'Windows NT 10.0; Win64; x64';
    } else if (osType === 'macos') {
        const macVersions = ['10_15_7', '11_6_0', '12_3_1', '13_0_0'];
        osString = `Macintosh; Intel Mac OS X ${randomChoice(macVersions)}`;
    } else {
        osString = 'X11; Linux x86_64';
    }

    return `Mozilla/5.0 (${osString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/537.36`;
}

function generateFingerprint(osType = 'windows') {
    const resolution = randomChoice(SCREEN_RESOLUTIONS[osType] || SCREEN_RESOLUTIONS.common);
    const userAgent = generateUserAgent(osType);
    const platform = PLATFORMS[osType] || PLATFORMS.windows;
    const vendor = VENDORS[osType] || VENDORS.windows;
    const renderer = randomChoice(GPU_RENDERERS[osType] || GPU_RENDERERS.windows);

    // Hardware specs
    const hardwareConcurrency = randomChoice([...HARDWARE_CONCURRENCY.low, ...HARDWARE_CONCURRENCY.medium, ...HARDWARE_CONCURRENCY.high]);
    const deviceMemory = randomChoice(DEVICE_MEMORY);

    // Canvas noise seed
    const canvasNoise = Math.random();

    // WebGL noise
    const webglNoise = Math.random();

    // Audio context noise
    const audioNoise = Math.random();

    // Timezone
    const timezone = randomChoice(TIMEZONES);

    // Languages
    const languages = randomChoice(Object.values(LANGUAGES));

    // Fonts (common fonts to avoid fingerprinting)
    const fonts = [
        'Arial', 'Verdana', 'Helvetica', 'Times New Roman', 'Courier New',
        'Georgia', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS',
        'Trebuchet MS', 'Impact'
    ];

    return {
        userAgent,
        platform,
        vendor,
        renderer,
        screenResolution: `${resolution.width}x${resolution.height}`,
        windowSize: `${resolution.width},${resolution.height}`,
        hardwareConcurrency,
        deviceMemory,
        canvasNoise,
        webglNoise,
        audioNoise,
        timezone,
        languages: languages.join(','),
        fonts: fonts.join(','),
        // Add additional fingerprint data
        webdriver: false,
        colorDepth: 24,
        pixelDepth: 24,
        doNotTrack: null // Null is more common than '1' or '0'
    };
}

module.exports = { generateFingerprint, generateUserAgent };
