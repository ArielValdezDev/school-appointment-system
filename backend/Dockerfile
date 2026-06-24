# backend/Dockerfile
FROM node:20-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm install

# Generar Prisma client
COPY src/prisma/schema.prisma ./prisma/schema.prisma
RUN npx prisma generate

# Copiar código fuente
COPY . .

EXPOSE 3000

# Development: tsx con hot-reload
CMD ["npm", "run", "dev"]

# ── Producción ──────────────────────────────────────────────────
# Para build de producción usar:
# FROM base AS builder
# RUN npm run build
#
# FROM node:20-alpine AS production
# WORKDIR /app
# COPY --from=builder /app/dist ./dist
# COPY --from=builder /app/node_modules ./node_modules
# COPY --from=builder /app/package.json .
# CMD ["node", "dist/app.js"]
