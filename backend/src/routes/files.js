const express = require('express');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// 参数校验辅助函数
const validateRequired = (fields, body) => {
  const missing = [];
  for (const field of fields) {
    if (!body[field] || (typeof body[field] === 'string' && !body[field].trim())) {
      missing.push(field);
    }
  }
  return missing;
};

const sanitizeInt = (value, defaultValue = 1, min = 1, max = 1000) => {
  const num = parseInt(value) || defaultValue;
  return Math.max(min, Math.min(max, num));
};

// 搜索文件
router.get('/search', async (req, res) => {
  try {
    const { keyword, department, status } = req.query;
    const page = sanitizeInt(req.query.page, 1, 1, 10000);
    const pageSize = sanitizeInt(req.query.pageSize, 20, 1, 100);
    const offset = (page - 1) * pageSize;

    let sql = `
      SELECT f.*, c.cabinet_no, c.name as cabinet_name, c.location as cabinet_location, c.room, c.floor, c.building
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      WHERE 1=1
    `;
    let countSql = 'SELECT COUNT(*) as total FROM file_info f WHERE 1=1';
    const params = [];

    if (keyword) {
      sql += ' AND (f.file_no LIKE ? OR f.name LIKE ? OR f.department LIKE ? OR f.tags LIKE ?)';
      countSql += ' AND (f.file_no LIKE ? OR f.name LIKE ? OR f.department LIKE ? OR f.tags LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    if (department) {
      sql += ' AND f.department = ?';
      countSql += ' AND f.department = ?';
      params.push(department);
    }

    if (status) {
      sql += ' AND f.status = ?';
      countSql += ' AND f.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY f.updated_at DESC LIMIT ? OFFSET ?';

    const [files] = await pool.query(sql, [...params, parseInt(pageSize), offset]);
    const [countResult] = await pool.query(countSql, params);

    // 记录搜索历史
    if (keyword && req.headers.openid) {
      await pool.query(
        'INSERT INTO search_history (openid, keyword, result_count) VALUES (?, ?, ?)',
        [req.headers.openid, keyword, countResult[0].total]
      );
    }

    res.json({
      code: 0,
      data: {
        list: files,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取搜索历史（返回最近查看的文件）
router.get('/search-history', async (req, res) => {
  try {
    const openid = req.headers.openid || req.query.openid;
    
    // 获取最近搜索的关键词
    const [keywords] = await pool.query(`
      SELECT keyword, MAX(created_at) as created_at
      FROM search_history
      WHERE openid = ?
      GROUP BY keyword
      ORDER BY created_at DESC
      LIMIT 10
    `, [openid]);

    // 为每个关键词查找匹配的文件
    const history = await Promise.all(keywords.map(async (item) => {
      const [files] = await pool.query(`
        SELECT id as file_id, file_no, name
        FROM file_info
        WHERE file_no = ? OR name LIKE ?
        LIMIT 1
      `, [item.keyword, `%${item.keyword}%`]);
      
      return {
        keyword: item.keyword,
        created_at: item.created_at,
        file_id: files[0]?.file_id || null,
        file_no: files[0]?.file_no || null,
        name: files[0]?.name || null
      };
    }));

    res.json({ code: 0, data: history });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清除搜索历史
router.delete('/search-history', async (req, res) => {
  try {
    const openid = req.headers.openid || req.query.openid;
    await pool.query('DELETE FROM search_history WHERE openid = ?', [openid]);
    res.json({ code: 0, message: '清除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取文件列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, pageSize = 20, cabinet_id, status, department, category } = req.query;
    const offset = (page - 1) * pageSize;

    let sql = `
      SELECT f.*, c.cabinet_no, c.name as cabinet_name
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      WHERE 1=1
    `;
    let countSql = 'SELECT COUNT(*) as total FROM file_info WHERE 1=1';
    const params = [];

    if (cabinet_id) {
      sql += ' AND f.cabinet_id = ?';
      countSql += ' AND cabinet_id = ?';
      params.push(cabinet_id);
    }

    if (status) {
      sql += ' AND f.status = ?';
      countSql += ' AND status = ?';
      params.push(status);
    }

    if (department) {
      sql += ' AND f.department = ?';
      countSql += ' AND department = ?';
      params.push(department);
    }

    if (category) {
      sql += ' AND f.category = ?';
      countSql += ' AND category = ?';
      params.push(category);
    }

    sql += ' ORDER BY f.created_at DESC LIMIT ? OFFSET ?';

    const [files] = await pool.query(sql, [...params, parseInt(pageSize), offset]);
    const [countResult] = await pool.query(countSql, params);

    res.json({
      code: 0,
      data: {
        list: files,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取文件详情
router.get('/:id', async (req, res) => {
  try {
    const [files] = await pool.query(
      `SELECT f.*, c.cabinet_no, c.name as cabinet_name, c.location as cabinet_location, c.room, c.floor, c.building
       FROM file_info f
       LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
       WHERE f.id = ?`,
      [req.params.id]
    );

    if (files.length === 0) {
      return res.status(404).json({ code: 404, message: '文件不存在' });
    }

    res.json({ code: 0, data: files[0] });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 通过编号获取文件
router.get('/no/:fileNo', async (req, res) => {
  try {
    const [files] = await pool.query(
      `SELECT f.*, c.cabinet_no, c.name as cabinet_name, c.location as cabinet_location, c.room, c.floor, c.building
       FROM file_info f
       LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
       WHERE f.file_no = ?`,
      [req.params.fileNo]
    );

    if (files.length === 0) {
      return res.status(404).json({ code: 404, message: '文件不存在' });
    }

    res.json({ code: 0, data: files[0] });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建文件
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { file_no, name, department, category, cabinet_id, layer, position, box_no, status, description, tags, expire_date } = req.body;

    // 参数校验
    const missing = validateRequired(['file_no', 'name'], req.body);
    if (missing.length > 0) {
      return res.status(400).json({ code: 400, message: `缺少必填字段: ${missing.join(', ')}` });
    }

    // 校验状态值
    const validStatus = ['normal', 'borrowed', 'archived', 'destroyed'];
    if (status && !validStatus.includes(status)) {
      return res.status(400).json({ code: 400, message: '无效的状态值' });
    }

    const [result] = await pool.query(
      `INSERT INTO file_info (file_no, name, department, category, cabinet_id, layer, position, box_no, status, description, tags, expire_date, archive_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
      [file_no.trim(), name.trim(), department || null, category || null, cabinet_id || null, layer || null, position || null, box_no || null, status || 'normal', description || null, tags || null, expire_date || null, req.user.id]
    );

    // 记录操作日志
    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'create', 'file', result.insertId, 'file', `创建文件: ${name}`]
    );

    res.json({ code: 0, data: { id: result.insertId }, message: '创建成功' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '文件编号已存在' });
    }
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新文件
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, department, category, cabinet_id, layer, position, box_no, status, description, tags, expire_date, borrower, borrow_date, return_date } = req.body;

    await pool.query(
      `UPDATE file_info SET name = ?, department = ?, category = ?, cabinet_id = ?, layer = ?, position = ?, box_no = ?, status = ?, description = ?, tags = ?, expire_date = ?, borrower = ?, borrow_date = ?, return_date = ?
       WHERE id = ?`,
      [name, department, category, cabinet_id, layer, position, box_no, status, description, tags, expire_date, borrower, borrow_date, return_date, req.params.id]
    );

    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'update', 'file', req.params.id, 'file', `更新文件: ${name}`]
    );

    res.json({ code: 0, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除文件
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const [files] = await pool.query('SELECT name FROM file_info WHERE id = ?', [req.params.id]);
    
    await pool.query('DELETE FROM file_info WHERE id = ?', [req.params.id]);

    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'delete', 'file', req.params.id, 'file', `删除文件: ${files[0]?.name}`]
    );

    res.json({ code: 0, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 生成文件二维码
router.post('/:id/qrcode', authMiddleware, async (req, res) => {
  try {
    const [files] = await pool.query('SELECT file_no FROM file_info WHERE id = ?', [req.params.id]);
    
    if (files.length === 0) {
      return res.status(404).json({ code: 404, message: '文件不存在' });
    }

    const qrData = JSON.stringify({ type: 'file', file_no: files[0].file_no });
    const qrcode = await QRCode.toDataURL(qrData);

    res.json({ code: 0, data: { qrcode } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取部门列表
router.get('/meta/departments', async (req, res) => {
  try {
    const [departments] = await pool.query('SELECT DISTINCT department FROM file_info WHERE department IS NOT NULL ORDER BY department');
    res.json({ code: 0, data: departments.map(d => d.department) });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取分类列表
router.get('/meta/categories', async (req, res) => {
  try {
    const [categories] = await pool.query('SELECT DISTINCT category FROM file_info WHERE category IS NOT NULL ORDER BY category');
    res.json({ code: 0, data: categories.map(c => c.category) });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
