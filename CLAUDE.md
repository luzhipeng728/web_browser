# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **browser fingerprint management system** (web-based fingerprint browser farm) similar to AdsPower. It provides:
- Web UI for managing isolated browser environments (profiles)
- Docker-based Chrome instances using Neko (VNC-based browser streaming)
- Integration with rebrowser-patches for fingerprint resistance
- Profile isolation with persistent cookies and state
- Proxy support and OS fingerprint customization
- Designed to prevent Google from collecting user information

## Architecture

### Three-Layer System
1. **Frontend** (`client/`) - React + Vite + TailwindCSS web interface
2. **Backend** (`server/`) - Node.js + Express API with SQLite database
3. **Docker Container** (`docker/`) - Custom Neko image with rebrowser-puppeteer patches

### Data Flow
- User creates/manages profiles via web UI → API calls to Express server
- Server stores profile configs in SQLite (`data/db/database.sqlite`)
- On profile start: Server spawns Docker container with profile-specific settings
- Container runs Chrome via rebrowser-puppeteer with fingerprint patches
- Profile data (cookies, cache) persists in `data/profiles/{profile-id}/`
- Each container gets unique TCP port (20000-21000) and UDP port range for WebRTC

## Development Commands

### Server (Backend)
```bash
cd server
npm install
node index.js  # Runs on port 7001
```

### Client (Frontend)
```bash
cd client
npm install
npm run dev     # Development server (Vite)
npm run build   # Production build
npm run lint    # ESLint
```

### Docker (Browser Container)
```bash
cd docker
docker build -t neko-custom:latest .
```

**Important**: The Docker image must be built with tag `neko-custom:latest` as it's referenced in `server/docker-manager.js:29`.

## Key Technical Details

### Database Schema (SQLite)
- **Profile** table: Stores browser profile configurations
  - `id` (UUID), `name`, `userAgent`, `osType` (windows/macos/linux), `proxy`, `windowSize`
- **ActiveContainer** table: Tracks running containers
  - `containerId`, `profileId` (FK), `port`

### Port Management
- TCP ports 20000-21000: HTTP access to Neko web interface (1000 concurrent profiles max)
- UDP ports 21001+: WebRTC ports (10 ports per profile, calculated from TCP port offset)
- Formula: `udpStart = 21001 + (tcpPort - 20000) * 10`

### Rebrowser Integration
- Uses `rebrowser-puppeteer` package (patched version of Puppeteer)
- Patches applied via `launch.js` in Docker container at startup
- Patches mask automation detection (see https://github.com/rebrowser/rebrowser-patches)
- Chrome launched with privacy/anti-fingerprint flags in `docker/launch.js:13-42`

### Profile Persistence
- Each profile gets a dedicated directory: `data/profiles/{profile-id}/`
- Mounted as Chrome's `--user-data-dir` to preserve cookies, local storage, cache
- Directory permissions set to 0777 (accessible by Docker's neko user)

### Security & Privacy Features
Browser launch args disable:
- Sync, extensions, default apps, component updates
- Background networking, domain reliability
- Client-side phishing detection, translate UI
- Goal: Prevent Google data collection while maintaining realistic fingerprint

## Migration Path to MySQL
Currently uses SQLite via Sequelize ORM. To migrate to MySQL:
1. Install `mysql2` package: `npm install mysql2`
2. Update `server/db.js:7-11` connection config to use MySQL dialect
3. Database schema remains unchanged (Sequelize handles dialect differences)
4. No code changes needed in API routes or models

## API Endpoints

All endpoints on `http://localhost:7001/api`:
- `GET /profiles` - List all profiles with status (running/stopped)
- `POST /profiles` - Create new profile
- `PUT /profiles/:id` - Update profile configuration
- `POST /profiles/:id/start` - Launch browser container
- `POST /profiles/:id/stop` - Stop and remove container

## Common Workflows

### Adding a New Profile Field
1. Update model in `server/db.js` (Profile definition)
2. Update API endpoint in `server/index.js` (validation/parsing)
3. Pass to Docker in `server/docker-manager.js` (environment variables)
4. Handle in `docker/launch.js` (Chrome launch args)
5. Update UI in `client/src/App.jsx` (form + display)

### Debugging Container Issues
- Check Docker daemon connection: `docker ps`
- View container logs: `docker logs <container-id>`
- Inspect launch script logs (stdout from `launch.js`)
- Verify profile directory permissions in `data/profiles/`

## Critical Notes

- **Do not change** the Docker image name without updating `docker-manager.js:29`
- **Ensure** Docker daemon is accessible at `/var/run/docker.sock`
- **Port conflicts**: If ports 20000-30000 are used, adjust ranges in `docker-manager.js:9-15`
- **Container cleanup**: Stopped containers are removed automatically, but orphaned containers may need manual cleanup if server crashes
- **SYS_ADMIN capability**: Required for Chrome sandboxing (see `docker-manager.js:93`)
