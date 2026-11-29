FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY packages/ packages/
COPY mqtt-gateway/package.json mqtt-gateway/package.json
RUN npm install --workspace mqtt-gateway --include-workspace-root
RUN npm run build -w @rheem/database
COPY mqtt-gateway/ mqtt-gateway/
RUN npm run build -w mqtt-gateway

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/mqtt-gateway/dist ./mqtt-gateway/dist
COPY --from=build /app/mqtt-gateway/package.json ./mqtt-gateway/package.json
EXPOSE 3002
CMD ["node", "mqtt-gateway/dist/index.js"]
