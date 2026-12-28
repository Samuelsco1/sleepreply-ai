FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

ENV NODE_ENV=production
ENV PORT=8787
ENV TDLIB_DATA_DIR=/app/tdlib-data

RUN mkdir -p /app/tdlib-data

EXPOSE 8787

CMD ["node", "dist/server.js"]