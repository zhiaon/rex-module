# 许舟模块合集 · Rex

作者：**许舟**

用于 Rex 的独立 JavaScript 模块合集。订阅地址指向模块目录，每个模块仍是独立的 JS 文件，不会把不同模块的代码拼接到一起。

## 合集订阅地址

将下面地址添加到 Rex 的模块合集／订阅源入口：

```text
https://raw.githubusercontent.com/zhiaon/Rex/main/Rex.fwd
```

以后向本仓库新增模块并更新目录时，继续使用这个合集地址。

## 当前收录

| 模块 | 版本 | 最低脚本引擎 | 功能 |
| --- | --- | --- | --- |
| [国漫](widgets/guoman.js) | 1.0.0 | 0.0.7 | 热门、近期首播、口碑、已完结、国漫电影、分类筛选及剧集／电影搜索 |

国漫单模块地址：

```text
https://raw.githubusercontent.com/zhiaon/Rex/main/widgets/guoman.js
```

最低脚本引擎版本不等于 Rex App 版本号。

## 功能边界

- 国漫模块通过 Rex 的 `Widget.tmdb` 访问 TMDB，代码不包含 API key。
- 提供片单、搜索与 TMDB 内置详情，不提供视频文件、第三方播放源、字幕或弹幕。
- 国漫分类结合 TMDB 动画类型、产地与原始语言记录；数据库可能误标，部分外语合拍作品可能被排除。
- 「近期首播」指最近 180 天首次播出的剧集，不表示老番最近更新。
- 「已完结」采用 TMDB 的剧集结束状态，不保证原著故事已经改编完结。
- 搜索会过滤不符合条件的条目，因此页数可能稀疏；某页为空不代表后续原始页一定没有匹配。
- 已通过本地回归、官方测试代理联网测试与网页字段诊断；Rex App 内实际导入及合集订阅体验仍需实测。

## 仓库结构

```text
Rex.fwd                   合集目录，供 Rex 订阅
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

5. 将新增或修改的 JS 与生成后的 `Rex.fwd` 一起提交。

生成器仅用于本仓库可信、自行维护的代码；不要用它执行未知来源的 JS。仓库不收录个人账号、令牌、Cookie、私有服务器地址或其他凭据。
