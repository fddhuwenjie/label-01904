#!/usr/bin/env node
/**
 * 修复 Vant 图标字体加载失败 (ERR_CACHE_MISS)
 * 将 at.alicdn.com 字体替换为本地 fonts/vant-icon.woff2
 */
const fs = require('fs');
const path = require('path');

const iconPath = path.join(__dirname, '../node_modules/@vant/weapp/lib/icon/index.wxss');
if (!fs.existsSync(iconPath)) {
  console.log('Vant icon wxss not found, skip patch');
  process.exit(0);
}

let content = fs.readFileSync(iconPath, 'utf8');
const oldPattern = /url\([^)]*at\.alicdn\.com[^)]*\)\s*format\("woff2"\),\s*url\([^)]*\)\s*format\("woff"\)/;
const newSrc = 'url("/fonts/vant-icon.woff2") format("woff2")';

if (oldPattern.test(content)) {
  content = content.replace(oldPattern, newSrc);
  fs.writeFileSync(iconPath, content);
  console.log('Vant icon font patched to use local fonts/vant-icon.woff2');
} else if (!content.includes('fonts/vant-icon.woff2')) {
  console.log('Vant icon font pattern not found, may need manual update');
}
