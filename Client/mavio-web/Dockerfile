FROM node:24-bookworm-slim AS build
WORKDIR /client
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:stable-alpine
ENV MAVIO_API_UPSTREAM=http://server:8080
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /client/dist/mavio-web/browser/ /usr/share/nginx/html/
EXPOSE 8080
