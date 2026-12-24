# Build context: repository root.
FROM node:24-alpine AS build
RUN npm install -g pnpm@12.23.0
WORKDIR /repo
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm install --frozen-lockfile --filter "@cityinsight/backoffice..." \
  && pnpm --filter "@cityinsight/backoffice..." build

FROM node:24-alpine
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3002 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /repo/apps/backoffice/.next/standalone ./
COPY --from=build /repo/apps/backoffice/.next/static ./apps/backoffice/.next/static
USER node
EXPOSE 3002
CMD ["node", "apps/backoffice/server.js"]
