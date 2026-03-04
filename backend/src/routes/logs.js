const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// 获取操作日志（仅管理员可访问）
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, pageSize = 20, action, module, user_id, start_date, end_date } = req.query;
    const offset = (page - 1) * pageSize;

    let sql = 'SELECT * FROM operation_log WHERE 1=1';
    let countSql = 'SELECT COUNT(*) as total FROM operation_log WHERE 1=1';
    const params = [];

    if (action) {
      sql += ' AND action = ?';
      countSql += ' AND action = ?';
      params.push(action);
    }

    if (module) {
      sql += ' AND module = ?';
      countSql += ' AND module = ?';
      params.push(module);
    }

    if (user_id) {
      sql += ' AND user_id = ?';
      countSql += ' AND user_id = ?';
      params.push(user_id);
    }

    if (start_date) {
      sql += ' AND created_at >= ?';
      countSql += ' AND created_at >= ?';
      params.push(start_date);
    }

    if (end_date) {
      sql += ' AND created_at <= ?';
      countSql += ' AND created_at <= ?';
      params.push(end_date);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';

    const [logs] = await pool.query(sql, [...params, parseInt(pageSize), offset]);
    const [countResult] = await pool.query(countSql, params);

    res.json({
      code: 0,
      data: {
        list: logs,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 导出日志
router.get('/export', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let sql = 'SELECT * FROM operation_log WHERE 1=1';
    const params = [];

    if (start_date) {
      sql += ' AND created_at >= ?';
      params.push(start_date);
    }

    if (end_date) {
      sql += ' AND created_at <= ?';
      params.push(end_date);
    }

    sql += ' ORDER BY created_at DESC';

    const [logs] = await pool.query(sql, params);

    res.json({ code: 0, data: logs });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
