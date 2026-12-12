# Build from the repository root, which holds the only lockfile:
#   docker build -f backend/Dockerfile .
FROM node:20-bookworm-slim

WORKDIR /app

# npm needs the manifest of every workspace to match the lockfile.
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
RUN npm ci --omit=dev --workspace backend

COPY backend ./backend

WORKDIR /app/backend
ENV NODE_ENV=production
EXPOSE 4000

CMD ["sh", "-c", "npm run migrate && exec node src/server.js"]
