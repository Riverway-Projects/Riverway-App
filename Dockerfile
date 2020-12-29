FROM nginx:alpine
COPY build/nginx.conf /etc/nginx/nginx.conf
MKDIR /var/www/html/quickmeet
WORKDIR /var/www/html/quickmeet
RUN rm index.html
COPY www/ .