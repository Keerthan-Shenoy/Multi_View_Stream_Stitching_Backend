# Use official Node.js image
FROM node:18

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .

# Install ffmpeg (Debian-based)
RUN apt-get update && apt-get install -y ffmpeg

# Expose backend port
EXPOSE 3000

CMD ["npm", "start"]