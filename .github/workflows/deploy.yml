FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY --chown=node:node src ./src
COPY --chown=node:node public ./public
USER node

ENV PORT=8080
EXPOSE 8080
CMD ["npm", "start"]
