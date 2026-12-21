FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV HOST=0.0.0.0
ENV PORT=8080
ENV NODE_ENV=production
ENV PUBLIC_API_URL=http://api.localhost
ENV API_URL=http://api.cache-aside.svc.cluster.local:8090
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
USER node
EXPOSE 8080
CMD ["node", "./dist/server/entry.mjs"]
