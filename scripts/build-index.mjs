import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'https://raw.githubusercontent.com/zhiaon/Rex/main/';
const folder = path.join(root, 'widgets');
const files = fs.readdirSync(folder).filter(name => name.endsWith('.js')).sort();
const ids = new Set();
const widgets = files.map(name => {
  if (!/^[A-Za-z0-9._-]+\.js$/.test(name)) throw Error('模块文件名仅使用英文、数字及 . _ -：' + name);
  const source = fs.readFileSync(path.join(folder, name), 'utf8');
  // Only run trusted, self-authored modules. Node vm is NOT a security boundary.
  const context = vm.createContext({});
  new vm.Script(source, { filename: name }).runInContext(context, { timeout: 500 });
  const metadata = context.WidgetMetadata;
  for (const key of ['id', 'title', 'version', 'requiredVersion', 'author']) {
    if (typeof metadata?.[key] !== 'string' || !metadata[key].trim()) throw Error(name + ' 缺少有效字段：' + key);
  }
  for (const key of ['version', 'requiredVersion']) {
    if (!/^\d+\.\d+\.\d+$/.test(metadata[key])) throw Error(name + ' 版本格式错误：' + key);
  }
  if (!Array.isArray(metadata.modules) || !metadata.modules.length) throw Error(name + ' 没有模块入口');
  if (ids.has(metadata.id)) throw Error('重复模块 id：' + metadata.id);
  ids.add(metadata.id);
  for (const entry of metadata.modules) {
    if (typeof context[entry.functionName] !== 'function') throw Error(name + ' 的入口函数不存在：' + entry.functionName);
  }
  const result = {};
  for (const key of ['id', 'title', 'description', 'requiredVersion', 'version', 'author']) {
    if (metadata[key] != null) result[key] = metadata[key];
  }
  result.url = base + 'widgets/' + name;
  return result;
});
if (!widgets.length) throw Error('合集至少需要一个模块');
const index = {
  title: '许舟模块合集',
  description: '许舟制作的 Rex 模块合集。各模块独立更新；当前包含国漫片单、搜索及可选豆瓣辅助评分，不提供播放源。',
  icon: '',
  widgets
};
const outputs = ['Rex.rex', 'Rex.fwd'].map(name => path.join(root, name));
const content = JSON.stringify(index, null, 2) + '\n';
if (process.argv.includes('--check')) {
  for (const output of outputs) {
    if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== content) {
      throw Error(path.basename(output) + ' 与模块元数据不同步，请运行 node scripts/build-index.mjs');
    }
  }
  console.log('合集校验通过：' + widgets.length + ' 个模块，Rex.rex 主入口与 Rex.fwd 兼容入口');
} else {
  for (const output of outputs) fs.writeFileSync(output, content);
  console.log('已生成 Rex.rex 与 Rex.fwd：' + widgets.length + ' 个模块');
}
