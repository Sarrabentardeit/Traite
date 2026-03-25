FROM nginx:alpine

# Serve the static app (index.html + assets) from Nginx
COPY . /usr/share/nginx/html

