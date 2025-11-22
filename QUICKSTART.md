# 🚀 Quick Start Guide

## 一键启动（推荐）

```bash
./start.sh
```

然后在另一个终端：

```bash
cd client && npm run dev
```

访问：http://localhost:5173

## 手动启动

### 1. 构建 Docker 镜像

```bash
cd docker
docker build -t neko-custom:latest .
```

### 2. 启动后端

```bash
cd server
npm install
node index.js
```

### 3. 启动前端

```bash
cd client
npm install
npm run dev
```

## 使用流程

1. **创建环境**
   - 点击 "Create Profile"
   - 输入名称，选择操作系统
   - 可选配置代理

2. **启动环境**
   - 点击 "Launch"
   - 等待容器启动（约5-10秒）
   - 在新窗口中打开 Neko
   - 密码：`neko`

3. **使用浏览器**
   - 完全隔离的 Chrome 环境
   - 所有数据自动保存
   - 支持多个环境同时运行

4. **停止环境**
   - 点击 "Stop"
   - 容器自动清理
   - 数据已保存

## 默认端口

- Frontend: 5173
- Backend: 7001
- Neko (动态): 20000-21000

## 常见问题

### Q: Docker 镜像构建失败？
A: 确保 Docker 正在运行：`docker ps`

### Q: 端口被占用？
A: 修改 `server/docker-manager.js` 中的端口范围

### Q: Cookie 没有保存？
A: 正常停止容器（不要强制删除）

### Q: 指纹被检测？
A: 访问 https://abrahamjuliot.github.io/creepjs/ 检查

## 生产部署

```bash
# 构建前端
cd client
npm run build

# 使用 Nginx 部署 dist 目录
# 后端使用 PM2 或 systemd 守护进程
```

## 完整文档

查看 [README.md](./README.md) 获取详细信息。
