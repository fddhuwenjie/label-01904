# 文件柜位置检索系统 - 部署文档

## 目录

1. [Docker部署（推荐）](#docker部署推荐)
2. [手动部署](#手动部署)
3. [生产环境最佳实践](#生产环境最佳实践)
4. [常见问题](#常见问题)

---

## Docker部署（推荐）

### 环境要求

- Docker 20.0+
- Docker Compose 2.0+
- 至少 2GB 可用内存
- 至少 10GB 可用磁盘空间

### 快速部署

```bash
# 1. 克隆项目
git clone <repository-url>
cd file-cabinet-system

# 2. 复制环境变量配置
cp .env.example .env

# 3. 修改配置（可选）
vim .env

# 4. 启动服务
docker-compose up -d --build

# 5. 查看服务状态
docker-compose ps

# 6. 查看日志
docker-compose logs -f
```

### 服务说明

| 服务 | 端口 | 说明 |
|------|------|------|
| backend | 3100 | 后端API服务 |
| frontend-admin | 8100 | 管理后台 |
| mysql | 内部 | MySQL数据库 |
| redis | 内部 | Redis缓存 |

### 常用命令

```bash
# 启动服务
docker-compose up -d

# 停止服务
docker-compose down

# 重启服务
docker-compose restart

# 查看日志
docker-compose logs -f backend

# 进入容器
docker exec -it file-cabinet-backend sh

# 重新构建
docker-compose up -d --build
```

---

## 手动部署

### 环境要求

- Node.js 18+
- MySQL 8.0+
- Redis 7+
- Nginx（可选，用于前端部署）

### 1. 数据库配置

```bash
# 登录MySQL
mysql -u root -p

# 创建数据库和用户
CREATE DATABASE file_cabinet CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'cabinet_user'@'%' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON file_cabinet.* TO 'cabinet_user'@'%';
FLUSH PRIVILEGES;

# 导入初始化脚本
mysql -u cabinet_user -p file_cabinet < backend/sql/init.sql
```

### 2. 后端部署

```bash
cd backend

# 安装依赖
npm install --production

# 配置环境变量
export DB_HOST=localhost
export DB_PORT=3306
export DB_USER=cabinet_user
export DB_PASSWORD=your_password
export DB_NAME=file_cabinet
export REDIS_HOST=localhost
export REDIS_PORT=6379
export JWT_SECRET=your_jwt_secret
export WX_LOGIN_MODE=mock

# 启动服务
npm start

# 或使用PM2管理
npm install -g pm2
pm2 start src/app.js --name file-cabinet-backend
pm2 save
```

### 3. 管理后台部署

```bash
cd frontend-admin

# 安装依赖
npm install

# 构建生产版本
npm run build

# 部署到Nginx
cp -r dist/* /var/www/file-cabinet-admin/
```

Nginx配置示例：

```nginx
server {
    listen 80;
    server_name admin.example.com;
    root /var/www/file-cabinet-admin;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 4. 小程序部署

1. 使用微信开发者工具打开 `frontend-mp` 目录
2. 修改 `app.js` 中的 `baseUrl` 为生产环境API地址
3. 上传代码并提交审核

---

## 生产环境最佳实践

### 1. 安全配置

```yaml
# docker-compose.yml 生产配置
services:
  backend:
    environment:
      # 使用强密码
      JWT_SECRET: ${JWT_SECRET}  # 从环境变量读取
      DB_PASSWORD: ${DB_PASSWORD}
```

```bash
# 创建 .env 文件（不要提交到版本控制）
JWT_SECRET=your-very-long-random-secret-key
DB_PASSWORD=your-strong-database-password
```

### 2. HTTPS配置

```nginx
server {
    listen 443 ssl;
    server_name admin.example.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    # ... 其他配置
}
```

### 3. 数据备份

```bash
# 定时备份脚本
#!/bin/bash
DATE=$(date +%Y%m%d)
docker exec file-cabinet-mysql mysqldump -u cabinet_user -p'password' file_cabinet > backup_$DATE.sql

# 添加到crontab
0 2 * * * /path/to/backup.sh
```

### 4. 日志管理

```yaml
# docker-compose.yml 日志配置
services:
  backend:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 5. 监控告警

```bash
# 健康检查
curl http://localhost:3100/api/health

# 使用监控工具（如Prometheus + Grafana）
```

### 6. 性能优化

- 启用Redis缓存热点数据
- 配置MySQL连接池
- 使用CDN加速静态资源
- 启用Gzip压缩

---

## 常见问题

### Q1: 端口被占用

```bash
# 查看端口占用
lsof -i :3100
lsof -i :8100

# 修改docker-compose.yml中的端口映射
ports:
  - "3101:3000"  # 改为其他端口
```

### Q2: 数据库连接失败

```bash
# 检查MySQL服务状态
docker-compose logs mysql

# 检查连接配置
docker exec -it file-cabinet-backend sh
ping mysql
```

### Q3: 内存不足

```yaml
# 限制容器内存
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 512M
```

### Q4: 跨域问题

后端已配置CORS，如仍有问题检查：
- Nginx代理配置
- 请求头设置

### Q5: 小程序域名配置

1. 登录微信公众平台
2. 开发 -> 开发设置 -> 服务器域名
3. 添加request合法域名

### Q6: 新增文件/柜子报错 "Data too long for column 'qrcode'"

二维码 base64 数据超长，需执行数据库迁移：

```bash
# Docker 环境
docker exec -i file-cabinet-mysql mysql -ucabinet_user -pcabinet123456 file_cabinet < backend/sql/alter_qrcode_mediumtext.sql

# 或手动连接 MySQL 执行
mysql -u cabinet_user -p file_cabinet < backend/sql/alter_qrcode_mediumtext.sql
```

---

## 技术支持

如有部署问题，请查看日志或联系技术支持。
