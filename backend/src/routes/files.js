const express = require('express');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const XLSX = require('xlsx');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    if (allowedTypes.includes(file.mimetype) || 
        file.originalname.match(/\.(xlsx|xls)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 Excel 文件 (.xlsx, .xls)'));
    }
  }
});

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

// 下载导入模板
router.get('/template', (req, res) => {
  
  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 模板数据
  const headers = ['file_no', 'name', 'department', 'category', 'cabinet_no', 'layer', 'position', 'box_no', 'status', 'description', 'tags'];
  const headersCN = ['文件编号*', '文件名称*', '部门', '分类', '柜子编号', '层数', '位置', '盒号', '状态', '描述', '标签'];
  const example = ['FILE001', '示例文件', '财务部', '合同', 'A-01', '1', '1', 'BOX001', 'normal', '这是一个示例文件', '重要,合同'];
  const notes = ['必填', '必填', '选填', '选填', '选填', '数字', '数字', '选填', 'normal/borrowed/archived', '选填', '多个用逗号分隔'];
  
  const data = [headersCN, example, notes];
  
  // 创建工作表
  const ws = XLSX.utils.aoa_to_sheet(data);
  
  // 设置列宽
  ws['!cols'] = headers.map(() => ({ wch: 15 }));
  
  // 添加工作表到工作簿
  XLSX.utils.book_append_sheet(wb, ws, '导入模板');
  
  // 添加字段说明工作表
  const helpData = [
    ['字段名', '中文名', '是否必填', '说明'],
    ['file_no', '文件编号', '是', '唯一标识，不可重复'],
    ['name', '文件名称', '是', '文件的名称'],
    ['department', '部门', '否', '所属部门'],
    ['category', '分类', '否', '文件分类'],
    ['cabinet_no', '柜子编号', '否', '如 A-01'],
    ['layer', '层数', '否', '柜子的第几层，数字'],
    ['position', '位置', '否', '该层的第几个位置，数字'],
    ['box_no', '盒号', '否', '档案盒编号'],
    ['status', '状态', '否', 'normal(正常)/borrowed(借阅中)/archived(已归档)'],
    ['description', '描述', '否', '文件描述信息'],
    ['tags', '标签', '否', '多个标签用逗号分隔']
  ];
  const wsHelp = XLSX.utils.aoa_to_sheet(helpData);
  wsHelp['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, wsHelp, '字段说明');
  
  // 生成buffer
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=import_template.xlsx');
  res.send(buffer);
});

// 数据导出
router.get('/export', authMiddleware, async (req, res) => {
  try {
    const { files: exportFiles, cabinets: exportCabinets, logs: exportLogs, format = 'json' } = req.query;
    
    const result = {};
    
    if (exportFiles === '1') {
      const [fileList] = await pool.query(`
        SELECT f.*, c.cabinet_no 
        FROM file_info f 
        LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
        ORDER BY f.created_at DESC
      `);
      result.files = fileList;
    }
    
    if (exportCabinets === '1') {
      const [cabinetList] = await pool.query('SELECT * FROM cabinet_info ORDER BY cabinet_no');
      result.cabinets = cabinetList;
    }
    
    if (exportLogs === '1') {
      const [logList] = await pool.query('SELECT * FROM operation_log ORDER BY created_at DESC LIMIT 1000');
      result.logs = logList;
    }

    result.exportTime = new Date().toISOString();
    result.exportBy = req.user.username;

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=backup_' + Date.now() + '.json');
      res.json(result);
    } else if (format === 'excel' || format === 'xlsx') {
      // Excel 格式导出
      const wb = XLSX.utils.book_new();
      
      if (result.files && result.files.length > 0) {
        const ws = XLSX.utils.json_to_sheet(result.files);
        XLSX.utils.book_append_sheet(wb, ws, '文件列表');
      }
      
      if (result.cabinets && result.cabinets.length > 0) {
        const ws = XLSX.utils.json_to_sheet(result.cabinets);
        XLSX.utils.book_append_sheet(wb, ws, '柜子列表');
      }
      
      if (result.logs && result.logs.length > 0) {
        const ws = XLSX.utils.json_to_sheet(result.logs);
        XLSX.utils.book_append_sheet(wb, ws, '操作日志');
      }
      
      if (wb.SheetNames.length === 0) {
        return res.status(400).json({ code: 400, message: '没有可导出的数据' });
      }
      
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=backup_' + Date.now() + '.xlsx');
      res.send(buffer);
    } else {
      // CSV 格式导出文件数据
      if (result.files && result.files.length > 0) {
        const headers = Object.keys(result.files[0]);
        const csvRows = [headers.join(',')];
        result.files.forEach(file => {
          const values = headers.map(h => {
            const val = file[h];
            if (val === null || val === undefined) return '';
            const str = String(val).replace(/"/g, '""');
            return str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str}"` : str;
          });
          csvRows.push(values.join(','));
        });
        
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename=backup_' + Date.now() + '.csv');
        res.send('\uFEFF' + csvRows.join('\n'));
      } else {
        res.status(400).json({ code: 400, message: '没有可导出的数据' });
      }
    }
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 批量导入（支持 Excel 文件上传和 JSON 数据）
router.post('/import', authMiddleware, adminMiddleware, upload.single('file'), async (req, res) => {
  try {
    let data = [];
    
    // 如果上传了文件，解析 Excel
    if (req.file) {
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
      
      // 中文表头映射到英文字段
      const headerMap = {
        '文件编号': 'file_no', '文件编号*': 'file_no',
        '文件名称': 'name', '文件名称*': 'name',
        '部门': 'department',
        '分类': 'category',
        '柜子编号': 'cabinet_no',
        '层数': 'layer',
        '位置': 'position',
        '盒号': 'box_no',
        '状态': 'status',
        '描述': 'description',
        '标签': 'tags'
      };
      
      data = jsonData.map(row => {
        const mapped = {};
        for (const [key, value] of Object.entries(row)) {
          const fieldName = headerMap[key] || key;
          mapped[fieldName] = value;
        }
        return mapped;
      }).filter(row => row.file_no || row.name);
    } else if (req.body.data) {
      // 兼容 JSON 方式导入
      data = Array.isArray(req.body.data) ? req.body.data : JSON.parse(req.body.data);
    }
    
    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ code: 400, message: '无效的导入数据，请上传包含数据的 Excel 文件' });
    }

    let success = 0;
    let failed = 0;
    const errors = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      try {
        if (!row.file_no || !row.name) {
          errors.push({ row: i + 2, message: '缺少必填字段file_no或name' });
          failed++;
          continue;
        }

        let cabinetId = null;
        if (row.cabinet_no) {
          const [cabinets] = await pool.query('SELECT id FROM cabinet_info WHERE cabinet_no = ?', [row.cabinet_no]);
          if (cabinets.length > 0) {
            cabinetId = cabinets[0].id;
          }
        }

        await pool.query(
          `INSERT INTO file_info (file_no, name, department, category, cabinet_id, layer, position, box_no, status, description, tags, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE name = VALUES(name), department = VALUES(department), category = VALUES(category)`,
          [String(row.file_no).trim(), String(row.name).trim(), row.department || null, row.category || null, cabinetId, row.layer || null, row.position || null, row.box_no || null, row.status || 'normal', row.description || null, row.tags || null, req.user.id]
        );
        success++;
      } catch (err) {
        errors.push({ row: i + 2, message: err.message });
        failed++;
      }
    }

    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, content) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'import', 'file', `批量导入文件: 成功${success}条, 失败${failed}条`]
    );

    res.json({ code: 0, data: { success, failed, errors } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取离线搜索索引（轻量级数据用于本地搜索）
router.get('/index', async (req, res) => {
  try {
    const [files] = await pool.query(`
      SELECT f.id, f.file_no, f.name, f.department, f.category, f.status,
             c.cabinet_no, c.name as cabinet_name, c.room, c.floor, c.building
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      ORDER BY f.updated_at DESC
      LIMIT 5000
    `);
    
    res.json({ code: 0, data: files });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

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

// 创建文件（仅管理员可操作）
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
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

    // 自动生成二维码并保存
    const qrData = JSON.stringify({ type: 'file', file_no: file_no.trim() });
    const qrcode = await QRCode.toDataURL(qrData);
    await pool.query('UPDATE file_info SET qrcode = ? WHERE id = ?', [qrcode, result.insertId]);

    // 记录操作日志
    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'create', 'file', result.insertId, 'file', `创建文件: ${name}`]
    );

    res.json({ code: 0, data: { id: result.insertId, qrcode }, message: '创建成功' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '文件编号已存在' });
    }
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新文件（仅管理员可操作）
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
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
