# Front FoodGo (Angular) servi par nginx, qui joue aussi le rôle du proxy.conf.json
# ---------- Étape 1 : build Angular ----------
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npx ng build

# ---------- Étape 2 : nginx ----------
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/foodgo-web/browser /usr/share/nginx/html
EXPOSE 80
