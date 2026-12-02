FROM nginx:alpine

# Copy static site files to nginx web root
COPY index.html login.html register.html pets.html pet-detail.html adopt.html health.html vets.html products.html cart.html orders.html lost-found.html owner-dashboard.html admin-dashboard.html notifications.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
