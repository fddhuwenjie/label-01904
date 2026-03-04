const express = require('express');
const QRCode = require('qrcode');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// 获取柜子列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, pageSize = 50, room, floor, building } = req.query;
    const offset = (page - 1) * pageSize;

    let sql = 'SELECT * FROM cabinet_info WHERE 1=1';
    let countSql = 'SELECT COUNT(*) as total FROM cabinet_info WHERE 1=1';
    const params = [];

    if (room) {
      sql += ' AND room = ?';
      countSql += ' AND room = ?';
      params.push(room);
    }

    if (floor) {
      sql += ' AND floor = ?';
      countSql += ' AND floor = ?';
      params.push(floor);
    }

    if (building) {
      sql += ' AND building = ?';
      countSql += ' AND building = ?';
      params.push(building);
    }

    sql += ' ORDER BY row_index, col_index LIMIT ? OFFSET ?';

    const [cabinets] = await pool.query(sql, [...params, parseInt(pageSize), offset]);
    const [countResult] = await pool.query(countSql, params);

    // 获取每个柜子的文件数量
    for (let cabinet of cabinets) {
      const [fileCount] = await pool.query(
        'SELECT COUNT(*) as count, SUM(CASE WHEN status = "borrowed" THEN 1 ELSE 0 END) as borrowed FROM file_info WHERE cabinet_id = ?',
        [cabinet.id]
      );
      cabinet.file_count = fileCount[0].count;
      cabinet.borrowed_count = fileCount[0].borrowed || 0;
    }

    res.json({
      code: 0,
      data: {
        list: cabinets,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取柜位图布局
router.get('/layout', async (req, res) => {
  try {
    const { room } = req.query;
    
    let sql = 'SELECT * FROM cabinet_info WHERE status = 1';
    const params = [];

    if (room) {
      sql += ' AND room = ?';
      params.push(room);
    }

    sql += ' ORDER BY row_index, col_index';

    const [cabinets] = await pool.query(sql, params);

    // 获取每个柜子的文件统计
    for (let cabinet of cabinets) {
      const [stats] = await pool.query(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'normal' THEN 1 ELSE 0 END) as normal,
          SUM(CASE WHEN status = 'borrowed' THEN 1 ELSE 0 END) as borrowed,
          SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as archived
         FROM file_info WHERE cabinet_id = ?`,
        [cabinet.id]
      );
      cabinet.stats = stats[0];
    }

    // 按行分组
    const layout = {};
    cabinets.forEach(cabinet => {
      if (!layout[cabinet.row_index]) {
        layout[cabinet.row_index] = [];
      }
      layout[cabinet.row_index].push(cabinet);
    });

    res.json({ code: 0, data: { cabinets, layout } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取柜子详情
router.get('/:id', async (req, res) => {
  try {
    const [cabinets] = await pool.query('SELECT * FROM cabinet_info WHERE id = ?', [req.params.id]);

    if (cabinets.length === 0) {
      return res.status(404).json({ code: 404, message: '柜子不存在' });
    }

    const cabinet = cabinets[0];

    // 获取柜内文件列表
    const [files] = await pool.query(
      'SELECT * FROM file_info WHERE cabinet_id = ? ORDER BY layer, position',
      [req.params.id]
    );

    cabinet.files = files;

    res.json({ code: 0, data: cabinet });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 通过编号获取柜子
router.get('/no/:cabinetNo', async (req, res) => {
  try {
    const [cabinets] = await pool.query('SELECT * FROM cabinet_info WHERE cabinet_no = ?', [req.params.cabinetNo]);

    if (cabinets.length === 0) {
      return res.status(404).json({ code: 404, message: '柜子不存在' });
    }

    const cabinet = cabinets[0];

    const [files] = await pool.query(
      'SELECT * FROM file_info WHERE cabinet_id = ? ORDER BY layer, position',
      [cabinet.id]
    );

    cabinet.files = files;

    res.json({ code: 0, data: cabinet });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建柜子
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const body = req.body || {};
    const cabinet_no = String(body.cabinet_no ?? '').trim();
    const name = String(body.name ?? '').trim();

    if (!cabinet_no || !name) {
      return res.status(400).json({ code: 400, message: '缺少必填字段: 请输入柜子编号和名称' });
    }

    const { location, room, floor, building, layers, columns, row_index, col_index, color, description } = body;

    const [result] = await pool.query(
      `INSERT INTO cabinet_info (cabinet_no, name, location, room, floor, building, layers, \`columns\`, row_index, col_index, color, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cabinet_no, name, location || null, room || null, floor || null, building || null, layers || 5, columns || 3, row_index ?? 0, col_index ?? 0, color || '#409EFF', description || null]
    );

    // 自动生成二维码并保存
    const qrData = JSON.stringify({ type: 'cabinet', cabinet_no });
    const qrcode = await QRCode.toDataURL(qrData);
    await pool.query('UPDATE cabinet_info SET qrcode = ? WHERE id = ?', [qrcode, result.insertId]);

    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'create', 'cabinet', result.insertId, 'cabinet', `创建柜子: ${name}`]
    );

    res.json({ code: 0, data: { id: result.insertId, qrcode }, message: '创建成功' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '柜子编号已存在' });
    }
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新柜子
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, location, room, floor, building, layers, columns, row_index, col_index, color, description, status } = req.body;

    await pool.query(
      `UPDATE cabinet_info SET name = ?, location = ?, room = ?, floor = ?, building = ?, layers = ?, \`columns\` = ?, row_index = ?, col_index = ?, color = ?, description = ?, status = ?
       WHERE id = ?`,
      [name, location, room, floor, building, layers, columns, row_index, col_index, color, description, status, req.params.id]
    );

    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'update', 'cabinet', req.params.id, 'cabinet', `更新柜子: ${name}`]
    );

    res.json({ code: 0, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除柜子
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    // 检查是否有文件
    const [files] = await pool.query('SELECT COUNT(*) as count FROM file_info WHERE cabinet_id = ?', [req.params.id]);
    
    if (files[0].count > 0) {
      return res.status(400).json({ code: 400, message: '柜子内还有文件，无法删除' });
    }

    const [cabinets] = await pool.query('SELECT name FROM cabinet_info WHERE id = ?', [req.params.id]);
    
    await pool.query('DELETE FROM cabinet_info WHERE id = ?', [req.params.id]);

    await pool.query(
      'INSERT INTO operation_log (user_id, username, action, module, target_id, target_type, content) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, req.user.username, 'delete', 'cabinet', req.params.id, 'cabinet', `删除柜子: ${cabinets[0]?.name}`]
    );

    res.json({ code: 0, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 生成柜子二维码
router.post('/:id/qrcode', authMiddleware, async (req, res) => {
  try {
    const [cabinets] = await pool.query('SELECT cabinet_no FROM cabinet_info WHERE id = ?', [req.params.id]);
    
    if (cabinets.length === 0) {
      return res.status(404).json({ code: 404, message: '柜子不存在' });
    }

    const qrData = JSON.stringify({ type: 'cabinet', cabinet_no: cabinets[0].cabinet_no });
    const qrcode = await QRCode.toDataURL(qrData);

    res.json({ code: 0, data: { qrcode } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取房间列表
router.get('/meta/rooms', async (req, res) => {
  try {
    const [rooms] = await pool.query('SELECT DISTINCT room, floor, building FROM cabinet_info WHERE room IS NOT NULL ORDER BY building, floor, room');
    res.json({ code: 0, data: rooms });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
