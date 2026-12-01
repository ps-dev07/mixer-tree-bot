FROM node:24-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY LICENSE ./LICENSE
RUN install -d -o node -g node /app/data
USER node

CMD ["node", "src/index.js"]
