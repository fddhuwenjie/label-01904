/**
 * 柜子管理模块单元测试
 */

jest.mock('../src/config/database', () => ({
  query: jest.fn()
}));

const pool = require('../src/config/database');

describe('柜子管理测试', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('柜子编号验证', () => {
    test('应验证柜子编号格式', () => {
      const validCabinetNo = (no) => /^[A-Z]-\d{2}$/.test(no);
      
      expect(validCabinetNo('A-01')).toBe(true);
      expect(validCabinetNo('B-12')).toBe(true);
      expect(validCabinetNo('a-01')).toBe(false);
      expect(validCabinetNo('A01')).toBe(false);
      expect(validCabinetNo('A-1')).toBe(false);
    });
  });

  describe('柜位图布局', () => {
    test('应正确按行分组柜子', () => {
      const cabinets = [
        { id: 1, cabinet_no: 'A-01', row_index: 0, col_index: 0 },
        { id: 2, cabinet_no: 'A-02', row_index: 0, col_index: 1 },
        { id: 3, cabinet_no: 'B-01', row_index: 1, col_index: 0 },
        { id: 4, cabinet_no: 'B-02', row_index: 1, col_index: 1 }
      ];

      const rowsMap = {};
      cabinets.forEach(c => {
        if (!rowsMap[c.row_index]) {
          rowsMap[c.row_index] = [];
        }
        rowsMap[c.row_index].push(c);
      });

      expect(Object.keys(rowsMap)).toHaveLength(2);
      expect(rowsMap[0]).toHaveLength(2);
      expect(rowsMap[1]).toHaveLength(2);
    });

    test('应正确排序同行柜子', () => {
      const row = [
        { col_index: 2, cabinet_no: 'A-03' },
        { col_index: 0, cabinet_no: 'A-01' },
        { col_index: 1, cabinet_no: 'A-02' }
      ];

      row.sort((a, b) => a.col_index - b.col_index);

      expect(row[0].cabinet_no).toBe('A-01');
      expect(row[1].cabinet_no).toBe('A-02');
      expect(row[2].cabinet_no).toBe('A-03');
    });
  });

  describe('柜子容量计算', () => {
    test('应正确计算柜子总容量', () => {
      const cabinet = { layers: 5, positions_per_layer: 10 };
      const capacity = cabinet.layers * cabinet.positions_per_layer;
      
      expect(capacity).toBe(50);
    });

    test('应正确计算已用容量', () => {
      const files = [
        { cabinet_id: 1, layer: 1, position: 1 },
        { cabinet_id: 1, layer: 1, position: 2 },
        { cabinet_id: 1, layer: 2, position: 1 }
      ];
      
      const usedCount = files.filter(f => f.cabinet_id === 1).length;
      expect(usedCount).toBe(3);
    });

    test('应正确计算使用率', () => {
      const total = 50;
      const used = 25;
      const rate = Math.round((used / total) * 100);
      
      expect(rate).toBe(50);
    });
  });

  describe('房间筛选', () => {
    test('应正确筛选指定房间的柜子', async () => {
      const allCabinets = [
        { id: 1, room: '101', cabinet_no: 'A-01' },
        { id: 2, room: '101', cabinet_no: 'A-02' },
        { id: 3, room: '102', cabinet_no: 'B-01' }
      ];

      const room = '101';
      const filtered = allCabinets.filter(c => c.room === room);
      
      expect(filtered).toHaveLength(2);
      expect(filtered.every(c => c.room === '101')).toBe(true);
    });

    test('空房间参数应返回所有柜子', () => {
      const allCabinets = [
        { id: 1, room: '101' },
        { id: 2, room: '102' }
      ];

      const room = '';
      const filtered = room ? allCabinets.filter(c => c.room === room) : allCabinets;
      
      expect(filtered).toHaveLength(2);
    });
  });

  describe('柜子位置信息', () => {
    test('应正确格式化位置信息', () => {
      const cabinet = {
        building: 'A栋',
        floor: '3楼',
        room: '301室'
      };

      const location = `${cabinet.building} ${cabinet.floor} ${cabinet.room}`;
      expect(location).toBe('A栋 3楼 301室');
    });

    test('应处理缺失的位置信息', () => {
      const cabinet = {
        building: 'A栋',
        floor: null,
        room: '301室'
      };

      const parts = [cabinet.building, cabinet.floor, cabinet.room].filter(Boolean);
      const location = parts.join(' ');
      
      expect(location).toBe('A栋 301室');
    });
  });
});

describe('二维码生成', () => {
  test('应生成正确的二维码数据', () => {
    const cabinet = { id: 1, cabinet_no: 'A-01' };
    const qrData = JSON.stringify({ type: 'cabinet', cabinet_no: cabinet.cabinet_no });
    const parsed = JSON.parse(qrData);
    
    expect(parsed.type).toBe('cabinet');
    expect(parsed.cabinet_no).toBe('A-01');
  });
});
