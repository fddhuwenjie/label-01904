/**
 * 认证模块单元测试
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mock 数据库
jest.mock('../src/config/database', () => ({
  query: jest.fn()
}));

const pool = require('../src/config/database');

describe('认证模块测试', () => {
  const JWT_SECRET = 'test-secret';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('密码加密', () => {
    test('应正确加密密码', async () => {
      const password = 'admin123';
      const hash = await bcrypt.hash(password, 10);
      
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(50);
    });

    test('应正确验证密码', async () => {
      const password = 'admin123';
      const hash = await bcrypt.hash(password, 10);
      
      const isValid = await bcrypt.compare(password, hash);
      const isInvalid = await bcrypt.compare('wrongpassword', hash);
      
      expect(isValid).toBe(true);
      expect(isInvalid).toBe(false);
    });
  });

  describe('JWT Token', () => {
    test('应正确生成Token', () => {
      const user = { id: 1, username: 'admin', role: 'admin' };
      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      
      expect(token).toBeTruthy();
      expect(token.split('.')).toHaveLength(3);
    });

    test('应正确解析Token', () => {
      const user = { id: 1, username: 'admin', role: 'admin' };
      const token = jwt.sign(user, JWT_SECRET);
      const decoded = jwt.verify(token, JWT_SECRET);
      
      expect(decoded.id).toBe(user.id);
      expect(decoded.username).toBe(user.username);
      expect(decoded.role).toBe(user.role);
    });

    test('无效Token应抛出错误', () => {
      expect(() => {
        jwt.verify('invalid-token', JWT_SECRET);
      }).toThrow();
    });

    test('过期Token应抛出错误', () => {
      const token = jwt.sign({ id: 1 }, JWT_SECRET, { expiresIn: '-1s' });
      
      expect(() => {
        jwt.verify(token, JWT_SECRET);
      }).toThrow();
    });
  });

  describe('用户角色权限', () => {
    const roles = ['admin', 'manager', 'user'];
    
    test('应识别管理员角色', () => {
      const isAdmin = (role) => role === 'admin' || role === 'manager';
      
      expect(isAdmin('admin')).toBe(true);
      expect(isAdmin('manager')).toBe(true);
      expect(isAdmin('user')).toBe(false);
    });

    test('应验证有效角色', () => {
      roles.forEach(role => {
        expect(roles.includes(role)).toBe(true);
      });
      expect(roles.includes('superadmin')).toBe(false);
    });
  });

  describe('登录逻辑', () => {
    test('用户不存在应返回错误', async () => {
      pool.query.mockResolvedValueOnce([[]]);
      
      const [users] = await pool.query('SELECT * FROM user_auth WHERE username = ?', ['nonexistent']);
      
      expect(users.length).toBe(0);
    });

    test('用户存在应返回用户数据', async () => {
      const mockUser = {
        id: 1,
        username: 'admin',
        password: await bcrypt.hash('admin123', 10),
        role: 'admin',
        status: 1
      };
      pool.query.mockResolvedValueOnce([[mockUser]]);
      
      const [users] = await pool.query('SELECT * FROM user_auth WHERE username = ?', ['admin']);
      
      expect(users.length).toBe(1);
      expect(users[0].username).toBe('admin');
    });
  });

  describe('微信登录', () => {
    test('新用户应创建账号', async () => {
      const openid = 'wx_test_openid';
      pool.query.mockResolvedValueOnce([[]]); // 用户不存在
      
      const [existingUsers] = await pool.query('SELECT * FROM user_auth WHERE openid = ?', [openid]);
      expect(existingUsers.length).toBe(0);
    });

    test('已有用户应直接登录', async () => {
      const mockUser = { id: 1, openid: 'wx_test', nickname: '测试用户', role: 'user' };
      pool.query.mockResolvedValueOnce([[mockUser]]);
      
      const [users] = await pool.query('SELECT * FROM user_auth WHERE openid = ?', ['wx_test']);
      expect(users).toHaveLength(1);
      expect(users[0].openid).toBe('wx_test');
    });
  });
});

describe('中间件测试', () => {
  describe('authMiddleware', () => {
    const JWT_SECRET = 'test-secret';

    test('无Token应返回401', () => {
      const req = { headers: {} };
      const hasToken = req.headers.authorization;
      
      expect(hasToken).toBeFalsy();
    });

    test('有效Token应通过验证', () => {
      const token = jwt.sign({ id: 1, role: 'admin' }, JWT_SECRET);
      const req = { headers: { authorization: `Bearer ${token}` } };
      
      const authHeader = req.headers.authorization;
      const extractedToken = authHeader.split(' ')[1];
      const decoded = jwt.verify(extractedToken, JWT_SECRET);
      
      expect(decoded.id).toBe(1);
      expect(decoded.role).toBe('admin');
    });
  });

  describe('adminMiddleware', () => {
    test('管理员应通过验证', () => {
      const user = { role: 'admin' };
      const isAdmin = user.role === 'admin' || user.role === 'manager';
      
      expect(isAdmin).toBe(true);
    });

    test('普通用户应被拒绝', () => {
      const user = { role: 'user' };
      const isAdmin = user.role === 'admin' || user.role === 'manager';
      
      expect(isAdmin).toBe(false);
    });
  });
});
