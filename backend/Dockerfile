FROM node:18-alpine
WORKDIR /usr/src/app

# Копируем только package.json и устанавливаем зависимости
COPY package*.json ./
RUN npm install

# Копируем исходный код (без .env, он исключён .dockerignore)
COPY . .

EXPOSE 5000
CMD ["node", "src/app.js"]