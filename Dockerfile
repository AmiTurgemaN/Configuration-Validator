FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY . .

ENV PORT=3000
# When running standalone, connect to host Ollama; docker-compose overrides this
ENV OLLAMA_BASE_URL=http://host.docker.internal:11434

EXPOSE 3000

CMD ["node", "src/server.js"]
