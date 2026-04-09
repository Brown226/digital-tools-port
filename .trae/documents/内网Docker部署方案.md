# 数智工具港内网Docker部署方案

## 1. 项目分析

### 1.1 技术栈
- **前端**: React 19 + Vite 6 + TypeScript
- **后端**: Express 4.19 + TypeScript + SQLite
- **数据库**: SQLite (better-sqlite3)
- **认证**: JWT

### 1.2 项目结构
```
├── components/          # 前端组件
├── pages/               # 前端页面
├── public/              # 静态资源
├── server/              # 后端代码
├── services/            # API服务
├── App.tsx              # 前端入口
├── index.html           # HTML模板
└── vite.config.ts       # Vite配置
```

## 2. Docker镜像构建规范

### 2.1 前端镜像
- **基础镜像**: node:20-alpine
- **构建阶段**: 使用多阶段构建
- **构建命令**: `npm run build`
- **运行阶段**: 使用 nginx:alpine 作为基础镜像
- **暴露端口**: 80

### 2.2 后端镜像
- **基础镜像**: node:20-alpine
- **构建阶段**: 使用多阶段构建
- **构建命令**: `npm run build`
- **运行阶段**: 使用 node:20-alpine
- **暴露端口**: 4000

### 2.3 镜像命名规范
```
registry.example.com/courser/frontend:v1.0.0
registry.example.com/courser/backend:v1.0.0
```

## 3. 容器编排策略

### 3.1 Docker Compose 配置
```yaml
version: '3.8'
services:
  frontend:
    image: registry.example.com/courser/frontend:v1.0.0
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - courser-network
    restart: always
    environment:
      - REACT_APP_API_URL=http://backend:4000

  backend:
    image: registry.example.com/courser/backend:v1.0.0
    ports:
      - "4000:4000"
    volumes:
      - courser-data:/app/data
      - courser-uploads:/app/uploads
    networks:
      - courser-network
    restart: always
    environment:
      - PORT=4000
      - JWT_SECRET=your-secret-key
      - DB_PATH=/app/data/data.db
      - UPLOAD_DIR=/app/uploads
      - CORS_ORIGIN=http://localhost,http://192.168.1.0/24
      - GEMINI_API_KEY=your-gemini-key

networks:
  courser-network:
    driver: bridge

volumes:
  courser-data:
    driver: local
  courser-uploads:
    driver: local
```

### 3.2 部署架构
- **单节点部署**: 适用于小型环境
- **多节点部署**: 可考虑使用 Kubernetes 进行编排

## 4. 网络配置

### 4.1 网络隔离
- 使用 Docker 桥接网络隔离容器
- 仅暴露必要端口

### 4.2 安全配置
- 配置防火墙规则，限制访问IP范围
- 考虑使用 TLS 加密传输

## 5. 数据持久化方案

### 5.1 数据库持久化
- 使用 Docker 卷挂载 SQLite 数据库文件
- 定期备份数据库文件

### 5.2 上传文件持久化
- 使用 Docker 卷挂载上传目录
- 定期清理过期文件

### 5.3 备份策略
- 每日自动备份数据库和上传文件
- 保留最近7天的备份
- 备份文件存储在独立的存储设备

## 6. 环境变量管理

### 6.1 环境变量分类
- **敏感信息**: JWT_SECRET, GEMINI_API_KEY
- **配置信息**: PORT, DB_PATH, UPLOAD_DIR, CORS_ORIGIN

### 6.2 管理方式
- 使用 `.env` 文件管理开发环境变量
- 使用 Docker Compose 的 `environment` 字段管理生产环境变量
- 考虑使用 Vault 或 Consul 管理敏感信息

## 7. 部署流程设计

### 7.1 构建流程
1. 从 Git 仓库拉取最新代码
2. 构建前端镜像
3. 构建后端镜像
4. 推送镜像到私有镜像仓库

### 7.2 部署流程
1. 在目标服务器上拉取最新镜像
2. 停止并移除旧容器
3. 启动新容器
4. 验证服务可用性

### 7.3 自动化部署
- 使用 Jenkins 或 GitLab CI/CD 实现自动化构建和部署
- 配置代码提交触发构建和部署

## 8. 监控告警机制

### 8.1 容器监控
- 使用 Prometheus + Grafana 监控容器资源使用情况
- 监控指标：CPU、内存、磁盘、网络

### 8.2 应用监控
- 在后端添加健康检查接口 `/health`
- 监控 API 响应时间和错误率
- 记录关键操作日志

### 8.3 告警配置
- 配置 CPU 使用率超过 80% 告警
- 配置内存使用率超过 80% 告警
- 配置服务不可用告警
- 告警方式：邮件、企业微信、短信

## 9. 回滚策略

### 9.1 镜像版本管理
- 每个版本的镜像都有唯一的标签
- 保留最近5个版本的镜像

### 9.2 回滚流程
1. 停止当前容器
2. 启动上一个版本的容器
3. 验证服务可用性

### 9.3 自动化回滚
- 配置健康检查失败自动回滚
- 使用 Docker Compose 的 `--rollback` 选项

## 10. 实施步骤

### 10.1 准备工作
1. 安装 Docker 和 Docker Compose
2. 配置私有镜像仓库
3. 配置防火墙规则
4. 创建数据备份目录

### 10.2 构建镜像
```bash
# 构建前端镜像
docker build -t registry.example.com/courser/frontend:v1.0.0 -f Dockerfile.frontend .

# 构建后端镜像
docker build -t registry.example.com/courser/backend:v1.0.0 -f Dockerfile.backend ./server

# 推送镜像
docker push registry.example.com/courser/frontend:v1.0.0
docker push registry.example.com/courser/backend:v1.0.0
```

### 10.3 部署服务
```bash
# 创建 docker-compose.yml 文件
# 运行服务
docker-compose up -d

# 验证服务
curl http://localhost
curl http://localhost:4000/health
```

### 10.4 配置监控
1. 安装 Prometheus 和 Grafana
2. 配置 Prometheus 监控 Docker 容器
3. 配置 Grafana 仪表盘
4. 配置告警规则

## 11. 维护管理

### 11.1 日常维护
- 定期检查日志
- 定期清理无用镜像和容器
- 定期备份数据

### 11.2 常见问题处理
- 服务不可用：检查容器状态和日志
- 数据库连接失败：检查数据库文件权限和路径
- 上传文件失败：检查上传目录权限和磁盘空间

## 12. 安全性考虑

### 12.1 镜像安全
- 使用官方基础镜像
- 定期更新镜像
- 扫描镜像漏洞

### 12.2 容器安全
- 限制容器资源使用
- 禁止容器以 root 用户运行
- 配置容器安全策略

### 12.3 数据安全
- 加密敏感数据
- 限制数据访问权限
- 定期备份数据

## 13. 可扩展性设计

### 13.1 数据库扩展
- 考虑未来迁移到 PostgreSQL 或 MySQL
- 配置主从复制

### 13.2 服务扩展
- 前端使用 CDN 加速
- 后端考虑使用负载均衡
- 配置自动扩缩容

## 14. 文档与培训

### 14.1 部署文档
- 详细记录部署流程
- 配置文件模板
- 常见问题解决方案

### 14.2 培训计划
- 对运维人员进行 Docker 培训
- 对开发人员进行容器化开发培训
- 定期进行演练

# 15. 总结

本部署方案基于 Docker 和 Docker Compose，实现了数智工具港的内网部署。方案考虑了安全性、可扩展性和可维护性，提供了详细的实施步骤和操作指南。通过本方案，可以实现服务的稳定运行、资源的合理分配以及便捷的维护管理。