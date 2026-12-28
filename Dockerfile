# Coolify deployment — build context: repository root
# Standalone repo: the app lives at the repository root, there is no monorepo/turbo step.
FROM node:22-slim AS builder
WORKDIR /app
# Layer-cached install: re-runs only when the manifest or the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4324

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

EXPOSE 4324

CMD ["node", "./dist/server/entry.mjs"]
