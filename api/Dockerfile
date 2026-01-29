# Simple Node.js image for API and worker.
FROM node:20-alpine

# Create app directory.
WORKDIR /app

# Copy package files and install dependencies.
COPY package.json package-lock.json* ./
RUN npm install --production

# Copy source code.
COPY . .

# Default command runs the API server.
CMD ["npm", "start"]
