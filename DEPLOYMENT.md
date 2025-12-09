# 数智工具港 - 内网部署文档

## 项目概述

本项目是一个前后端分离的工具管理平台，支持工具上传、版本管理、用户权限控制、反馈收集等功能。

- **前端**: React + TypeScript + Vite
- **后端**: Node.js + Express + TypeScript + SQLite

## 环境要求

- Node.js >= 18.0.0
- npm >= 8.0.0

## 快速开始

### 1. 后端部署

#### 1.1 安装依赖

```bash
cd server
npm install
```

#### 1.2 环境配置

在 `server/` 目录下创建 `.env` 文件（可选，使用默认值也可运行）：

```env
# 服务器端口（默认: 4000）
PORT=4000

# JWT 密钥（生产环境请使用强随机字符串）
JWT_SECRET=your-secret-key-here

# 数据库路径（默认: server/data/data.db）
DB_PATH=./data/data.db

# 文件上传目录（默认: server/uploads）
UPLOAD_DIR=./uploads

# CORS 允许的源（默认: *，生产环境建议指定具体域名）
CORS_ORIGIN=http://localhost:3000,http://192.168.1.100:3000

# Gemini API Key（可选，用于 AI 功能）
GEMINI_API_KEY=your-gemini-api-key
```

#### 1.3 启动后端

**开发模式：**
```bash
npm run dev
```

**生产模式：**
```bash
npm run build
npm start
```

后端默认运行在 `http://localhost:4000`

#### 1.4 验证后端

访问 `http://localhost:4000/health`，应返回 `{"ok":true}`

### 2. 前端部署

#### 2.1 安装依赖

```bash
# 在项目根目录
npm install
```

#### 2.2 环境配置

在项目根目录创建或编辑 `.env.local` 文件：

```env
# 后端 API 地址（必须配置）
VITE_API_BASE=http://localhost:4000

# Gemini API Key（可选，用于前端 AI 功能）
GEMINI_API_KEY=your-gemini-api-key
```

#### 2.3 启动前端

**开发模式：**
```bash
npm run dev
```

前端默认运行在 `http://localhost:3000`

**生产构建：**
```bash
npm run build
```

构建产物在 `dist/` 目录，可使用任意静态服务器部署。

### 3. 内网部署方案

#### 方案 A: 开发模式（适合测试）

1. 在一台内网服务器上同时运行前后端
2. 后端：`cd server && npm run dev`
3. 前端：在项目根目录 `npm run dev`
4. 访问：`http://服务器IP:3000`

#### 方案 B: 生产模式（推荐）

**后端部署：**

1. 将 `server/` 目录上传到服务器
2. 配置 `.env` 文件，设置 `CORS_ORIGIN` 为前端访问地址
3. 安装依赖：`npm install --production`
4. 构建：`npm run build`
5. 启动：`npm start`（或使用 PM2: `pm2 start dist/index.js`）

**前端部署：**

1. 构建前端：`npm run build`
2. 将 `dist/` 目录内容部署到 Nginx 或其他静态服务器
3. 配置 Nginx 反向代理（可选，用于同域访问）：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端 API 代理
    location /api {
        proxy_pass http://localhost:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

如果使用反向代理，前端 `.env.local` 中 `VITE_API_BASE` 可设置为空字符串或 `/api`

#### 方案 C: Docker 部署（可选）

创建 `docker-compose.yml`：

```yaml
version: '3.8'
services:
  backend:
    build: ./server
    ports:
      - "4000:4000"
    environment:
      - PORT=4000
      - JWT_SECRET=${JWT_SECRET}
      - DB_PATH=/app/data/data.db
      - UPLOAD_DIR=/app/uploads
      - CORS_ORIGIN=${CORS_ORIGIN}
    volumes:
      - ./server/data:/app/data
      - ./server/uploads:/app/uploads
    restart: unless-stopped

  frontend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - VITE_API_BASE=http://localhost:4000
    depends_on:
      - backend
    restart: unless-stopped
```

## 默认账户

系统初始化时会创建以下测试账户：

| 邮箱 | 密码 | 角色 |
|------|------|------|
| admin@team.com | 123 | 超级管理员 |
| dev@team.com | 123 | 普通用户 |
| ops@team.com | 123 | 二级管理员 |

**⚠️ 生产环境请立即修改默认密码！**

## 功能测试清单

### 1. 认证功能
- [ ] 用户登录
- [ ] 用户注册
- [ ] 登录状态保持
- [ ] 退出登录

### 2. 工具管理（需要管理员权限）
- [ ] 创建新工具
- [ ] 上传工具文件
- [ ] 上传说明书
- [ ] 发布新版本
- [ ] 查看工具详情
- [ ] 查看版本历史

### 3. 分类管理（需要管理员权限）
- [ ] 添加分类
- [ ] 删除分类（未使用的分类）

### 4. 用户管理（需要超级管理员权限）
- [ ] 查看用户列表
- [ ] 修改用户角色
- [ ] 查看用户下载记录

### 5. 反馈功能
- [ ] 提交工具反馈
- [ ] 查看反馈列表
- [ ] 管理员查看所有反馈

### 6. 下载日志
- [ ] 下载软件时记录日志
- [ ] 查看说明书时记录日志
- [ ] 管理员查看所有下载记录

### 7. 文件上传下载
- [ ] 上传文件成功
- [ ] 文件可正常访问
- [ ] 下载文件功能正常

## 常见问题

### Q: 后端启动失败，提示端口被占用
A: 修改 `.env` 中的 `PORT` 或关闭占用端口的程序

### Q: 前端无法连接后端
A: 检查：
1. 后端是否正常运行
2. `.env.local` 中 `VITE_API_BASE` 是否正确
3. 浏览器控制台是否有 CORS 错误（检查后端 `CORS_ORIGIN` 配置）

### Q: 文件上传失败
A: 检查：
1. `server/uploads` 目录是否存在且有写权限
2. 后端日志中的错误信息

### Q: 数据库错误
A: 检查：
1. `server/data` 目录是否存在且有写权限
2. 数据库文件权限是否正确

### Q: AI 功能不可用
A: 检查：
1. `.env.local` 和 `server/.env` 中是否配置了 `GEMINI_API_KEY`
2. API Key 是否有效

## 安全建议

1. **生产环境必须修改默认密码**
2. **使用强 JWT_SECRET**（至少 32 字符随机字符串）
3. **限制 CORS_ORIGIN**，不要使用 `*`
4. **定期备份数据库**（`server/data/data.db`）
5. **文件上传目录权限控制**，避免执行权限
6. **使用 HTTPS**（内网可考虑自签名证书）

## 目录结构

```
项目根目录/
├── server/                 # 后端代码
│   ├── src/
│   │   ├── routes/        # API 路由
│   │   ├── middleware/    # 中间件
│   │   ├── db.ts          # 数据库初始化
│   │   └── index.ts       # 入口文件
│   ├── data/              # SQLite 数据库目录
│   ├── uploads/           # 文件上传目录
│   └── package.json
├── pages/                 # 前端页面组件
├── components/           # 前端通用组件
├── services/             # 前端服务层
├── dist/                 # 前端构建产物
└── package.json
```

## 技术支持

如有问题，请检查：
1. 后端日志（控制台输出）
2. 浏览器控制台错误
3. 网络请求（开发者工具 Network 标签）

---

**最后更新**: 2025-01-08

