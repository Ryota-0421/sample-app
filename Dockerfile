# syntax=docker/dockerfile:1
# Build stage - using official Bun image
FROM oven/bun:1-alpine AS base

# Build arguments for Next.js public env vars
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
ARG SUPABASE_SECRET_KEY
ARG NEXT_PUBLIC_AUTH_PROVIDER
ARG NEXT_PUBLIC_COGNITO_USER_POOL_ID
ARG NEXT_PUBLIC_COGNITO_CLIENT_ID
ARG NEXT_PUBLIC_COGNITO_REGION=ap-northeast-1

# Set as environment variables for build
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
ENV SUPABASE_SECRET_KEY=$SUPABASE_SECRET_KEY
ENV NEXT_PUBLIC_AUTH_PROVIDER=$NEXT_PUBLIC_AUTH_PROVIDER
ENV NEXT_PUBLIC_COGNITO_USER_POOL_ID=$NEXT_PUBLIC_COGNITO_USER_POOL_ID
ENV NEXT_PUBLIC_COGNITO_CLIENT_ID=$NEXT_PUBLIC_COGNITO_CLIENT_ID
ENV NEXT_PUBLIC_COGNITO_REGION=$NEXT_PUBLIC_COGNITO_REGION

# Install system dependencies for Prisma
RUN apk add --no-cache libc6-compat openssl curl

WORKDIR /app

# Install dependencies (with BuildKit cache)
COPY package.json bun.lock* ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen

# Copy application code
COPY . .

# Generate Prisma client and build Next.js (with cache)
# POSTGRES_URL is required by prisma.config.ts at generate time (no actual DB connection)
RUN --mount=type=cache,target=/app/.next/cache \
    export POSTGRES_URL="postgresql://build:build@localhost:5432/build" && \
    bunx prisma generate && bun run build

# Production stage
FROM oven/bun:1-alpine

RUN apk add --no-cache libc6-compat openssl curl

WORKDIR /app

# Create user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone build (includes minimal node_modules for Next.js)
COPY --from=base --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=base --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=base --chown=nextjs:nodejs /app/public ./public

# Copy Prisma schema, migrations, and config
COPY --from=base --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=base --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts

# Copy all node_modules from build stage (includes Prisma CLI, AWS SDK, pg, etc.)
COPY --from=base --chown=nextjs:nodejs /app/node_modules ./node_modules

# Copy source files needed for database seed
COPY --from=base --chown=nextjs:nodejs /app/const ./const
COPY --from=base --chown=nextjs:nodejs /app/lib ./lib
COPY --from=base --chown=nextjs:nodejs /app/util ./util
COPY --from=base --chown=nextjs:nodejs /app/tsconfig.json ./tsconfig.json

# Set environment variables
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

USER nextjs

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start with migration and run (standalone uses server.js)
# RUN_SEED=true の場合のみシード実行（初回デプロイ時のみ設定）
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && if [ \"$RUN_SEED\" = \"true\" ]; then bun run prisma/seed.ts || echo '⚠️ Seed failed but continuing server startup...'; fi && node server.js"]
