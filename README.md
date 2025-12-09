# 数智工具港 - 工具管理平台

中核集团设计管理部数字化管理科出品。团队内部集中式工具与插件管理平台，支持版本控制、角色权限管理及涉密信息合规管控。

## 技术栈

- **前端**: React 19 + TypeScript + Vite
- **后端**: Node.js + Express + TypeScript + SQLite
- **认证**: JWT
- **文件存储**: 本地文件系统

## 快速开始

### 前置要求

- Node.js >= 18.0.0
- npm >= 8.0.0

### 1. 启动后端

```bash
cd server
npm install
npm run dev
```

后端默认运行在 `http://localhost:4000`

### 2. 启动前端

在项目根目录：

```bash
npm install
```

创建 `.env.local` 文件：

```env
VITE_API_BASE=http://localhost:4000
GEMINI_API_KEY=your-api-key-here  # 可选
```

启动开发服务器：

```bash
npm run dev
```

前端默认运行在 `http://localhost:3000`

### 3. 访问应用

打开浏览器访问 `http://localhost:3000`

**默认测试账户：**
- 邮箱: `admin@team.com` / 密码: `123` (超级管理员)
- 邮箱: `dev@team.com` / 密码: `123` (普通用户)
- 邮箱: `ops@team.com` / 密码: `123` (二级管理员)

## 详细部署文档

请查看 [DEPLOYMENT.md](./DEPLOYMENT.md) 获取完整的内网部署指南。

## 项目结构

```
├── server/              # 后端服务
│   ├── src/
│   │   ├── routes/     # API 路由
│   │   ├── middleware/  # 中间件（认证、审计）
│   │   └── db.ts       # 数据库初始化
│   ├── data/           # SQLite 数据库
│   └── uploads/        # 文件上传目录
├── pages/              # 前端页面组件
├── components/         # 前端通用组件
├── services/           # API 服务封装
└── dist/               # 前端构建产物
```

## 主要功能

- ✅ 用户认证与权限管理（超级管理员/二级管理员/普通用户）
- ✅ 工具上传与版本管理
- ✅ 分类管理
- ✅ 用户反馈收集
- ✅ 下载日志记录
- ✅ 文件上传下载
- ✅ 操作审计日志
- ✅ AI 辅助文本优化（可选）

## 开发

```bash
# 前端开发
npm run dev

# 后端开发
cd server && npm run dev

# 前端构建
npm run build

# 后端构建
cd server && npm run build
```

## 许可证

内部使用，请勿外传。
