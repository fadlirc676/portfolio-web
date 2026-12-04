FROM node:24-alpine AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
COPY public ./public
COPY scripts ./scripts
COPY backend/seed.json ./backend/seed.json
RUN npm run build

FROM golang:1.26-alpine AS api
WORKDIR /build
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend ./
COPY --from=frontend /build/backend/seed.json ./seed.json
RUN CGO_ENABLED=0 go build -trimpath -ldflags='-s -w' -o /portfolio .

FROM alpine:3.23
RUN apk add --no-cache ca-certificates && addgroup -g 10001 portfolio && adduser -D -u 10001 -G portfolio portfolio && mkdir -p /data/uploads && chown -R portfolio:portfolio /data
COPY --from=api /portfolio /usr/local/bin/portfolio
COPY --from=frontend /build/dist /app/web
USER 10001:10001
ENV LISTEN_ADDR=0.0.0.0:8080 WEB_DIR=/app/web UPLOAD_DIR=/data/uploads GOMEMLIMIT=192MiB
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD ["portfolio", "-healthcheck"]
ENTRYPOINT ["portfolio"]
