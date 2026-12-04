FROM node:22-alpine AS base
WORKDIR /app

# System Chromium for the build-time prerender of the localized home pages.
# Only the build stage needs it; the production image stays slim.
RUN apk add --no-cache chromium nss freetype harfbuzz ttf-freefont font-noto
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

# Install dependencies
COPY package.json package-lock.json ./
COPY server/prisma ./server/prisma/
ENV PUPPETEER_SKIP_DOWNLOAD=true
RUN npm ci
RUN npx prisma generate --schema=server/prisma/schema.prisma

# Build frontend
COPY . .
RUN npm run build:docker

# Production image
FROM node:22-alpine AS production
WORKDIR /app

COPY --from=base /app/package.json /app/package-lock.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/dist ./dist
COPY --from=base /app/server ./server
COPY --from=base /app/src/data/pricing.js ./src/data/pricing.js

ENV NODE_ENV=production
ENV PORT=3001
# Mutlak yol: Prisma "file:./..." yolunu schema.prisma'nın klasörüne göre çözer,
# bu yüzden göreli yol veriyi volume dışına (server/prisma/data) yazardı.
ENV DATABASE_URL="file:/app/data/prod.db"

EXPOSE 3001

RUN mkdir -p /app/data /app/server/uploads/documents

COPY --from=base /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=base /app/server/prisma ./server/prisma

CMD npx prisma migrate deploy --schema=server/prisma/schema.prisma && node server/index.js
