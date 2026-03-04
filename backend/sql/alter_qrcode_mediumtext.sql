-- 修复 qrcode 列长度不足：base64 数据超 VARCHAR(500)，改为 MEDIUMTEXT
-- 执行: mysql -u cabinet_user -p file_cabinet < backend/sql/alter_qrcode_mediumtext.sql

ALTER TABLE `cabinet_info` MODIFY COLUMN `qrcode` MEDIUMTEXT COMMENT '二维码base64数据';
ALTER TABLE `file_info` MODIFY COLUMN `qrcode` MEDIUMTEXT COMMENT '二维码base64数据';
