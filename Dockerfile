# Multi-stage Dockerfile for Alkaar Life OS
# Stage 1: Build the client
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build the server
FROM node:20-alpine AS server-builder
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./

# Stage 3: Production image
FROM node:20-alpine AS production
WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy server
COPY --from=server-builder --chown=node:node /app/server ./server

# Copy built client to the path served by the API
COPY --from=client-builder --chown=node:node /app/client/dist ./client/dist

# Create data directory
RUN mkdir -p /app/server/data && chown -R node:node /app/server/data

USER node

EXPOSE 10000

ENV NODE_ENV=production
ENV PORT=10000

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server/src/index.js"]