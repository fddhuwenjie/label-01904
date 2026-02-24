const express = require('express');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// 获取统计数据
router.get('/', async (req, res) => {
  try {
    // 文件总数
    const [fileCount] = await pool.query('SELECT COUNT(*) as count FROM file_info');
    
    // 柜子总数
    const [cabinetCount] = await pool.query('SELECT COUNT(*) as count FROM cabinet_info WHERE status = 1');
    
    // 文件状态统计
    const [statusStats] = await pool.query(`
      SELECT status, COUNT(*) as count 
      FROM file_info 
      GROUP BY status
    `);
    
    // 部门文件统计
    const [departmentStats] = await pool.query(`
      SELECT department, COUNT(*) as count 
      FROM file_info 
      WHERE department IS NOT NULL
      GROUP BY department
      ORDER BY count DESC
      LIMIT 10
    `);
    
    // 最近7天新增文件
    const [recentFiles] = await pool.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count 
      FROM file_info 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    
    // 借阅中的文件
    const [borrowedFiles] = await pool.query(`
      SELECT f.*, c.cabinet_no, c.name as cabinet_name
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      WHERE f.status = 'borrowed'
      ORDER BY f.borrow_date DESC
      LIMIT 10
    `);
    
    // 即将到期的文件
    const [expiringFiles] = await pool.query(`
      SELECT f.*, c.cabinet_no, c.name as cabinet_name
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      WHERE f.expire_date IS NOT NULL 
        AND f.expire_date <= DATE_ADD(NOW(), INTERVAL 30 DAY)
        AND f.expire_date >= NOW()
      ORDER BY f.expire_date
      LIMIT 10
    `);

    res.json({
      code: 0,
      data: {
        totalFiles: fileCount[0].count,
        totalCabinets: cabinetCount[0].count,
        statusStats: statusStats.reduce((acc, item) => {
          acc[item.status] = item.count;
          return acc;
        }, {}),
        departmentStats,
        recentFiles,
        borrowedFiles,
        expiringFiles
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取柜子使用率
router.get('/cabinet-usage', async (req, res) => {
  try {
    const [usage] = await pool.query(`
      SELECT 
        c.id,
        c.cabinet_no,
        c.name,
        c.layers * c.columns as capacity,
        COUNT(f.id) as used,
        ROUND(COUNT(f.id) / (c.layers * c.columns) * 100, 2) as usage_rate
      FROM cabinet_info c
      LEFT JOIN file_info f ON c.id = f.cabinet_id
      WHERE c.status = 1
      GROUP BY c.id
      ORDER BY usage_rate DESC
    `);

    res.json({ code: 0, data: usage });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取分类统计
router.get('/category-stats', async (req, res) => {
  try {
    const [stats] = await pool.query(`
      SELECT category, COUNT(*) as count 
      FROM file_info 
      WHERE category IS NOT NULL
      GROUP BY category
      ORDER BY count DESC
    `);

    res.json({ code: 0, data: stats });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
