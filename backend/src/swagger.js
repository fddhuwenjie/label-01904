/**
 * Swagger/OpenAPI 配置
 * 访问 /api-docs 查看API文档
 */

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: '文件柜位置检索系统 API',
    version: '1.0.0',
    description: '文件柜位置检索系统后端API文档，提供文件管理、柜子管理、用户认证等功能',
    contact: {
      name: 'API Support'
    }
  },
  servers: [
    {
      url: '/api',
      description: 'API服务器'
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas: {
      File: {
        type: 'object',
        properties: {
          id: { type: 'integer', description: '文件ID' },
          file_no: { type: 'string', description: '文件编号' },
          name: { type: 'string', description: '文件名称' },
          department: { type: 'string', description: '所属部门' },
          category: { type: 'string', description: '文件分类' },
          cabinet_id: { type: 'integer', description: '柜子ID' },
          layer: { type: 'integer', description: '层数' },
          position: { type: 'integer', description: '位置' },
          status: { type: 'string', enum: ['normal', 'borrowed', 'archived', 'destroyed'] },
          tags: { type: 'string', description: '标签' }
        }
      },
      Cabinet: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          cabinet_no: { type: 'string', description: '柜子编号' },
          name: { type: 'string', description: '柜子名称' },
          building: { type: 'string', description: '楼栋' },
          floor: { type: 'string', description: '楼层' },
          room: { type: 'string', description: '房间' },
          layers: { type: 'integer', description: '层数' },
          positions_per_layer: { type: 'integer', description: '每层位置数' }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          username: { type: 'string' },
          nickname: { type: 'string' },
          role: { type: 'string', enum: ['admin', 'manager', 'user'] },
          avatar: { type: 'string' }
        }
      },
      ApiResponse: {
        type: 'object',
        properties: {
          code: { type: 'integer', description: '状态码，0表示成功' },
          message: { type: 'string', description: '响应消息' },
          data: { type: 'object', description: '响应数据' }
        }
      },
      PaginatedResponse: {
        type: 'object',
        properties: {
          code: { type: 'integer' },
          data: {
            type: 'object',
            properties: {
              list: { type: 'array', items: {} },
              total: { type: 'integer' },
              page: { type: 'integer' },
              pageSize: { type: 'integer' }
            }
          }
        }
      }
    }
  },
  paths: {
    '/auth/login': {
      post: {
        tags: ['认证'],
        summary: '管理员登录',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'admin' },
                  password: { type: 'string', example: 'admin123' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: '登录成功', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiResponse' } } } },
          401: { description: '用户名或密码错误' }
        }
      }
    },
    '/auth/wxlogin': {
      post: {
        tags: ['认证'],
        summary: '微信小程序登录',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  code: { type: 'string', description: '微信登录code' },
                  userInfo: { type: 'object', description: '用户信息' }
                }
              }
            }
          }
        },
        responses: { 200: { description: '登录成功' } }
      }
    },
    '/files/search': {
      get: {
        tags: ['文件管理'],
        summary: '搜索文件',
        parameters: [
          { name: 'keyword', in: 'query', schema: { type: 'string' }, description: '搜索关键词' },
          { name: 'department', in: 'query', schema: { type: 'string' }, description: '部门筛选' },
          { name: 'status', in: 'query', schema: { type: 'string' }, description: '状态筛选' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 20 } }
        ],
        responses: { 200: { description: '搜索结果', content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginatedResponse' } } } } }
      }
    },
    '/files': {
      get: {
        tags: ['文件管理'],
        summary: '获取文件列表',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer' } },
          { name: 'cabinet_id', in: 'query', schema: { type: 'integer' } },
          { name: 'status', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: '文件列表' } }
      },
      post: {
        tags: ['文件管理'],
        summary: '创建文件',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/File' }
            }
          }
        },
        responses: { 200: { description: '创建成功' }, 401: { description: '未授权' } }
      }
    },
    '/files/{id}': {
      get: {
        tags: ['文件管理'],
        summary: '获取文件详情',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: '文件详情' }, 404: { description: '文件不存在' } }
      },
      put: {
        tags: ['文件管理'],
        summary: '更新文件',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/File' } } } },
        responses: { 200: { description: '更新成功' } }
      },
      delete: {
        tags: ['文件管理'],
        summary: '删除文件',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: '删除成功' } }
      }
    },
    '/files/template': {
      get: {
        tags: ['文件管理'],
        summary: '下载导入模板',
        responses: { 200: { description: 'CSV模板文件' } }
      }
    },
    '/files/export': {
      get: {
        tags: ['文件管理'],
        summary: '导出数据',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'files', in: 'query', schema: { type: 'string', enum: ['0', '1'] } },
          { name: 'cabinets', in: 'query', schema: { type: 'string', enum: ['0', '1'] } },
          { name: 'format', in: 'query', schema: { type: 'string', enum: ['json', 'csv'] } }
        ],
        responses: { 200: { description: '导出文件' } }
      }
    },
    '/files/import': {
      post: {
        tags: ['文件管理'],
        summary: '批量导入文件',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/File' } }
                }
              }
            }
          }
        },
        responses: { 200: { description: '导入结果' } }
      }
    },
    '/cabinets': {
      get: {
        tags: ['柜子管理'],
        summary: '获取柜子列表',
        responses: { 200: { description: '柜子列表' } }
      },
      post: {
        tags: ['柜子管理'],
        summary: '创建柜子',
        security: [{ bearerAuth: [] }],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Cabinet' } } } },
        responses: { 200: { description: '创建成功' } }
      }
    },
    '/cabinets/layout': {
      get: {
        tags: ['柜子管理'],
        summary: '获取柜位图布局',
        parameters: [{ name: 'room', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: '布局数据' } }
      }
    },
    '/statistics/overview': {
      get: {
        tags: ['统计'],
        summary: '获取统计概览',
        responses: { 200: { description: '统计数据' } }
      }
    }
  }
};

module.exports = swaggerDefinition;
