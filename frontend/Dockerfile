# Static build output is arch-independent, so build on the native platform
# (fast) even when producing images for other architectures.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@11 && pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

FROM nginx:1.30-alpine-slim

COPY --from=build /app/dist /usr/share/nginx/html
COPY --from=build /app/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
