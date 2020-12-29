FROM nginx:alpine
COPY build/nginx.conf /etc/nginx/nginx.conf
WORKDIR /usr/share/nginx/html
RUN rm index.html
COPY dist/standalone .