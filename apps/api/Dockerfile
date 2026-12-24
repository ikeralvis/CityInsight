# Build context: repository root.
FROM node:24-alpine AS build
RUN npm install -g pnpm@12.23.0
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter "@cityinsight/api..." \
  && pnpm --filter "@cityinsight/api..." build \
  && pnpm --filter @cityinsight/api deploy --prod --legacy /out \
  && cp -r apps/api/dist apps/api/drizzle /out/

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
# Owned by the runtime user so the named volume inherits it.
RUN mkdir -p /data/photos && chown node:node /data/photos
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
