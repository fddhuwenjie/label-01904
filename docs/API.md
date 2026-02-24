# 文件柜位置检索系统 - API接口文档

## 基础信息

- 基础URL: `http://localhost:3100/api`
- 数据格式: JSON
- 认证方式: Bearer Token (JWT)

## 通用响应格式

### 成功响应
```json
{
  "code": 0,
  "data": {},
  "message": "操作成功"
}
```

### 错误响应
```json
{
  "code": 400,
  "message": "错误信息"
}
```

### 状态码说明
| 状态码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权/Token无效 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 认证接口

### 1. 管理后台登录

**POST** `/auth/login`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | string | 是 | 用户名 |
| password | string | 是 | 密码 |

**请求示例**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**响应示例**
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "nickname": "系统管理员",
      "role": "admin",
      "avatar": ""
    }
  }
}
```

### 2. 微信小程序登录

**POST** `/auth/wxlogin`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| code | string | 是 | 微信登录code |
| userInfo | object | 否 | 用户信息 |

**请求示例**
```json
{
  "code": "wx_login_code",
  "userInfo": {
    "nickName": "微信用户",
    "avatarUrl": "https://..."
  }
}
```

**响应示例**
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "openid": "oXXXX",
    "user": {
      "id": 1,
      "nickname": "微信用户",
      "avatar": "",
      "role": "user"
    }
  }
}
```

### 3. 获取当前用户信息

**GET** `/auth/profile`

**请求头**
```
Authorization: Bearer <token>
```

**响应示例**
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "username": "admin",
    "nickname": "系统管理员",
    "avatar": "",
    "phone": "",
    "email": "",
    "role": "admin",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. 获取用户列表

**GET** `/auth/users`

**请求头**
```
Authorization: Bearer <token>
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认1 |
| pageSize | number | 否 | 每页数量，默认10 |
| keyword | string | 否 | 搜索关键词 |

**响应示例**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "username": "admin",
        "nickname": "系统管理员",
        "role": "admin",
        "status": 1,
        "last_login": "2024-01-01T00:00:00.000Z",
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  }
}
```

---

## 文件接口

### 1. 搜索文件

**GET** `/files/search`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | string | 否 | 搜索关键词（编号/名称/部门/标签） |
| department | string | 否 | 部门筛选 |
| status | string | 否 | 状态筛选：normal/borrowed/archived |
| page | number | 否 | 页码，默认1 |
| pageSize | number | 否 | 每页数量，默认20 |

**请求头**
```
openid: <用户openid>  // 用于记录搜索历史
```

**响应示例**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "file_no": "DOC-2024-001",
        "name": "2024年度工作计划",
        "department": "行政部",
        "category": "计划文件",
        "cabinet_id": 1,
        "cabinet_no": "A-001",
        "cabinet_name": "A区1号柜",
        "layer": 1,
        "position": 1,
        "box_no": "BOX-001",
        "status": "normal",
        "borrower": null,
        "borrow_date": null,
        "description": "",
        "tags": "",
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  }
}
```

### 2. 获取文件列表

**GET** `/files`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| cabinet_id | number | 否 | 柜子ID筛选 |
| department | string | 否 | 部门筛选 |
| status | string | 否 | 状态筛选 |
| category | string | 否 | 分类筛选 |
| page | number | 否 | 页码 |
| pageSize | number | 否 | 每页数量 |

### 3. 获取文件详情

**GET** `/files/:id`

**响应示例**
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "file_no": "DOC-2024-001",
    "name": "2024年度工作计划",
    "department": "行政部",
    "category": "计划文件",
    "cabinet_id": 1,
    "cabinet_no": "A-001",
    "cabinet_name": "A区1号柜",
    "cabinet_location": "档案室A区左侧第一排",
    "room": "A101",
    "floor": "1F",
    "building": "行政楼",
    "layer": 1,
    "position": 1,
    "box_no": "BOX-001",
    "status": "normal",
    "borrower": null,
    "borrow_date": null,
    "return_date": null,
    "archive_date": "2024-01-15",
    "expire_date": null,
    "description": "",
    "tags": "",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. 通过编号获取文件

**GET** `/files/no/:fileNo`

### 5. 创建文件

**POST** `/files`

**请求头**
```
Authorization: Bearer <token>
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file_no | string | 是 | 文件编号（唯一） |
| name | string | 是 | 文件名称 |
| department | string | 否 | 所属部门 |
| category | string | 否 | 文件分类 |
| cabinet_id | number | 否 | 柜子ID |
| layer | number | 否 | 层数 |
| position | number | 否 | 位置 |
| box_no | string | 否 | 盒号 |
| status | string | 否 | 状态，默认normal |
| description | string | 否 | 描述 |
| tags | string | 否 | 标签，逗号分隔 |
| expire_date | date | 否 | 到期日期 |

**请求示例**
```json
{
  "file_no": "DOC-2024-011",
  "name": "新文件",
  "department": "行政部",
  "category": "计划文件",
  "cabinet_id": 1,
  "layer": 1,
  "position": 3,
  "status": "normal"
}
```

### 6. 更新文件

**PUT** `/files/:id`

**请求头**
```
Authorization: Bearer <token>
```

### 7. 删除文件

**DELETE** `/files/:id`

**请求头**
```
Authorization: Bearer <token>
```

**权限要求**: 管理员

### 8. 生成文件二维码

**POST** `/files/:id/qrcode`

**请求头**
```
Authorization: Bearer <token>
```

**响应示例**
```json
{
  "code": 0,
  "data": {
    "qrcode": "data:image/png;base64,..."
  }
}
```

### 9. 获取搜索历史

**GET** `/files/search-history`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| openid | string | 是 | 用户openid |

### 10. 清除搜索历史

**DELETE** `/files/search-history`

### 11. 获取部门列表

**GET** `/files/meta/departments`

### 12. 获取分类列表

**GET** `/files/meta/categories`

---

## 柜子接口

### 1. 获取柜子列表

**GET** `/cabinets`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| room | string | 否 | 房间筛选 |
| floor | string | 否 | 楼层筛选 |
| building | string | 否 | 建筑筛选 |
| page | number | 否 | 页码 |
| pageSize | number | 否 | 每页数量 |

**响应示例**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "cabinet_no": "A-001",
        "name": "A区1号柜",
        "location": "档案室A区左侧第一排",
        "room": "A101",
        "floor": "1F",
        "building": "行政楼",
        "layers": 6,
        "columns": 4,
        "row_index": 0,
        "col_index": 0,
        "color": "#409EFF",
        "status": 1,
        "file_count": 5,
        "borrowed_count": 1
      }
    ],
    "total": 6,
    "page": 1,
    "pageSize": 50
  }
}
```

### 2. 获取柜位图布局

**GET** `/cabinets/layout`

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| room | string | 否 | 房间筛选 |

**响应示例**
```json
{
  "code": 0,
  "data": {
    "cabinets": [...],
    "layout": {
      "0": [...],
      "1": [...]
    }
  }
}
```

### 3. 获取柜子详情

**GET** `/cabinets/:id`

### 4. 通过编号获取柜子

**GET** `/cabinets/no/:cabinetNo`

### 5. 创建柜子

**POST** `/cabinets`

**请求头**
```
Authorization: Bearer <token>
```

**权限要求**: 管理员

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| cabinet_no | string | 是 | 柜子编号（唯一） |
| name | string | 是 | 柜子名称 |
| location | string | 否 | 位置描述 |
| room | string | 否 | 所在房间 |
| floor | string | 否 | 所在楼层 |
| building | string | 否 | 所在建筑 |
| layers | number | 否 | 层数，默认5 |
| columns | number | 否 | 每层列数，默认3 |
| row_index | number | 否 | 布局行索引 |
| col_index | number | 否 | 布局列索引 |
| color | string | 否 | 显示颜色 |
| description | string | 否 | 描述 |

### 6. 更新柜子

**PUT** `/cabinets/:id`

### 7. 删除柜子

**DELETE** `/cabinets/:id`

**注意**: 柜子内有文件时无法删除

### 8. 生成柜子二维码

**POST** `/cabinets/:id/qrcode`

### 9. 获取房间列表

**GET** `/cabinets/meta/rooms`

---

## 统计接口

### 1. 获取统计数据

**GET** `/statistics`

**响应示例**
```json
{
  "code": 0,
  "data": {
    "totalFiles": 10,
    "totalCabinets": 6,
    "statusStats": {
      "normal": 7,
      "borrowed": 2,
      "archived": 1
    },
    "departmentStats": [
      { "department": "行政部", "count": 4 },
      { "department": "人力资源部", "count": 2 }
    ],
    "borrowedFiles": [...],
    "expiringFiles": [...]
  }
}
```

---

## 日志接口

### 1. 获取操作日志

**GET** `/logs`

**请求头**
```
Authorization: Bearer <token>
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 否 | 操作类型筛选 |
| module | string | 否 | 模块筛选 |
| startDate | date | 否 | 开始日期 |
| endDate | date | 否 | 结束日期 |
| page | number | 否 | 页码 |
| pageSize | number | 否 | 每页数量 |

---

## 数据导入导出接口

### 1. 下载导入模板

**GET** `/files/template`

**响应**: CSV模板文件下载

**模板字段说明**
| 字段 | 说明 | 必填 |
|------|------|------|
| file_no | 文件编号 | 是 |
| name | 文件名称 | 是 |
| department | 所属部门 | 否 |
| category | 文件分类 | 否 |
| cabinet_no | 柜子编号 | 否 |
| layer | 层数 | 否 |
| position | 位置 | 否 |
| box_no | 盒号 | 否 |
| status | 状态(normal/borrowed/archived) | 否 |
| description | 描述 | 否 |
| tags | 标签 | 否 |

### 2. 数据导出

**GET** `/files/export`

**请求头**
```
Authorization: Bearer <token>
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| files | string | 否 | 是否导出文件数据(1/0) |
| cabinets | string | 否 | 是否导出柜子数据(1/0) |
| logs | string | 否 | 是否导出操作日志(1/0) |
| format | string | 否 | 导出格式(json/excel)，默认json |

**响应**: JSON或CSV文件下载

### 3. 批量导入文件

**POST** `/files/import`

**请求头**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**权限要求**: 管理员

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | file | 是 | Excel/CSV文件 |

**响应示例**
```json
{
  "code": 0,
  "data": {
    "success": 10,
    "failed": 2,
    "errors": [
      { "row": 3, "message": "缺少必填字段file_no或name" }
    ]
  }
}
```

### 4. 旧版批量导入（兼容）

**POST** `/upload/import-files`

**请求头**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**权限要求**: 管理员

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | file | 是 | Excel文件(.xlsx/.xls) |

**响应示例**
```json
{
  "code": 0,
  "data": {
    "successCount": 10,
    "failCount": 2,
    "errors": [
      { "row": "DOC-001", "error": "文件编号已存在" }
    ]
  },
  "message": "导入完成: 成功10条, 失败2条"
}
```

### 5. 旧版导出文件数据（兼容）

**GET** `/upload/export-files`

**请求头**
```
Authorization: Bearer <token>
```

**请求参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| cabinet_id | number | 否 | 柜子ID筛选 |
| department | string | 否 | 部门筛选 |
| status | string | 否 | 状态筛选 |

**响应**: Excel文件下载

### 6. 旧版下载导入模板（兼容）

**GET** `/upload/template`

**响应**: Excel模板文件下载

### 7. 旧版数据备份（兼容）

**GET** `/upload/backup`

**请求头**
```
Authorization: Bearer <token>
```

**权限要求**: 管理员

**响应**: JSON备份文件下载

---

## 健康检查

### 1. 服务健康检查

**GET** `/health`

**响应示例**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

## 数据字典

### 文件状态 (status)
| 值 | 说明 |
|------|------|
| normal | 正常 |
| borrowed | 借阅中 |
| archived | 已归档 |
| destroyed | 已销毁 |

### 用户角色 (role)
| 值 | 说明 |
|------|------|
| admin | 管理员 |
| manager | 管理者 |
| user | 普通用户 |

### 用户状态 (status)
| 值 | 说明 |
|------|------|
| 0 | 禁用 |
| 1 | 启用 |
