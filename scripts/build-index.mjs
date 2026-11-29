import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'https://raw.githubusercontent.com/zhiaon/rex-module/main/';
const folder = path.join(root, 'widgets');
const files = fs.readdirSync(folder).filter(name => name.endsWith('.js')).sort();
const ids = new Set();
const widgets = files.map(name => {
  if (!/^[A-Za-z0-9._-]+\.js$/.test(name)) throw Error('模块文件名格式错误：' + name);
  const source = fs.readFileSync(path.join(folder, name), 'utf8');
  const context = vm.createContext({});
  new vm.Script(source, { filename: name }).runInContext(context, { timeout: 500 });
  const metadata = context.WidgetMetadata;
  for (const key of ['id', 'title', 'version', 'requiredVersion', 'author']) {
    if (typeof metadata?.[key] !== 'string' || !metadata[key].trim()) throw Error(name + ' 缺少有效字段：' + key);
  }
  if (!/^\d+\.\d+\.\d+$/.test(metadata.version) || !/^\d+\.\d+\.\d+$/.test(metadata.requiredVersion)) throw Error(name + ' 版本格式错误');
  if (!Array.isArray(metadata.modules) || !metadata.modules.length) throw Error(name + ' 没有模块入口');
  if (ids.has(metadata.id)) throw Error('重复模块 id：' + metadata.id);
  ids.add(metadata.id);
  for (const entry of metadata.modules) if (typeof context[entry.functionName] !== 'function') throw Error(name + ' 入口函数不存在：' + entry.functionName);
  const result = {};
  for (const key of ['id', 'title', 'description', 'requiredVersion', 'version', 'author']) if (metadata[key] != null) result[key] = metadata[key];
  result.url = base + 'widgets/' + name;
  return result;
});
const index = {
  title: '许舟模块合集',
  // 固定文案：新增或更新模块时不要改动这里，模块明细见各模块自己的 description。
  description: '面向 Rex 的模块合集，各模块独立更新、可分别订阅。具体功能与限制见各模块说明。',
  icon: base + 'assets/rex-icon.png',
  widgets
};
const output = path.join(root, 'Xzhou.rex');
const content = JSON.stringify(index, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== content) throw Error('Xzhou.rex 与模块元数据不同步');
  console.log('合集校验通过：' + widgets.length + ' 个模块');
} else {
  fs.writeFileSync(output, content);
  console.log('已生成 Xzhou.rex：' + widgets.length + ' 个模块');
}
