# Build context: repository root.
FROM node:24-alpine AS build
RUN npm install -g pnpm@12.23.0
WORKDIR /repo
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm install --frozen-lockfile --filter "@cityinsight/public..." \
  && pnpm --filter "@cityinsight/public..." build

FROM node:24-alpine
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /repo/apps/public/.next/standalone ./
COPY --from=build /repo/apps/public/.next/static ./apps/public/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/public/server.js"]
