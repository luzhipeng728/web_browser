# Browser Farm - Advanced Fingerprint Browser Management System

一个完整的网页版指纹浏览器管理系统，类似 AdsPower，基于 Neko + Rebrowser Patches，提供完整的浏览器指纹伪装和环境隔离功能。

## 🚀 核心功能

### ✅ 已完成功能
- ✅ **环境管理**：创建、编辑、删除、启动、停止浏览器环境
- ✅ **指纹伪装**：自动生成真实的浏览器指纹
  - Canvas 指纹噪声注入
  - WebGL 指纹伪装（GPU渲染器）
  - Audio Context 指纹噪声
  - Navigator 属性伪装
  - 硬件指纹（CPU核心数、内存大小）
  - 屏幕分辨率定制
  - 时区和语言设置
- ✅ **代理支持**：HTTP、HTTPS、SOCKS5 代理配置
- ✅ **操作系统模拟**：Windows、macOS、Linux
- ✅ **数据持久化**：Cookie、LocalStorage、缓存自动保存和还原
- ✅ **隐私保护**：禁止向 Google 提交用户信息
- ✅ **容器隔离**：每个环境独立的 Docker 容器

## 🏗️ 系统架构

```
┌─────────────┐      ┌──────────────┐      ┌────────────────┐
│   Frontend  │─────▶│   Backend    │─────▶│  Docker Engine │
│  (React+Vite) │      │  (Node+Express)│      │  (Neko+Chrome) │
└─────────────┘      └──────────────┘      └────────────────┘
      │                      │                       │
      │                      │                       │
   用户界面               API服务器              浏览器容器
   (Port 5173)            (Port 7001)          (Port 20000-21000)
                              │
                              ▼
                        ┌──────────┐
                        │  SQLite  │
                        │ Database │
                        └──────────┘
```

## 📦 快速开始

### 前置要求
- Node.js >= 18
- Docker Engine
- 足够的磁盘空间（每个环境约500MB-1GB）

### 1. 构建 Docker 镜像

```bash
cd docker
docker build -t neko-custom:latest .
```

**重要**：镜像名必须是 `neko-custom:latest`，因为在 `server/docker-manager.js` 中硬编码了此名称。

### 2. 启动后端服务

```bash
cd server
npm install
node index.js
```

后端将在 `http://localhost:7001` 启动。

### 3. 启动前端开发服务器

```bash
cd client
npm install
npm run dev
```

前端将在 `http://localhost:5173` 启动。

### 4. 生产环境部署

构建前端：

```bash
cd client
npm run build
```

构建产物在 `client/dist/` 目录，可以使用 Nginx 或其他 Web 服务器托管。

## 🎯 使用指南

### 创建环境

1. 点击 "Create Profile" 按钮
2. 输入环境名称（如：工作环境、个人环境、测试环境）
3. 选择操作系统类型（Windows / macOS / Linux）
4. 可选：配置代理服务器
5. 点击 "Create"

系统将自动生成：
- 真实的 User Agent
- 匹配的屏幕分辨率
- 唯一的 Canvas/WebGL 指纹
- 硬件规格（CPU、RAM、GPU）
- 时区和语言设置

### 启动环境

1. 找到要启动的环境，点击 "Launch" 按钮
2. 系统将启动 Docker 容器（约5-10秒）
3. 自动打开新标签页到 Neko 界面
4. 默认密码：`neko`，管理员密码：`admin`

### 编辑环境

1. 点击环境卡片上的 "Edit" 按钮
2. 修改名称或代理设置
3. 点击 "Update"

**注意**：编辑环境时不能正在运行。

### 删除环境

1. 点击 "Delete" 按钮
2. 确认删除操作
3. 环境及其所有数据将被永久删除

## 🔧 技术细节

### 指纹生成器

位置：`server/fingerprint-generator.js`

生成内容包括：
- **User Agent**：根据操作系统生成真实的 Chrome UA
- **Screen Resolution**：常见分辨率（1920x1080、1366x768等）
- **GPU Renderer**：
  - Windows：ANGLE (NVIDIA/AMD) Direct3D11
  - macOS：ANGLE Apple M1/M2 OpenGL
- **Hardware Concurrency**：2-16核
- **Device Memory**：4GB-32GB
- **Canvas Noise**：0-1随机噪声值
- **WebGL Noise**：0-1随机噪声值
- **Audio Noise**：0-1随机噪声值
- **Timezone**：常见时区
- **Languages**：对应地区的语言列表

### Docker Launch 脚本

位置：`docker/launch.js`

使用 `rebrowser-puppeteer` 启动 Chrome，并注入以下脚本：

1. **Navigator 属性覆盖**
   ```javascript
   Object.defineProperty(navigator, 'platform', {
     get: () => fingerprintData.platform
   });
   ```

2. **Canvas 指纹噪声**
   ```javascript
   HTMLCanvasElement.prototype.toDataURL = function() {
     // Add noise to canvas data
   };
   ```

3. **WebGL 参数伪装**
   ```javascript
   WebGLRenderingContext.prototype.getParameter = function(parameter) {
     if (parameter === 37446) return fingerprintData.renderer;
   };
   ```

4. **Audio Context 噪声**
   ```javascript
   analyser.getFloatFrequencyData = function(array) {
     // Add noise to audio data
   };
   ```

### 端口分配

- **TCP 端口**：20000-21000（HTTP 访问 Neko）
- **UDP 端口**：21001+（WebRTC，每个环境10个端口）
- **公式**：`udpStart = 21001 + (tcpPort - 20000) * 10`

### 数据持久化

每个环境的数据存储在：
```
data/profiles/{profile-id}/
```

包含：
- Cookies
- LocalStorage
- IndexedDB
- Cache
- Extensions（如果启用）

## 🗄️ 数据库结构

### Profile 表
```javascript
{
  id: UUID,
  name: String,
  userAgent: String,
  osType: ENUM('windows', 'macos', 'linux'),
  proxy: String,
  windowSize: String,
  // 高级指纹字段
  platform: String,
  vendor: String,
  renderer: String,
  hardwareConcurrency: Integer,
  deviceMemory: Integer,
  canvasNoise: Float,
  webglNoise: Float,
  audioNoise: Float,
  timezone: String,
  languages: String,
  fonts: Text,
  screenResolution: String
}
```

### ActiveContainer 表
```javascript
{
  containerId: String (PK),
  profileId: UUID (FK),
  port: Integer
}
```

## 🔄 迁移到 MySQL

当前使用 SQLite，要迁移到 MySQL：

1. 安装 MySQL 驱动：
   ```bash
   cd server
   npm install mysql2
   ```

2. 修改 `server/db.js`：
   ```javascript
   const sequelize = new Sequelize({
     dialect: 'mysql',
     host: 'localhost',
     port: 3306,
     database: 'browser_farm',
     username: 'your_username',
     password: 'your_password'
   });
   ```

3. 重启服务器，Sequelize 会自动创建表结构。

## 🐛 故障排除

### Docker 镜像构建失败
```bash
# 检查 Docker 是否运行
docker ps

# 查看构建日志
cd docker
docker build -t neko-custom:latest . --no-cache
```

### 容器无法启动
```bash
# 查看容器日志
docker logs <container-id>

# 检查端口是否被占用
netstat -tuln | grep 20000

# 检查 profile 目录权限
ls -la data/profiles/
```

### Cookie 未保存
- 确保 profile 目录存在且权限为 777
- 检查容器是否正常停止（非强制删除）
- 查看容器日志确认 `userDataDir` 挂载正确

### 指纹检测失败
- 访问 https://abrahamjuliot.github.io/creepjs/ 测试指纹
- 检查 Docker launch.js 日志
- 确认 rebrowser-puppeteer 正确安装

## 🔒 安全注意事项

1. **不要暴露服务端口到公网**：后端（7001）和 Neko 端口（20000+）应仅限内网访问
2. **修改默认密码**：在 `docker-manager.js` 中修改 `NEKO_PASSWORD` 和 `NEKO_PASSWORD_ADMIN`
3. **代理凭证保护**：代理密码存储在数据库中，确保数据库文件安全
4. **定期清理**：停止的容器会自动删除，但孤儿容器需手动清理

## 📝 API 端点

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/api/profiles` | 获取所有环境列表 |
| POST | `/api/profiles` | 创建新环境 |
| PUT | `/api/profiles/:id` | 更新环境配置 |
| DELETE | `/api/profiles/:id` | 删除环境 |
| POST | `/api/profiles/:id/start` | 启动环境 |
| POST | `/api/profiles/:id/stop` | 停止环境 |

## 🎨 前端技术栈

- **React 19** - UI 框架
- **Vite** - 构建工具
- **TailwindCSS 4** - 样式框架
- **Axios** - HTTP 客户端
- **React Icons** - 图标库

## 🔗 相关资源

- [Rebrowser Patches](https://github.com/rebrowser/rebrowser-patches) - 浏览器反检测补丁
- [Neko](https://github.com/m1k1o/neko) - 基于 Docker 的远程浏览器
- [Puppeteer](https://pptr.dev/) - Chrome 自动化工具

## 📄 License

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**享受安全、隔离的浏览器环境！** 🎉
# web_browser
