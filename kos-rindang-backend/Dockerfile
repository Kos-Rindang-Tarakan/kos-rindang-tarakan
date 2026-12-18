FROM oven/bun:1.4-alpine AS build

WORKDIR /build

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile --ignore-scripts

COPY tsconfig.json ./
COPY src ./src

# Build the project
RUN bun run build


FROM oven/bun:1.4-alpine AS runtime

RUN addgroup -S appgroup \
	&& adduser -S appuser -G appgroup \
	&& mkdir /app && chown appuser:appgroup /app

WORKDIR /app

USER appuser

# Bundled app
COPY --from=build /build/dist ./dist
# Migration files
COPY drizzle ./drizzle

ENV NODE_ENV=production \
	PORT=3001

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
	CMD bun -e "fetch('http://localhost:3001/api/v1/health').then(r=>process.exit(r.ok?0:1))"

CMD [ "bun", "dist/index.js" ]