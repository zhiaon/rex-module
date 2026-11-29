// Pull the published 许舟弹幕 module from Danmaku-Studio into this collection.
// Usage: node scripts/sync-danmaku.mjs   (then run build-index.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = 'https://raw.githubusercontent.com/zhiaon/Danmaku-Studio/main/danmaku-module.js';
const target = path.join(root, 'widgets', 'danmaku.js');

const response = await fetch(source, { cache: 'no-store' });
if (!response.ok) throw new Error('下载失败：HTTP ' + response.status);
const text = await response.text();
if (!/WidgetMetadata/.test(text)) throw new Error('内容不是 Rex 模块');
fs.writeFileSync(target, text);
console.log('已同步 ' + (text.length) + ' 字节到 widgets/danmaku.js，请运行 node scripts/build-index.mjs');
