# 构建阶段
FROM node:20-alpine AS builder
WORKDIR /app

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装依赖
RUN npm install

# 复制所有代码
COPY . .

# 编译TypeScript代码
RUN npm run build

# 运行阶段
FROM node:20-alpine
WORKDIR /app

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装生产依赖
RUN npm install --production

# 复制编译后的代码
COPY --from=builder /app/dist ./dist

# 创建数据和上传目录
RUN mkdir -p /app/data /app/uploads

# 暴露端口
EXPOSE 4000

# 启动服务
CMD ["node", "dist/index.js"]
