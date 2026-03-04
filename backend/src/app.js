const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const fileRoutes = require('./routes/files');
const cabinetRoutes = require('./routes/cabinets');
const statisticsRoutes = require('./routes/statistics');
const logRoutes = require('./routes/logs');
const uploadRoutes = require('./routes/upload');
const swaggerSpec = require('./swagger');
const pool = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// 确保日志目录存在
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// 日志记录函数（异步写入避免阻塞）
const logToFile = (level, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  const logEntry = JSON.stringify({ timestamp, level, message, ...meta }) + '\n';
  const logFile = path.join(logDir, `${new Date().toISOString().slice(0, 10)}.log`);
  fs.appendFile(logFile, logEntry, (err) => {
    if (err) {
      console.error('Failed to write log:', err);
    }
  });
  console.log(`[${timestamp}] [${level}] ${message}`, meta);
};

// 请求日志中间件
const requestLogger = (req, res, next) => {
  const start = Date.now();
  const { method, url, ip } = req;
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    logToFile('INFO', 'HTTP Request', {
      method,
      url,
      ip: ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress,
      statusCode,
      duration: `${duration}ms`,
      userAgent: req.headers['user-agent']
    });
  });
  
  next();
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/cabinets', cabinetRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/upload', uploadRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Swagger API 文档
app.get('/api-docs', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>API文档 - 文件柜位置检索系统</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      spec: ${JSON.stringify(swaggerSpec)},
      dom_id: '#swagger-ui',
      presets: [SwaggerUIBundle.presets.apis, SwaggerUIBundle.SwaggerUIStandalonePreset],
      layout: "BaseLayout"
    });
  </script>
</body>
</html>
  `);
});

// OpenAPI JSON
app.get('/api-docs/json', (req, res) => {
  res.json(swaggerSpec);
});

// Error handler
app.use((err, req, res, next) => {
  logToFile('ERROR', err.message, {
    stack: err.stack,
    url: req.url,
    method: req.method
  });
  res.status(500).json({ code: 500, message: '服务器内部错误', error: err.message });
});

// 启动日志
app.listen(PORT, () => {
  logToFile('INFO', `Server started on port ${PORT}`);
  console.log(`Server running on port ${PORT}`);
  
  // 启动到期提醒定时任务
  startExpiryReminderTask();
});

// 到期提醒定时任务
async function checkExpiringFiles() {
  try {
    // 查询7天内即将到期的文件
    const [expiringFiles] = await pool.query(`
      SELECT f.*, c.cabinet_no, c.name as cabinet_name
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      WHERE f.expire_date IS NOT NULL 
        AND f.expire_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
        AND f.status != 'archived'
    `);

    if (expiringFiles.length > 0) {
      logToFile('INFO', `发现 ${expiringFiles.length} 个即将到期的文件`);
      
      // 记录到期提醒日志
      for (const file of expiringFiles) {
        const daysLeft = Math.ceil((new Date(file.expire_date) - new Date()) / (1000 * 60 * 60 * 24));
        await pool.query(
          'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [0, 'system', 'reminder', 'file', file.id, 'file', `文件 ${file.file_no} 将在 ${daysLeft} 天后到期`]
        );
      }
    }

    // 查询已过期的文件
    const [expiredFiles] = await pool.query(`
      SELECT id, file_no FROM file_info 
      WHERE expire_date IS NOT NULL 
        AND expire_date < CURDATE()
        AND status = 'normal'
    `);

    if (expiredFiles.length > 0) {
      logToFile('WARN', `发现 ${expiredFiles.length} 个已过期的文件`);
    }

    return { expiring: expiringFiles.length, expired: expiredFiles.length };
  } catch (error) {
    logToFile('ERROR', '到期检查失败', { error: error.message });
    return { error: error.message };
  }
}

function startExpiryReminderTask() {
  // 每天凌晨2点执行检查
  const runTask = () => {
    const now = new Date();
    const next = new Date();
    next.setHours(2, 0, 0, 0);
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
    const delay = next - now;
    
    setTimeout(async () => {
      logToFile('INFO', '执行到期提醒定时任务');
      await checkExpiringFiles();
      runTask(); // 安排下一次执行
    }, delay);
    
    logToFile('INFO', `到期提醒任务已安排，下次执行时间: ${next.toISOString()}`);
  };
  
  // 启动时先执行一次检查
  checkExpiringFiles();
  runTask();
}

// 手动触发到期检查的API
app.get('/api/files/check-expiry', async (req, res) => {
  const result = await checkExpiringFiles();
  res.json({ code: 0, data: result });
});
