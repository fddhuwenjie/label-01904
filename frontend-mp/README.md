# 文件柜位置检索系统 - 微信小程序

## 技术栈

- 微信小程序原生开发
- Vant Weapp 组件库

## 开发环境配置

### 1. 安装依赖

```bash
cd frontend-mp
npm install
```

### 2. 构建 npm

使用微信开发者工具打开项目后：

1. 点击菜单栏 "工具" -> "构建 npm"
2. 等待构建完成
3. 重新编译项目

### 3. 配置服务器地址

修改 `app.js` 中的 `baseUrl`：

```javascript
globalData: {
  baseUrl: 'http://localhost:3100/api',  // 开发环境
  // baseUrl: 'https://your-domain.com/api',  // 生产环境
}
```

## 项目结构

```
frontend-mp/
├── images/              # 图片资源
├── pages/               # 页面
│   ├── index/          # 首页
│   ├── search/         # 搜索
│   ├── cabinet-map/    # 柜位图
│   ├── scan/           # 扫码
│   ├── file-detail/    # 文件详情
│   ├── cabinet-detail/ # 柜子详情
│   └── my/             # 我的
├── app.js              # 入口文件
├── app.json            # 配置文件
├── app.wxss            # 全局样式
├── package.json        # npm配置
└── project.config.json # 项目配置
```

## Vant Weapp 组件使用

项目已在 `app.json` 中全局注册以下 Vant 组件：

- van-button - 按钮
- van-cell / van-cell-group - 单元格
- van-icon - 图标
- van-image - 图片
- van-loading - 加载
- van-popup - 弹出层
- van-search - 搜索
- van-tag - 标签
- van-empty - 空状态
- van-grid / van-grid-item - 宫格
- van-toast - 轻提示
- van-dialog - 弹窗
- van-action-sheet - 动作面板
- van-field - 输入框
- van-picker - 选择器

## 注意事项

1. 开发环境需要在微信开发者工具中关闭"域名校验"
2. 生产环境需要在微信公众平台配置服务器域名
3. 扫码功能需要真机调试
4. **Vant 图标字体**：已使用本地 `fonts/vant-icon.woff2`，避免 `at.alicdn.com` 加载失败 (ERR_CACHE_MISS)。`npm install` 后会自动执行 postinstall 补丁
