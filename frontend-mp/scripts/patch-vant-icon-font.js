#!/usr/bin/env node
/**
 * 修复 Vant 图标字体加载失败 (ERR_CACHE_MISS)
 * 同时补丁源码 node_modules 和微信开发者工具构建产物 miniprogram_npm
 */
const fs = require('fs');
const path = require('path');

const fontPath = path.join(__dirname, '../fonts/vant-icon.woff2');
if (!fs.existsSync(fontPath)) {
  console.log('Local font file not found, skip patch');
  process.exit(0);
}

const fontBuffer = fs.readFileSync(fontPath);
const base64Font = fontBuffer.toString('base64');
const dataUri = 'url("data:font/woff2;base64,' + base64Font + '") format("woff2")';

const targetFiles = [
  path.join(__dirname, '../node_modules/@vant/weapp/lib/icon/index.wxss'),
  path.join(__dirname, '../miniprogram_npm/@vant/weapp/icon/index.wxss'),
  path.join(__dirname, '../miniprogram_npm/@vant/weapp/goods-action-icon/index.wxss')
];

const patterns = [
  /url\([^)]*at\.alicdn\.com[^)]*\)\s*format\("woff2"\),\s*url\([^)]*\)\s*format\("woff"\)/g,
  /url\([^)]*at\.alicdn\.com[^)]*\)\s*format\("woff2"\)/g,
  /url\("\/fonts\/vant-icon\.woff2"\)\s*format\("woff2"\)/g
];

let patchedCount = 0;
let alreadyPatchedCount = 0;
let missingCount = 0;

for (const file of targetFiles) {
  if (!fs.existsSync(file)) {
    missingCount++;
    console.log('Skip missing file:', path.relative(path.join(__dirname, '..'), file));
    continue;
  }

  let content = fs.readFileSync(file, 'utf8');

  if (content.includes('data:font/woff2;base64')) {
    alreadyPatchedCount++;
    console.log('Already patched:', path.relative(path.join(__dirname, '..'), file));
    continue;
  }

  let replaced = false;
  for (const pattern of patterns) {
    if (pattern.test(content)) {
      content = content.replace(pattern, dataUri);
      replaced = true;
    }
    pattern.lastIndex = 0;
  }

  if (replaced) {
    fs.writeFileSync(file, content);
    patchedCount++;
    console.log('Patched:', path.relative(path.join(__dirname, '..'), file));
  } else {
    console.log('Pattern not found:', path.relative(path.join(__dirname, '..'), file));
  }
}

console.log(
  'Done. patched=' + patchedCount +
  ', alreadyPatched=' + alreadyPatchedCount +
  ', missing=' + missingCount +
  ', fontSize=' + Math.round(base64Font.length / 1024) + 'KB'
);
