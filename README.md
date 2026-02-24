# 文件柜位置检索系统

## 题目内容
请帮我开发一个微信小程序，实现文件柜位置检索系统。 

### 项目概述 
开发一个用于办公室/档案室的文件位置管理小程序，通过输入文件编号快速定位到具体的柜子位置。 

### 技术栈要求 
- 前端：微信小程序原生开发或Taro框架 
- 后端：云开发或Node.js + MySQL 
- UI：使用ColorUI或Vant Weapp组件库 

### 核心功能需求 

#### 1. 首页模块 
- 顶部搜索栏（支持文件编号、名称、部门搜索） 
- 最近搜索记录显示 
- 快捷操作入口： 
* 扫码查询 
* 批量导入 
* 柜位图查看 

#### 2. 搜索查询页面 
- 输入文件编号/名称 
- 显示搜索结果卡片： 
* 文件基本信息（编号、名称、部门） 
* 位置信息（柜号、层数、具体位置） 
* 可视化位置标识 
- 操作按钮： 
* 复制位置信息 
* 导航到柜位图 
* 分享位置信息 

#### 3. 柜位图页面 
- 可视化展示柜子布局 
- 点击柜子显示该柜内文件列表 
- 支持按颜色标记文件状态（如：正常、借出、归档中） 

#### 4. 扫码功能 
- 扫描文件二维码直接定位 
- 支持生成柜子/文件二维码 

#### 5. 管理功能（需权限） 
- 文件信息增删改查 
- 批量导入Excel数据 
- 数据备份导出 
- 操作日志查看 

### 数据管理需求 

#### 1. 数据库设计 
- 文件信息表（file_info） 
- 柜子信息表（cabinet_info） 
- 操作记录表（operation_log） 
- 用户权限表（user_auth） 

#### 2. 云函数列表 
- searchFile：文件检索 
- addFile：添加文件记录 
- updatePosition：更新位置 
- getStatistics：获取统计信息 

### UI/UX设计要求 
1. 简洁清晰的界面设计 
2. 蓝色为主色调（专业感） 
3. 重要信息突出显示 
4. 搜索响应时间<1秒 

### 性能要求 
1. 首次加载时间<3秒 
2. 支持离线搜索缓存 
3. 图片懒加载 
4. 数据分页加载 

### 扩展功能建议 
1. 文件借阅管理 
2. 到期提醒功能 
3. 多仓库管理 
4. 数据统计报表 
5. 多语言支持 

### 交付要求 
1. 完整可运行的微信小程序 
2. 详细的部署文档 
3. 用户操作手册 
4. 后台管理界面 
5. API接口文档 

请按以下步骤开发： 
1. 设计数据库结构和API接口 
2. 开发后端管理功能 
3. 实现微信小程序前端 
4. 测试和优化 
5. 部署上线指导

### 项目概述
开发一个用于办公室/档案室的文件位置管理小程序，通过输入文件编号快速定位到具体的柜子位置。

### 技术栈要求
- 前端：微信小程序原生开发或Taro框架
- 后端：云开发或Node.js + MySQL
- UI：使用ColorUI或Vant Weapp组件库

### 核心功能需求

#### 1. 首页模块
- 顶部搜索栏（支持文件编号、名称、部门搜索）
- 最近搜索记录显示
- 快捷操作入口：
  - 扫码查询
  - 批量导入
  - 柜位图查看

#### 2. 搜索查询页面
- 输入文件编号/名称
- 显示搜索结果卡片：
  - 文件基本信息（编号、名称、部门）
  - 位置信息（柜号、层数、具体位置）
  - 可视化位置标识
- 操作按钮：
  - 复制位置信息
  - 导航到柜位图
  - 分享位置信息

#### 3. 柜位图页面
- 可视化展示柜子布局
- 点击柜子显示该柜内文件列表
- 支持按颜色标记文件状态（如：正常、借出、归档中）

#### 4. 扫码功能
- 扫描文件二维码直接定位
- 支持生成柜子/文件二维码

#### 5. 管理功能（需权限）
- 文件信息增删改查
- 批量导入Excel数据
- 数据备份导出
- 操作日志查看

### 数据管理需求

#### 1. 数据库设计
- 文件信息表（file_info）
- 柜子信息表（cabinet_info）
- 操作记录表（operation_log）
- 用户权限表（user_auth）

#### 2. 云函数列表
- searchFile：文件检索
- addFile：添加文件记录
- updatePosition：更新位置
- getStatistics：获取统计信息

### UI/UX设计要求
1. 简洁清晰的界面设计
2. 蓝色为主色调（专业感）
3. 重要信息突出显示
4. 搜索响应时间<1秒

### 性能要求
1. 首次加载时间<3秒
2. 支持离线搜索缓存
3. 图片懒加载
4. 数据分页加载

### 扩展功能建议
1. 文件借阅管理
2. 到期提醒功能
3. 多仓库管理
4. 数据统计报表
5. 多语言支持

### 交付要求
1. 完整可运行的微信小程序
2. 详细的部署文档
3. 用户操作手册
4. 后台管理界面
5. API接口文档

---

## 项目实现

一个用于办公室/档案室的文件位置管理系统，通过输入文件编号快速定位到具体的柜子位置。

## 功能特性

- 🔍 快速搜索 - 支持文件编号、名称、部门、标签多维度搜索
- 📷 扫码定位 - 扫描二维码快速定位文件或柜子
- 📍 柜位图 - 可视化展示柜子布局和文件状态
- 📊 数据统计 - 仪表盘展示文件、柜子、借阅等统计数据
- 📁 文件管理 - 完整的文件CRUD、批量导入导出
- 🗄️ 柜子管理 - 柜子信息维护、二维码生成
- 👥 用户管理 - 多角色权限控制
- 📝 操作日志 - 完整的操作记录追踪
- 💾 数据备份 - 支持数据导出备份

## 技术栈

| 模块 | 技术 |
|------|------|
| 微信小程序 | 原生开发 + Vant Weapp |
| 管理后台 | Vue3 + Element Plus + Vite |
| 后端服务 | Node.js + Express |
| 数据库 | MySQL 8.0 |
| 缓存 | Redis |
| 容器化 | Docker + Docker Compose |

## 文档

- [用户操作手册](docs/USER_MANUAL.md) - 小程序和管理后台使用指南
- [部署文档](docs/DEPLOYMENT.md) - Docker和手动部署说明
- [API接口文档](docs/API.md) - 完整的API接口说明
- [环境变量配置](.env.example) - 环境变量配置示例

## 快速开始

### 环境要求

- Docker 20.0+
- Docker Compose 2.0+
- 微信开发者工具（小程序开发）

### 启动服务

```bash
# 1. 克隆项目
git clone <repository-url>
cd file-cabinet-system

# 2. 启动所有服务
docker-compose up --build -d

# 3. 访问服务
# - 管理后台: http://localhost:8100
# - 后端API: http://localhost:3100
# - 小程序: 使用微信开发者工具打开 frontend-mp 目录

# 4. 停止服务
docker-compose down

# 5. 停止并删除数据卷（清除所有数据）
docker-compose down -v
```

### 服务端口

| 服务 | 端口 | 说明 |
|------|------|------|
| backend | 3100 | 后端API服务 |
| frontend-admin | 8100 | 管理后台 |
| mysql | 内部 | MySQL数据库 (仅容器内访问) |
| redis | 内部 | Redis缓存 (仅容器内访问) |

## 测试账号

### 管理后台
- 管理员: `admin` / `admin123`
- 普通用户: `user` / `user123`

### 小程序
- 默认使用模拟登录，无需微信授权即可使用
- 真实微信登录配置见下方说明

## 微信小程序配置

### 关于 AppID

本项目小程序代码中 **未硬编码任何 AppID**，您需要根据实际情况配置：

1. **开发测试阶段**：可使用微信开发者工具的"测试号"功能，无需真实 AppID
2. **正式发布阶段**：需要在 [微信公众平台](https://mp.weixin.qq.com/) 注册小程序获取 AppID

#### 配置步骤

1. 打开 `frontend-mp/project.config.json`
2. 将 `appid` 字段修改为您的小程序 AppID
3. 如需真实微信登录，还需在 `.env` 或 `docker-compose.yml` 中配置：
   ```yaml
   WX_APPID: your_appid
   WX_SECRET: your_secret
   ```

### 模拟登录（默认）
```yaml
# docker-compose.yml
WX_LOGIN_MODE: mock
```
- 无需微信授权，方便本地开发测试
- 使用模拟 openid，不依赖真实微信环境

### 真实微信登录
```yaml
# docker-compose.yml
WX_LOGIN_MODE: real
WX_APPID: your_appid      # 微信小程序 AppID
WX_SECRET: your_secret    # 微信小程序 AppSecret
```
- 需要在[微信公众平台](https://mp.weixin.qq.com/)注册小程序
- 需要配置服务器域名白名单
- 需要将后端服务部署到公网并配置 HTTPS

## 项目结构

```
file-cabinet-system/
├── backend/                 # 后端API服务
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   ├── middleware/     # 中间件
│   │   ├── routes/         # 路由
│   │   └── app.js          # 入口文件
│   ├── sql/                # 数据库脚本
│   ├── Dockerfile
│   └── package.json
├── frontend-admin/          # 管理后台
│   ├── src/
│   │   ├── api/            # API接口
│   │   ├── router/         # 路由
│   │   ├── stores/         # 状态管理
│   │   ├── styles/         # 样式
│   │   └── views/          # 页面
│   ├── Dockerfile
│   └── package.json
├── frontend-mp/             # 微信小程序
│   ├── images/             # 图片资源
│   ├── pages/              # 页面
│   ├── app.js              # 入口文件
│   └── app.json            # 配置文件
├── docker-compose.yml       # Docker编排
└── README.md
```

## 数据库设计

### ER图

```
┌─────────────┐     ┌─────────────┐
│  user_auth  │     │cabinet_info │
├─────────────┤     ├─────────────┤
│ id (PK)     │     │ id (PK)     │
│ username    │     │ cabinet_no  │
│ password    │     │ name        │
│ nickname    │     │ location    │
│ role        │     │ room        │
│ openid      │     │ floor       │
│ status      │     │ building    │
└─────────────┘     │ layers      │
                    │ color       │
                    └──────┬──────┘
                           │
                           │ 1:N
                           ▼
┌─────────────┐     ┌─────────────┐
│operation_log│     │  file_info  │
├─────────────┤     ├─────────────┤
│ id (PK)     │     │ id (PK)     │
│ user_id     │     │ file_no     │
│ action      │     │ name        │
│ module      │     │ department  │
│ content     │     │ cabinet_id  │◄─FK
│ created_at  │     │ layer       │
└─────────────┘     │ position    │
                    │ status      │
┌─────────────┐     │ borrower    │
│search_history│    └─────────────┘
├─────────────┤
│ id (PK)     │
│ openid      │
│ keyword     │
│ result_count│
└─────────────┘
```

### 表结构说明

| 表名 | 说明 | 主要字段 |
|------|------|----------|
| user_auth | 用户权限表 | username, password, role, openid |
| cabinet_info | 柜子信息表 | cabinet_no, name, location, room, layers |
| file_info | 文件信息表 | file_no, name, department, cabinet_id, status |
| operation_log | 操作记录表 | user_id, action, module, content |
| search_history | 搜索历史表 | openid, keyword, result_count |

## API文档

### 认证接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 管理后台登录 |
| POST | /api/auth/wxlogin | 微信小程序登录 |
| GET | /api/auth/profile | 获取当前用户信息 |
| GET | /api/auth/users | 获取用户列表 |

### 文件接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/files | 获取文件列表 |
| GET | /api/files/search | 搜索文件 |
| GET | /api/files/:id | 获取文件详情 |
| GET | /api/files/no/:fileNo | 通过编号获取文件 |
| POST | /api/files | 创建文件 |
| PUT | /api/files/:id | 更新文件 |
| DELETE | /api/files/:id | 删除文件 |
| POST | /api/files/:id/qrcode | 生成文件二维码 |
| GET | /api/files/meta/departments | 获取部门列表 |
| GET | /api/files/meta/categories | 获取分类列表 |

### 柜子接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/cabinets | 获取柜子列表 |
| GET | /api/cabinets/layout | 获取柜位图布局 |
| GET | /api/cabinets/:id | 获取柜子详情 |
| GET | /api/cabinets/no/:cabinetNo | 通过编号获取柜子 |
| POST | /api/cabinets | 创建柜子 |
| PUT | /api/cabinets/:id | 更新柜子 |
| DELETE | /api/cabinets/:id | 删除柜子 |
| POST | /api/cabinets/:id/qrcode | 生成柜子二维码 |
| GET | /api/cabinets/meta/rooms | 获取房间列表 |

### 数据接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/statistics | 获取统计数据 |
| GET | /api/logs | 获取操作日志 |
| POST | /api/upload/import-files | 批量导入文件 |
| GET | /api/upload/export-files | 导出文件数据 |
| GET | /api/upload/template | 下载导入模板 |
| GET | /api/upload/backup | 数据备份 |

## 功能说明

### 小程序功能

1. **首页** - 搜索入口、快捷操作、最近搜索
2. **搜索** - 多条件搜索、搜索历史、结果列表
3. **柜位图** - 可视化布局、状态标记、房间筛选
4. **扫码** - 二维码扫描、手动输入编号
5. **文件详情** - 位置信息、复制分享、跳转柜子
6. **我的** - 用户信息、统计数据、搜索历史

### 管理后台功能

1. **数据概览** - 统计卡片、图表分析、待办事项
2. **文件管理** - CRUD、批量导入、导出、二维码
3. **柜子管理** - CRUD、布局配置、二维码
4. **柜位图** - 可视化管理、状态查看
5. **操作日志** - 操作记录查询
6. **用户管理** - 用户列表查看
7. **系统设置** - 数据备份、系统信息

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| NODE_ENV | 运行环境 | production |
| DB_HOST | 数据库主机 | mysql |
| DB_PORT | 数据库端口 | 3306 |
| DB_USER | 数据库用户 | cabinet_user |
| DB_PASSWORD | 数据库密码 | cabinet123456 |
| DB_NAME | 数据库名 | file_cabinet |
| JWT_SECRET | JWT密钥 | - |
| WX_LOGIN_MODE | 微信登录模式 | mock |
| WX_APPID | 微信AppID | - |
| WX_SECRET | 微信AppSecret | - |

## 开发说明

### 本地开发

```bash
# 后端开发
cd backend
npm install
npm run dev

# 管理后台开发
cd frontend-admin
npm install
npm run dev

# 小程序开发
# 使用微信开发者工具打开 frontend-mp 目录
```

### 构建部署

```bash
# 构建所有服务
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f backend
```

## License

MIT
