-- 文件柜位置检索系统数据库初始化脚本

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 用户权限表
CREATE TABLE IF NOT EXISTS `user_auth` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
  `password` VARCHAR(255) NOT NULL COMMENT '密码',
  `nickname` VARCHAR(100) COMMENT '昵称',
  `avatar` VARCHAR(500) COMMENT '头像',
  `phone` VARCHAR(20) COMMENT '手机号',
  `email` VARCHAR(100) COMMENT '邮箱',
  `role` ENUM('admin', 'manager', 'user') DEFAULT 'user' COMMENT '角色',
  `openid` VARCHAR(100) COMMENT '微信openid',
  `status` TINYINT DEFAULT 1 COMMENT '状态: 0-禁用, 1-启用',
  `last_login` DATETIME COMMENT '最后登录时间',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_username` (`username`),
  INDEX `idx_openid` (`openid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户权限表';

-- 柜子信息表
CREATE TABLE IF NOT EXISTS `cabinet_info` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `cabinet_no` VARCHAR(50) NOT NULL UNIQUE COMMENT '柜子编号',
  `name` VARCHAR(100) NOT NULL COMMENT '柜子名称',
  `location` VARCHAR(200) COMMENT '位置描述',
  `room` VARCHAR(100) COMMENT '所在房间',
  `floor` VARCHAR(50) COMMENT '所在楼层',
  `building` VARCHAR(100) COMMENT '所在建筑',
  `layers` INT DEFAULT 5 COMMENT '层数',
  `columns` INT DEFAULT 3 COMMENT '每层列数',
  `row_index` INT DEFAULT 0 COMMENT '布局行索引',
  `col_index` INT DEFAULT 0 COMMENT '布局列索引',
  `color` VARCHAR(20) DEFAULT '#409EFF' COMMENT '显示颜色',
  `description` TEXT COMMENT '描述',
  `qrcode` MEDIUMTEXT COMMENT '二维码base64数据',
  `status` TINYINT DEFAULT 1 COMMENT '状态: 0-停用, 1-正常',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_cabinet_no` (`cabinet_no`),
  INDEX `idx_room` (`room`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='柜子信息表';

-- 文件信息表
CREATE TABLE IF NOT EXISTS `file_info` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `file_no` VARCHAR(100) NOT NULL UNIQUE COMMENT '文件编号',
  `name` VARCHAR(200) NOT NULL COMMENT '文件名称',
  `department` VARCHAR(100) COMMENT '所属部门',
  `category` VARCHAR(100) COMMENT '文件分类',
  `cabinet_id` INT COMMENT '柜子ID',
  `layer` INT COMMENT '所在层数',
  `position` INT COMMENT '所在位置(列)',
  `box_no` VARCHAR(50) COMMENT '盒号',
  `status` ENUM('normal', 'borrowed', 'archived', 'destroyed') DEFAULT 'normal' COMMENT '状态',
  `borrower` VARCHAR(100) COMMENT '借阅人',
  `borrow_date` DATE COMMENT '借阅日期',
  `return_date` DATE COMMENT '预计归还日期',
  `archive_date` DATE COMMENT '归档日期',
  `expire_date` DATE COMMENT '到期日期',
  `description` TEXT COMMENT '描述',
  `tags` VARCHAR(500) COMMENT '标签,逗号分隔',
  `qrcode` MEDIUMTEXT COMMENT '二维码base64数据',
  `created_by` INT COMMENT '创建人ID',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_file_no` (`file_no`),
  INDEX `idx_name` (`name`),
  INDEX `idx_department` (`department`),
  INDEX `idx_cabinet_id` (`cabinet_id`),
  INDEX `idx_status` (`status`),
  FOREIGN KEY (`cabinet_id`) REFERENCES `cabinet_info`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文件信息表';

-- 操作记录表
CREATE TABLE IF NOT EXISTS `operation_log` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user_id` INT COMMENT '操作用户ID',
  `username` VARCHAR(50) COMMENT '操作用户名',
  `action` VARCHAR(50) NOT NULL COMMENT '操作类型',
  `module` VARCHAR(50) COMMENT '操作模块',
  `target_id` INT COMMENT '操作目标ID',
  `target_type` VARCHAR(50) COMMENT '目标类型',
  `content` TEXT COMMENT '操作内容',
  `ip` VARCHAR(50) COMMENT 'IP地址',
  `user_agent` VARCHAR(500) COMMENT '用户代理',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_action` (`action`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='操作记录表';

-- 搜索历史表
CREATE TABLE IF NOT EXISTS `search_history` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user_id` INT COMMENT '用户ID',
  `openid` VARCHAR(100) COMMENT '微信openid',
  `keyword` VARCHAR(200) NOT NULL COMMENT '搜索关键词',
  `result_count` INT DEFAULT 0 COMMENT '结果数量',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_openid` (`openid`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='搜索历史表';

-- 插入默认管理员账号 (密码: admin123)
INSERT INTO `user_auth` (`username`, `password`, `nickname`, `role`, `status`) VALUES
('admin', '$2a$10$mPF2tVY/.X6ane6gl.P6jecbO6WuyJBZuZg62hLV72vE33W25IYeO', '系统管理员', 'admin', 1),
('user', '$2a$10$mPF2tVY/.X6ane6gl.P6jecbO6WuyJBZuZg62hLV72vE33W25IYeO', '普通用户', 'user', 1);

-- 插入示例柜子数据
INSERT INTO `cabinet_info` (`cabinet_no`, `name`, `location`, `room`, `floor`, `building`, `layers`, `columns`, `row_index`, `col_index`, `color`) VALUES
('A-001', 'A区1号柜', '档案室A区左侧第一排', 'A101', '1F', '行政楼', 6, 4, 0, 0, '#409EFF'),
('A-002', 'A区2号柜', '档案室A区左侧第一排', 'A101', '1F', '行政楼', 6, 4, 0, 1, '#409EFF'),
('A-003', 'A区3号柜', '档案室A区左侧第一排', 'A101', '1F', '行政楼', 6, 4, 0, 2, '#67C23A'),
('B-001', 'B区1号柜', '档案室B区右侧第一排', 'A102', '1F', '行政楼', 5, 3, 1, 0, '#E6A23C'),
('B-002', 'B区2号柜', '档案室B区右侧第一排', 'A102', '1F', '行政楼', 5, 3, 1, 1, '#E6A23C'),
('C-001', 'C区1号柜', '档案室C区', 'A103', '1F', '行政楼', 4, 4, 2, 0, '#F56C6C');

-- 插入示例文件数据
INSERT INTO `file_info` (`file_no`, `name`, `department`, `category`, `cabinet_id`, `layer`, `position`, `box_no`, `status`, `archive_date`) VALUES
('DOC-2024-001', '2024年度工作计划', '行政部', '计划文件', 1, 1, 1, 'BOX-001', 'normal', '2024-01-15'),
('DOC-2024-002', '员工手册V3.0', '人力资源部', '制度文件', 1, 1, 2, 'BOX-001', 'normal', '2024-02-01'),
('DOC-2024-003', '财务报表Q1', '财务部', '财务文件', 1, 2, 1, 'BOX-002', 'borrowed', '2024-04-10'),
('DOC-2024-004', '项目合同-A公司', '业务部', '合同文件', 2, 1, 1, 'BOX-003', 'normal', '2024-03-20'),
('DOC-2024-005', '会议纪要-3月', '行政部', '会议文件', 2, 1, 2, 'BOX-003', 'normal', '2024-03-31'),
('DOC-2024-006', '培训资料-新员工', '人力资源部', '培训文件', 2, 2, 1, 'BOX-004', 'archived', '2024-02-15'),
('DOC-2024-007', '采购清单-办公用品', '行政部', '采购文件', 3, 1, 1, 'BOX-005', 'normal', '2024-05-01'),
('DOC-2024-008', '技术文档-系统架构', '技术部', '技术文件', 3, 2, 1, 'BOX-006', 'borrowed', '2024-04-25'),
('DOC-2024-009', '客户资料-B公司', '业务部', '客户文件', 4, 1, 1, 'BOX-007', 'normal', '2024-05-10'),
('DOC-2024-010', '年度总结-2023', '行政部', '总结文件', 4, 1, 2, 'BOX-007', 'archived', '2024-01-20');

SET FOREIGN_KEY_CHECKS = 1;
