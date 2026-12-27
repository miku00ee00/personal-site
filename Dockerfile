FROM node:24.15.0-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git gcc libc6-dev postgresql-client ffmpeg chromium \
    && rm -r /var/lib/apt/lists/*

COPY package.json /tmp/package.json
RUN npm install -g "$(node -p "require('/tmp/package.json').packageManager")" && pnpm --version

ARG DEV_UID=1000
RUN usermod -u "$DEV_UID" node \
    && mkdir -p /workspace/node_modules /workspace/apps/web/node_modules \
        /workspace/packages/oxlint-plugin/node_modules /workspace/apps/web/.next /workspace/target \
    && chown -R node:node /workspace /home/node

USER node
ENV PATH=/home/node/.cargo/bin:$PATH FFMPEG_BIN=/usr/bin/ffmpeg CHROME_PATH=/usr/bin/chromium
RUN curl -fsSL https://sh.rustup.rs -o /tmp/rustup.sh \
    && sh /tmp/rustup.sh -y --profile minimal --component rustfmt,clippy --target wasm32-unknown-unknown

WORKDIR /workspace
