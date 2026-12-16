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

# Create non-root user
RUN addgroup -g 1000 -S alkaar && adduser -u 1000 -S alkaar -G alkaar

# Copy server
COPY --from=server-builder --chown=alkaar:alkaar /app/server ./server

# Copy built client to server's public directory (or serve separately)
COPY --from=client-builder --chown=alkaar:alkaar /app/client/dist ./client/dist

# Create data directory
RUN mkdir -p /app/data && chown -R alkaar:alkaar /app/data

USER alkaar

EXPOSE 4000

ENV NODE_ENV=production
ENV PORT=4000

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server/src/index.js"]