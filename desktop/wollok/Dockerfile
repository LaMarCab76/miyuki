FROM node:22-bookworm-slim
WORKDIR /worker
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY evaluate.cjs .
USER node
ENTRYPOINT ["timeout", "--kill-after=1s", "18s", "node", "--max-old-space-size=160", "evaluate.cjs"]
