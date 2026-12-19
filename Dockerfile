FROM node:22.23.3-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS client
WORKDIR /build
COPY frontend/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY frontend/ ./
COPY samples/ /samples/
COPY deploy/theme-bootstrap.mjs /build/theme-bootstrap.mjs
RUN npm test && npm run build && node theme-bootstrap.mjs

FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0 AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=client /build/dist /srv/site

FROM maven:3.9.12-eclipse-temurin-21@sha256:c3c9d3ac4ce8431a3995c0318b8d390f448e693dd4fabc16e9b68d2e1f3d7b46 AS server
WORKDIR /build
COPY backend/pom.xml ./
COPY backend/src/main/ src/main/
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre-jammy@sha256:c49679030e6d840bd2ec87f6f0fe4bef44f788db4b80128c2b09f71563aa1a7f AS api
WORKDIR /app
RUN mkdir -p /var/lib/spacium && chown 10001:10001 /var/lib/spacium
COPY --from=server /build/target/spacium-*.jar /app/service.jar
COPY backend/assets/bundled/ /app/assets/bundled/
USER 10001:10001
ENTRYPOINT ["java"]
CMD ["-jar","/app/service.jar"]
