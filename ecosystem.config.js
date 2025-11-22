module.exports = {
  apps: [
    {
      name: 'browser-farm-backend',
      script: 'server/index.js',
      cwd: '/root/webdriver/browser-farm',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PUBLIC_IP: '172.93.101.237',
        // BROWSER_FARM_DOMAIN: 'farm.yourdomain.com', // 如果有域名，取消此行注释并替换域名
      },
      error_file: '/root/webdriver/browser-farm/logs/backend-error.log',
      out_file: '/root/webdriver/browser-farm/logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    },
    {
      name: 'browser-farm-frontend',
      script: 'serve',
      args: ['-s', 'client/dist', '-l', '5176'],
      cwd: '/root/webdriver/browser-farm',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
      },
      error_file: '/root/webdriver/browser-farm/logs/frontend-error.log',
      out_file: '/root/webdriver/browser-farm/logs/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
};
