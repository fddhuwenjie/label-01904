#!/usr/bin/env node
/**
 * 修复 Vant 图标字体加载失败 (ERR_CACHE_MISS)
 * 将 at.alicdn.com 字体替换为 base64 内联（小程序不支持本地路径 @font-face）
 */
const fs = require('fs');
const path = require('path');

const iconPath = path.join(__dirname, '../node_modules/@vant/weapp/lib/icon/index.wxss');
if (!fs.existsSync(iconPath)) {
  console.log('Vant icon wxss not found, skip patch');
  process.exit(0);
}

const fontPath = path.join(__dirname, '../fonts/vant-icon.woff2');
if (!fs.existsSync(fontPath)) {
  console.log('Local font file not found, skip patch');
  process.exit(0);
}

// 读取字体文件并转为 base64
const fontBuffer = fs.readFileSync(fontPath);
const base64Font = fontBuffer.toString('base64');
const dataUri = 'url("data:font/woff2;base64,' + base64Font + '") format("woff2")';

let content = fs.readFileSync(iconPath, 'utf8');

// 匹配各种可能的 src 格式
const patterns = [
  /url\([^)]*at\.alicdn\.com[^)]*\)\s*format\("woff2"\),\s*url\([^)]*\)\s*format\("woff"\)/,
  /url\([^)]*at\.alicdn\.com[^)]*\)\s*format\("woff2"\)/,
  /url\("\/fonts\/vant-icon\.woff2"\)\s*format\("woff2"\)/
];

let patched = false;
for (const pattern of patterns) {
  if (pattern.test(content)) {
    content = content.replace(pattern, dataUri);
    patched = true;
    break;
  }
}

if (patched) {
  fs.writeFileSync(iconPath, content);
  console.log('Vant icon font patched to base64 inline (' + Math.round(base64Font.length / 1024) + 'KB)');
} else if (content.includes('data:font/woff2;base64')) {
  console.log('Vant icon font already patched with base64');
} else {
  console.log('Vant icon font pattern not found, may need manual update');
}
