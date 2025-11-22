const puppeteer = require('rebrowser-puppeteer');

(async () => {
    const display = process.env.DISPLAY || ':1';
    const profilePath = '/home/neko/.config/google-chrome';
    const proxy = process.env.PROXY_SERVER;
    const userAgent = process.env.USER_AGENT;
    const windowSize = process.env.WINDOW_SIZE || '1920,1080';
    const [width, height] = windowSize.split(',').map(Number);

    // Advanced fingerprint parameters
    const platform = process.env.PLATFORM || 'Win32';
    const vendor = process.env.VENDOR || 'Google Inc.';
    const renderer = process.env.RENDERER || 'ANGLE (NVIDIA)';
    const hardwareConcurrency = parseInt(process.env.HARDWARE_CONCURRENCY) || 4;
    const deviceMemory = parseInt(process.env.DEVICE_MEMORY) || 8;
    const canvasNoise = parseFloat(process.env.CANVAS_NOISE) || 0;
    const webglNoise = parseFloat(process.env.WEBGL_NOISE) || 0;
    const audioNoise = parseFloat(process.env.AUDIO_NOISE) || 0;
    const timezone = process.env.TIMEZONE || 'America/New_York';
    const languages = process.env.LANGUAGES || 'en-US,en';
    const screenResolution = process.env.SCREEN_RESOLUTION || windowSize;

    console.log('Starting Chrome with fingerprint:', {
        display, profilePath, proxy, userAgent, windowSize,
        platform, vendor, renderer, hardwareConcurrency, deviceMemory,
        timezone, languages
    });

    const args = [
        '--no-sandbox',
        '--disable-gpu',
        '--disable-setuid-sandbox',
        '--start-maximized',
        `--window-size=${width},${height}`,
        `--window-position=0,0`,
        '--disable-infobars',
        '--disable-notifications',
        '--disable-offer-store-unmasked-wallet-cards',
        '--disable-offer-upload-credit-cards',
        // Security & Privacy flags to prevent Google data collection
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-sync',
        '--disable-background-networking',
        '--disable-default-apps',
        '--disable-extensions',
        '--disable-component-update',
        '--disable-breakpad',
        '--disable-domain-reliability',
        '--disable-client-side-phishing-detection',
        '--disable-features=TranslateUI,OptimizationHints,MediaRouter',
        '--disable-ipc-flooding-protection',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-hang-monitor',
        '--disable-prompt-on-repost',
        '--disable-background-timer-throttling',
        '--disable-features=IsolateOrigins,site-per-process',
        `--lang=${languages.split(',')[0]}`
    ];

    if (proxy) {
        args.push(`--proxy-server=${proxy}`);
    }
    if (userAgent) {
        args.push(`--user-agent=${userAgent}`);
    }

    try {
        const browser = await puppeteer.launch({
            executablePath: '/usr/bin/google-chrome-stable',
            headless: false,
            userDataDir: profilePath,
            args: args,
            defaultViewport: null,
            ignoreDefaultArgs: ['--enable-automation'],
            env: {
                ...process.env,
                DISPLAY: display,
                TZ: timezone
            }
        });

        console.log('Browser launched. Applying advanced fingerprint spoofing...');

        // Get all pages (including about:blank)
        const pages = await browser.pages();
        const page = pages[0];

        // Inject advanced fingerprint spoofing scripts
        await page.evaluateOnNewDocument((fingerprintData) => {
            // Override navigator properties
            Object.defineProperty(navigator, 'platform', {
                get: () => fingerprintData.platform
            });

            Object.defineProperty(navigator, 'hardwareConcurrency', {
                get: () => fingerprintData.hardwareConcurrency
            });

            Object.defineProperty(navigator, 'deviceMemory', {
                get: () => fingerprintData.deviceMemory
            });

            Object.defineProperty(navigator, 'languages', {
                get: () => fingerprintData.languages.split(',')
            });

            Object.defineProperty(navigator, 'webdriver', {
                get: () => false
            });

            // Override vendor
            Object.defineProperty(navigator, 'vendor', {
                get: () => fingerprintData.vendor
            });

            // Canvas fingerprint spoofing with noise
            const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
            const originalToBlob = HTMLCanvasElement.prototype.toBlob;
            const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;

            const addCanvasNoise = (canvas, context) => {
                if (fingerprintData.canvasNoise > 0) {
                    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
                    for (let i = 0; i < imageData.data.length; i += 4) {
                        const noise = (Math.random() - 0.5) * fingerprintData.canvasNoise * 10;
                        imageData.data[i] = Math.min(255, Math.max(0, imageData.data[i] + noise));
                        imageData.data[i + 1] = Math.min(255, Math.max(0, imageData.data[i + 1] + noise));
                        imageData.data[i + 2] = Math.min(255, Math.max(0, imageData.data[i + 2] + noise));
                    }
                    context.putImageData(imageData, 0, 0);
                }
            };

            HTMLCanvasElement.prototype.toDataURL = function() {
                const context = this.getContext('2d');
                if (context) addCanvasNoise(this, context);
                return originalToDataURL.apply(this, arguments);
            };

            CanvasRenderingContext2D.prototype.getImageData = function() {
                const imageData = originalGetImageData.apply(this, arguments);
                if (fingerprintData.canvasNoise > 0) {
                    for (let i = 0; i < imageData.data.length; i += 4) {
                        const noise = (Math.random() - 0.5) * fingerprintData.canvasNoise * 10;
                        imageData.data[i] = Math.min(255, Math.max(0, imageData.data[i] + noise));
                    }
                }
                return imageData;
            };

            // WebGL fingerprint spoofing
            const getParameter = WebGLRenderingContext.prototype.getParameter;
            WebGLRenderingContext.prototype.getParameter = function(parameter) {
                if (parameter === 37445) { // UNMASKED_VENDOR_WEBGL
                    return fingerprintData.vendor;
                }
                if (parameter === 37446) { // UNMASKED_RENDERER_WEBGL
                    return fingerprintData.renderer;
                }
                return getParameter.apply(this, arguments);
            };

            // WebGL2 support
            if (typeof WebGL2RenderingContext !== 'undefined') {
                const getParameter2 = WebGL2RenderingContext.prototype.getParameter;
                WebGL2RenderingContext.prototype.getParameter = function(parameter) {
                    if (parameter === 37445) {
                        return fingerprintData.vendor;
                    }
                    if (parameter === 37446) {
                        return fingerprintData.renderer;
                    }
                    return getParameter2.apply(this, arguments);
                };
            }

            // Audio Context fingerprint spoofing
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                const originalCreateAnalyser = AudioContext.prototype.createAnalyser;
                AudioContext.prototype.createAnalyser = function() {
                    const analyser = originalCreateAnalyser.apply(this, arguments);
                    const originalGetFloatFrequencyData = analyser.getFloatFrequencyData;
                    analyser.getFloatFrequencyData = function(array) {
                        originalGetFloatFrequencyData.apply(this, arguments);
                        if (fingerprintData.audioNoise > 0) {
                            for (let i = 0; i < array.length; i++) {
                                array[i] += (Math.random() - 0.5) * fingerprintData.audioNoise * 0.1;
                            }
                        }
                        return array;
                    };
                    return analyser;
                };
            }

            // Screen properties
            const [screenWidth, screenHeight] = fingerprintData.screenResolution.split('x').map(Number);
            Object.defineProperty(screen, 'width', {
                get: () => screenWidth
            });
            Object.defineProperty(screen, 'height', {
                get: () => screenHeight
            });
            Object.defineProperty(screen, 'availWidth', {
                get: () => screenWidth
            });
            Object.defineProperty(screen, 'availHeight', {
                get: () => screenHeight - 40 // Taskbar
            });

            // Timezone spoofing
            Date.prototype.getTimezoneOffset = function() {
                // This is a simplified version, real implementation would parse timezone properly
                return 0;
            };

            // Remove automation indicators
            delete navigator.__proto__.webdriver;

            // Chrome runtime override
            if (window.chrome) {
                window.chrome.runtime = {
                    connect: () => {},
                    sendMessage: () => {}
                };
            }

            // Permissions override
            const originalQuery = navigator.permissions.query;
            navigator.permissions.query = (parameters) => {
                if (parameters.name === 'notifications') {
                    return Promise.resolve({ state: 'denied' });
                }
                if (parameters.name === 'clipboard-read' || parameters.name === 'clipboard-write') {
                    return Promise.resolve({ state: 'granted' });
                }
                return originalQuery(parameters);
            };

            console.log('Advanced fingerprint spoofing applied');
        }, {
            platform,
            vendor,
            renderer,
            hardwareConcurrency,
            deviceMemory,
            canvasNoise,
            webglNoise,
            audioNoise,
            languages,
            screenResolution
        });

        // Set up listener for new pages (tabs)
        browser.on('targetcreated', async (target) => {
            if (target.type() === 'page') {
                const newPage = await target.page();
                if (newPage) {
                    // Apply same fingerprint spoofing to new tabs
                    await newPage.evaluateOnNewDocument((fingerprintData) => {
                        // Same spoofing code as above
                        Object.defineProperty(navigator, 'platform', {
                            get: () => fingerprintData.platform
                        });
                        Object.defineProperty(navigator, 'hardwareConcurrency', {
                            get: () => fingerprintData.hardwareConcurrency
                        });
                        Object.defineProperty(navigator, 'deviceMemory', {
                            get: () => fingerprintData.deviceMemory
                        });
                        Object.defineProperty(navigator, 'webdriver', {
                            get: () => false
                        });
                    }, { platform, hardwareConcurrency, deviceMemory });
                }
            }
        });

        console.log('Browser ready with complete fingerprint spoofing.');

        // Keep the process running
        browser.on('disconnected', () => {
            console.log('Browser disconnected. Exiting...');
            process.exit(0);
        });

    } catch (err) {
        console.error('Failed to launch browser:', err);
        process.exit(1);
    }
})();
