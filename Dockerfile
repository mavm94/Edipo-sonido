# Edipo sonido: la web y su servidor (Node, sin dependencias).
#   docker run -p 1114:80 -e CLAVE_ADMIN=... -v /mnt/user/appdata/edipo-sonido:/data ghcr.io/mavm94/edipo-sonido
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=80 DATOS=/data
COPY server ./server
COPY web ./web
VOLUME /data
EXPOSE 80
HEALTHCHECK --interval=60s --timeout=3s CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
CMD ["node", "server/servidor.js"]
