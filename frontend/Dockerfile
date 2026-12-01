# Cambia node:22-alpine por la imagen oficial de Playwright
FROM mcr.microsoft.com/playwright:v1.64.1-noble

WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 300000

COPY . .

EXPOSE 5173

CMD ["yarn", "dev"]