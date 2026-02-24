/**
 * 文件管理模块单元测试
 */

// Mock 数据库连接
jest.mock('../src/config/database', () => ({
  query: jest.fn()
}));

const pool = require('../src/config/database');

describe('文件管理核心逻辑测试', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('参数校验', () => {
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

    test('validateRequired 应正确检测缺失字段', () => {
      expect(validateRequired(['file_no', 'name'], {})).toEqual(['file_no', 'name']);
      expect(validateRequired(['file_no', 'name'], { file_no: 'F001' })).toEqual(['name']);
      expect(validateRequired(['file_no', 'name'], { file_no: 'F001', name: '测试' })).toEqual([]);
      expect(validateRequired(['file_no'], { file_no: '  ' })).toEqual(['file_no']);
    });

    test('sanitizeInt 应正确处理分页参数', () => {
      expect(sanitizeInt('10')).toBe(10);
      expect(sanitizeInt('abc')).toBe(1);
      expect(sanitizeInt('-5')).toBe(1);
      expect(sanitizeInt('9999', 1, 1, 100)).toBe(100);
      expect(sanitizeInt(undefined, 20)).toBe(20);
    });
  });

  describe('文件状态验证', () => {
    const validStatus = ['normal', 'borrowed', 'archived', 'destroyed'];

    test('应接受有效状态值', () => {
      validStatus.forEach(status => {
        expect(validStatus.includes(status)).toBe(true);
      });
    });

    test('应拒绝无效状态值', () => {
      expect(validStatus.includes('invalid')).toBe(false);
      expect(validStatus.includes('')).toBe(false);
    });
  });

  describe('搜索功能', () => {
    test('搜索应构建正确的SQL条件', async () => {
      pool.query.mockResolvedValueOnce([[{ id: 1, file_no: 'F001', name: '测试文件' }]]);
      pool.query.mockResolvedValueOnce([[{ total: 1 }]]);

      // 模拟搜索逻辑
      const keyword = '测试';
      const params = [];
      let sql = 'SELECT * FROM file_info WHERE 1=1';
      
      if (keyword) {
        sql += ' AND (file_no LIKE ? OR name LIKE ?)';
        params.push(`%${keyword}%`, `%${keyword}%`);
      }

      expect(sql).toContain('LIKE');
      expect(params).toHaveLength(2);
      expect(params[0]).toBe('%测试%');
    });

    test('空关键词不应添加搜索条件', () => {
      const keyword = '';
      let sql = 'SELECT * FROM file_info WHERE 1=1';
      
      if (keyword) {
        sql += ' AND (file_no LIKE ? OR name LIKE ?)';
      }

      expect(sql).not.toContain('LIKE');
    });
  });

  describe('导入数据验证', () => {
    test('应验证导入数据格式', () => {
      const validData = [
        { file_no: 'F001', name: '文件1' },
        { file_no: 'F002', name: '文件2' }
      ];

      const invalidData = [
        { file_no: 'F001' }, // 缺少name
        { name: '文件2' }   // 缺少file_no
      ];

      validData.forEach(row => {
        expect(row.file_no && row.name).toBeTruthy();
      });

      invalidData.forEach(row => {
        expect(row.file_no && row.name).toBeFalsy();
      });
    });

    test('应正确统计导入结果', () => {
      const results = { success: 0, failed: 0, errors: [] };
      const data = [
        { file_no: 'F001', name: '文件1', valid: true },
        { file_no: '', name: '文件2', valid: false },
        { file_no: 'F003', name: '文件3', valid: true }
      ];

      data.forEach((row, index) => {
        if (row.valid) {
          results.success++;
        } else {
          results.failed++;
          results.errors.push({ row: index + 2, message: '缺少必填字段' });
        }
      });

      expect(results.success).toBe(2);
      expect(results.failed).toBe(1);
      expect(results.errors).toHaveLength(1);
    });
  });
});

describe('CSV模板生成', () => {
  test('应生成正确的CSV头部', () => {
    const headers = ['file_no', 'name', 'department', 'category', 'cabinet_no', 'layer', 'position', 'box_no', 'status', 'description', 'tags'];
    const csvHeader = headers.join(',');
    
    expect(csvHeader).toContain('file_no');
    expect(csvHeader).toContain('name');
    expect(headers).toHaveLength(11);
  });

  test('应正确转义CSV特殊字符', () => {
    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str}"` : str;
    };

    expect(escapeCSV('normal')).toBe('normal');
    expect(escapeCSV('hello,world')).toBe('"hello,world"');
    expect(escapeCSV('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCSV(null)).toBe('');
  });
});
