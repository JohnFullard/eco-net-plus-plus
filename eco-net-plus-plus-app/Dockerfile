FROM node:22-slim AS base

FROM base AS dependencies
WORKDIR /app
COPY package*.json ./
COPY packages/ packages/
COPY eco-net-plus-plus-app/package.json eco-net-plus-plus-app/package.json
RUN npm install --workspace eco-net-plus-plus-app --include-workspace-root
RUN npm install --no-save lightningcss-linux-arm64-gnu@1.32.0 @tailwindcss/oxide-linux-arm64-gnu@4.3.3

FROM dependencies AS build
COPY packages/ packages/
RUN npm run build -w @rheem/database
COPY eco-net-plus-plus-app/ eco-net-plus-plus-app/
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w eco-net-plus-plus-app

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=build /app/eco-net-plus-plus-app/.next/standalone ./
COPY --from=build /app/eco-net-plus-plus-app/.next/static ./eco-net-plus-plus-app/.next/static
COPY --from=build /app/eco-net-plus-plus-app/public ./eco-net-plus-plus-app/public

EXPOSE 3000
CMD ["node", "eco-net-plus-plus-app/server.js"]
