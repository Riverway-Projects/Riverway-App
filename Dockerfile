FROM nginx:alpine
COPY build/nginx.conf /etc/nginx/nginx.conf
RUN  mkdir -p /var/www/html/quickmeet
WORKDIR /var/www/html/quickmeet
RUN rm index.html
COPY www/ .