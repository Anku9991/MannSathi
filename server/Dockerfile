# MannSaathi companion server.
# Build from the repository root (the server reuses three files from the app):
#   docker build -f server/Dockerfile -t mannsaathi-companion .
#   docker run -p 8787:8787 -e ANTHROPIC_API_KEY=... -e ALLOWED_ORIGINS=https://your-web-app mannsaathi-companion
FROM node:22-slim
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev && npm cache clean --force
COPY server/src server/src
COPY src/companion/protocol.ts src/companion/protocol.ts
COPY src/content/companionPrompt.ts src/content/companionPrompt.ts
COPY src/logic/safety.ts src/logic/safety.ts
ENV NODE_ENV=production PORT=8787
USER node
EXPOSE 8787
WORKDIR /app/server
CMD ["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "src/index.ts"]
