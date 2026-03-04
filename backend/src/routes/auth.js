const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware, generateToken } = require('../middleware/auth');

const router = express.Router();

// 登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const [users] = await pool.query(
      'SELECT * FROM user_auth WHERE username = ? AND status = 1',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }

    const user = users[0];
    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }

    await pool.query('UPDATE user_auth SET last_login = NOW() WHERE id = ?', [user.id]);

    const token = generateToken(user);
    
    res.json({
      code: 0,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          nickname: user.nickname,
          role: user.role,
          avatar: user.avatar
        }
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 微信小程序登录
router.post('/wxlogin', async (req, res) => {
  try {
    const { code, userInfo } = req.body;
    
    let openid;
    
    // 通过环境变量区分真实登录和模拟登录
    if (process.env.WX_LOGIN_MODE === 'real') {
      // 真实微信登录：调用微信API获取openid
      const appid = process.env.WX_APPID;
      const secret = process.env.WX_SECRET;
      
      if (!appid || !secret) {
        return res.status(500).json({ code: 500, message: '微信配置缺失，请设置 WX_APPID 和 WX_SECRET' });
      }
      
      const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}&js_code=${code}&grant_type=authorization_code`;
      
      const fetch = (await import('node-fetch')).default;
      const wxRes = await fetch(wxUrl);
      const wxData = await wxRes.json();
      
      if (wxData.errcode) {
        return res.status(400).json({ code: 400, message: wxData.errmsg || '微信登录失败' });
      }
      
      openid = wxData.openid;
    } else {
      // 模拟登录：使用code作为openid，方便开发测试
      openid = code || `wx_${Date.now()}`;
    }
    
    let [users] = await pool.query(
      'SELECT * FROM user_auth WHERE openid = ?',
      [openid]
    );

    let user;
    if (users.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO user_auth (username, password, nickname, avatar, openid, role) VALUES (?, ?, ?, ?, ?, ?)',
        [`wx_${Date.now()}`, '', userInfo?.nickName || '微信用户', userInfo?.avatarUrl || '', openid, 'user']
      );
      user = { id: result.insertId, username: `wx_${Date.now()}`, nickname: userInfo?.nickName || '微信用户', role: 'user' };
    } else {
      user = users[0];
      await pool.query('UPDATE user_auth SET last_login = NOW() WHERE id = ?', [user.id]);
    }

    const token = generateToken(user);
    
    res.json({
      code: 0,
      data: {
        token,
        openid,
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          role: user.role
        }
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取当前用户信息
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, nickname, avatar, phone, email, role, created_at FROM user_auth WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    res.json({ code: 0, data: users[0] });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取用户列表（仅管理员可访问）
router.get('/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword } = req.query;
    const offset = (page - 1) * pageSize;

    let sql = 'SELECT id, username, nickname, avatar, phone, email, role, status, last_login, created_at FROM user_auth WHERE 1=1';
    let countSql = 'SELECT COUNT(*) as total FROM user_auth WHERE 1=1';
    const params = [];

    if (keyword) {
      sql += ' AND (username LIKE ? OR nickname LIKE ?)';
      countSql += ' AND (username LIKE ? OR nickname LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    
    const [users] = await pool.query(sql, [...params, parseInt(pageSize), offset]);
    const [countResult] = await pool.query(countSql, params);

    res.json({
      code: 0,
      data: {
        list: users,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
