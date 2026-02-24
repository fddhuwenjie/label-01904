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

const app = express();
const PORT = process.env.PORT || 3000;

// 确保日志目录存在
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// 日志记录函数
const logToFile = (level, message, meta = {}) => {
  const timestamp = new Date().toISOString();
  const logEntry = JSON.stringify({ timestamp, level, message, ...meta }) + '\n';
  const logFile = path.join(logDir, `${new Date().toISOString().slice(0, 10)}.log`);
  fs.appendFileSync(logFile, logEntry);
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
});
