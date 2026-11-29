# 许舟模块合集 · Rex

作者：**许舟**

用于 Rex 的独立 JavaScript 模块合集。订阅地址指向模块目录，每个模块仍是独立的 JS 文件，不会把不同模块的代码拼接到一起。

## 合集订阅地址

将下面主地址添加到 Rex 的合集／订阅入口：

```text
https://raw.githubusercontent.com/zhiaon/Rex/main/Rex.rex
```

旧地址继续兼容：

```text
https://raw.githubusercontent.com/zhiaon/Rex/main/Rex.fwd
```

两个目录内容一致；以后更新模块时沿用主地址即可。

## 当前收录

| 模块 | 版本 | 最低脚本引擎 | 功能 |
| --- | --- | --- | --- |
| [国漫](widgets/guoman.js) | 1.1.0 | 0.0.7 | 热门、近期首播、口碑、已完结、国漫电影、分类筛选、搜索及可选豆瓣评分 |

国漫单模块地址：

```text
https://raw.githubusercontent.com/zhiaon/Rex/main/widgets/guoman.js
```

最低脚本引擎版本不等于 Rex App 版本号。

## 功能边界

- 片单与详情使用 Rex 的 `Widget.tmdb`；模块不内置 API key。
- 提供片单、搜索及 Rex 内置 TMDB 详情；不提供视频文件、第三方播放源、字幕或弹幕。
- 国漫分类结合 TMDB 动画类型、产地与原始语言记录筛选；数据库可能误标，部分外语合拍作品可能被排除。
- 可选豆瓣辅助评分可在模块全局参数中关闭；只补充卡片展示，不改变 TMDB 的筛选或排序。匹配不唯一、年份／类型不符或请求失败时不显示豆瓣分；剧集会标明匹配条目范围。
- 豆瓣评分读取其网页端未公开承诺稳定性的 JSON 接口，并非官方开放 API；接口可能变化或拒绝请求。未在 Rex App 原生环境完成验收，使用前请自行确认相关数据使用条款。
- 「近期首播」指最近 180 天首次播出的剧集，不表示老番最近更新。
- 「已完结」采用 TMDB 的剧集结束状态，不保证原著故事已经改编完结。
- 搜索会过滤不符合条件的条目，因此页数可能稀疏；某页为空不代表后续原始页一定没有匹配。
- 豆瓣功能通过 147 项离线测试、43 项兼容回归及有限的模拟联网样例验证；尚未在 Rex App 内导入验证。

## 仓库结构

```text
Rex.rex                   主合集目录，供 Rex 订阅
Rex.fwd                   兼容旧订阅地址的同内容目录
widgets/guoman.js          国漫模块
scripts/build-index.mjs    合集目录生成与一致性校验
README.md                 使用说明
```

## 以后新增模块

1. 将已验证的独立模块放入 `widgets/`，文件名使用英文或拼音。
2. 每个模块保持唯一稳定的 `WidgetMetadata.id`，填写名称、作者、版本、最低脚本引擎版本及有效入口函数。
3. 模块更新时递增模块版本号，不改变已有模块的 id。
4. 在 Node.js 18 或更高版本运行：

```sh
node scripts/build-index.mjs
node scripts/build-index.mjs --check
```

5. 将新增或修改的 JS 与生成后的 `Rex.rex`、`Rex.fwd` 一起提交。

生成器仅用于本仓库可信、自行维护的代码；不要用它执行未知来源的 JS。仓库不收录个人账号、令牌、Cookie、私有服务器地址或其他凭据。
