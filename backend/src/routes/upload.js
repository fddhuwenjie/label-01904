const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.xlsx', '.xls', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 Excel 文件格式'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// 批量导入文件
router.post('/import-files', authMiddleware, adminMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ code: 400, message: '请上传文件' });
    }

    const workbook = XLSX.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    let successCount = 0;
    let failCount = 0;
    const errors = [];

    for (const row of data) {
      try {
        // 查找柜子ID
        let cabinetId = null;
        if (row['柜子编号'] || row.cabinet_no) {
          const [cabinets] = await pool.query(
            'SELECT id FROM cabinet_info WHERE cabinet_no = ?',
            [row['柜子编号'] || row.cabinet_no]
          );
          if (cabinets.length > 0) {
            cabinetId = cabinets[0].id;
          }
        }

        await pool.query(
          `INSERT INTO file_info (file_no, name, department, category, cabinet_id, layer, position, box_no, status, description, tags, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            row['文件编号'] || row.file_no,
            row['文件名称'] || row.name,
            row['部门'] || row.department,
            row['分类'] || row.category,
            cabinetId,
            row['层数'] || row.layer,
            row['位置'] || row.position,
            row['盒号'] || row.box_no,
            row['状态'] || row.status || 'normal',
            row['描述'] || row.description,
            row['标签'] || row.tags,
            req.user.id
          ]
        );
        successCount++;
      } catch (error) {
        failCount++;
        errors.push({ row: row['文件编号'] || row.file_no, error: error.message });
      }
    }

    // 记录操作日志
    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, content) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'import', 'file', `批量导入文件: 成功${successCount}条, 失败${failCount}条`]
    );

    res.json({
      code: 0,
      data: { successCount, failCount, errors },
      message: `导入完成: 成功${successCount}条, 失败${failCount}条`
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 导出文件数据
router.get('/export-files', authMiddleware, async (req, res) => {
  try {
    const { cabinet_id, department, status } = req.query;

    let sql = `
      SELECT f.file_no as '文件编号', f.name as '文件名称', f.department as '部门', f.category as '分类',
             c.cabinet_no as '柜子编号', f.layer as '层数', f.position as '位置', f.box_no as '盒号',
             f.status as '状态', f.borrower as '借阅人', f.borrow_date as '借阅日期',
             f.description as '描述', f.tags as '标签', f.created_at as '创建时间'
      FROM file_info f
      LEFT JOIN cabinet_info c ON f.cabinet_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (cabinet_id) {
      sql += ' AND f.cabinet_id = ?';
      params.push(cabinet_id);
    }

    if (department) {
      sql += ' AND f.department = ?';
      params.push(department);
    }

    if (status) {
      sql += ' AND f.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY f.created_at DESC';

    const [files] = await pool.query(sql, params);

    const worksheet = XLSX.utils.json_to_sheet(files);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '文件列表');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=files.xlsx');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 下载导入模板
router.get('/template', (req, res) => {
  const template = [
    {
      '文件编号': 'DOC-2024-XXX',
      '文件名称': '示例文件',
      '部门': '行政部',
      '分类': '计划文件',
      '柜子编号': 'A-001',
      '层数': 1,
      '位置': 1,
      '盒号': 'BOX-001',
      '状态': 'normal',
      '描述': '文件描述',
      '标签': '标签1,标签2'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(template);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '导入模板');

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=import_template.xlsx');
  res.send(buffer);
});

// 数据备份
router.get('/backup', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const [files] = await pool.query('SELECT * FROM file_info');
    const [cabinets] = await pool.query('SELECT * FROM cabinet_info');
    const [users] = await pool.query('SELECT id, username, nickname, role, status, created_at FROM user_auth');

    const backup = {
      exportTime: new Date().toISOString(),
      files,
      cabinets,
      users
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=backup_${Date.now()}.json`);
    res.send(JSON.stringify(backup, null, 2));
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
