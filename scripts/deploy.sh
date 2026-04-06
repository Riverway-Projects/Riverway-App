!#/bin/bash

# Build the Angular application
npx ng build --configuration=production

aws s3 sync ./www s3://frontend-rw-production --profile rw_naveen\
  --exclude "index.html" \
  --cache-control "public, max-age=31536000" \
  --delete

aws s3 cp ./www/index.html s3://frontend-rw-production/index.html --profile rw_naveen\
  --cache-control "no-cache"