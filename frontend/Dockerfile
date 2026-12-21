# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

FROM deps AS dev

ENV NODE_ENV=development
ENV VITE_HOST=0.0.0.0
ENV VITE_API_URL=/api
ENV VITE_USE_MOCKS=false

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM deps AS build

ARG VITE_API_URL=/api
ARG VITE_APP_TITLE="Room Booking"

ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_APP_TITLE=${VITE_APP_TITLE}
ENV VITE_USE_MOCKS=false

COPY . .

RUN npm run build

FROM nginx:1.29-alpine AS prod

COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
