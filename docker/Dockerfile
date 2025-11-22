FROM m1k1o/neko:google-chrome

# Switch to root to install dependencies
USER root

# Install Node.js and dependencies
RUN apt-get update && apt-get install -y \
    curl \
    gnupg \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app

# Copy launcher files
COPY package.json .
COPY launch.js .

# Install node dependencies
RUN npm install

# Create data directory for profiles
RUN mkdir -p /data && chown neko:neko /data

# Configure Neko to use our launcher
ENV NEKO_BROWSER="node /app/launch.js"

# Ensure neko user has access to /app
RUN chown -R neko:neko /app

# Keep root user for supervisor to run properly
