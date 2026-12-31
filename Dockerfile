FROM node:24-slim

WORKDIR /app

# Copy only .output (pre-built by CI)
COPY .output/ .output/

ENV NODE_ENV=production

# Folder of the bucket holding the assets of this very build. Set it to an empty string when
# running the container to serve them from Node instead.
ARG NUXT_APP_CDN_URL=
ENV NUXT_APP_CDN_URL=$NUXT_APP_CDN_URL

EXPOSE 3000
CMD [ "node", ".output/server/index.mjs" ]
