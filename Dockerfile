FROM nginx:alpine
COPY index.html styles.css script.js terminal.js Alish-Basnet-CV.pdf /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
EXPOSE 80
