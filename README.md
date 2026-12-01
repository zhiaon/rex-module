# 许舟模块合集 · Rex

作者：**许舟**

用于 Rex 的独立 JavaScript 模块合集。订阅地址指向模块目录，每个模块仍是独立的 JS 文件，不会把不同模块的代码拼接到一起。

## 合集订阅地址

将下面地址添加到 Rex 的合集／订阅入口：

```text
https://raw.githubusercontent.com/zhiaon/rex-module/main/Xzhou.rex
```

以后更新模块时沿用这个主地址即可。旧的 `Rex.rex`、`Rex.fwd` 已停用，链接不再返回合集。

## 首页包（可选）

`Xzhou-home.rex` 是一份 Rex 首页列表包，导入后会自动摆好 7 个分区、18 个列表，不需要逐个添加：

```text
https://raw.githubusercontent.com/zhiaon/rex-module/main/Xzhou-home.rex
```

它引用同一仓库 `widgets/` 下的模块脚本，模块仍需能正常访问；首页包只负责分区与入口排版，不包含模块源码。若只想订阅模块，用上面的 `Xzhou.rex`；两者可以同时导入。

## 当前收录

| 模块 | 版本 | 最低脚本引擎 | 功能 |
| --- | --- | --- | --- |
| [国漫片单](widgets/guoman.js) | 1.1.1 | 0.0.7 | 热门、近期首播、口碑、已完结、国漫电影、分类筛选、搜索及可选豆瓣评分 |
| [日漫片单](widgets/anime-jp.js) | 1.1.0 | 0.0.7 | 热门日漫、本季新番、高分、剧场版、题材年份筛选、片名搜索及可选豆瓣辅助评分 |
| [流媒体片单](widgets/platform.js) | 1.1.0 | 0.0.7 | 按国际流媒体在所选地区的上架情况浏览电影与剧集 |
| [国内平台专属片单](widgets/platform-cn.js) | 1.1.0 | 0.0.7 | 爱奇艺独播电影／剧集、哔哩哔哩独家番剧／国创、腾讯视频独播电影、优酷电视剧频道官网首屏独播精选（单页） |
| [追剧日历](widgets/calendar-tv.js) | 1.0.0 | 0.0.7 | 今日播出、本周播出、即将开播，以及按产地筛选的今日动画；免账号、免密钥 |
| [追更](widgets/bangumi-follow.js) | 2.0.0 | 0.0.7 | 今日新番、明日放送、本周放送、周末放送与本周高分；免账号、免密钥，打开即抓取 |
| [甜瓜短剧](widgets/tiangua.js) | 1.1.0 | 0.0.7 | 最新上架、分类浏览、搜索、详情播放；列表带海报，自带播放源 |
| [Pure](widgets/pure.js) | 1.6.1 | 0.0.1 | TMDB 影视聚合：榜单、分类、平台、片单、猫眼院线、地区剧集与综艺、动画专区，片名简介转简体中文；含译名缓存与可选数据源降级 |
| [许舟弹幕](widgets/danmaku.js) | 4.9.6 | 0.0.2 | 对接 DandanPlay v2 兼容 API 的弹幕模块：搜索、分集、加载弹幕，需自行填写弹幕服务器 |

单模块地址：

```text
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/guoman.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/anime-jp.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/platform.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/platform-cn.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/danmaku.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/calendar-tv.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/bangumi-follow.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/tiangua.js
https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/pure.js
```

最低脚本引擎版本不等于 Rex App 版本号。

## 功能边界

- 国漫片单、日漫片单及国际流媒体片单使用 Rex 的 `Widget.tmdb`；模块不内置 API key。
- 提供片单、搜索及 Rex 内置 TMDB 详情；不提供视频文件、第三方播放源、字幕或弹幕。
- 国漫分类结合 TMDB 动画类型、产地与原始语言记录筛选；数据库可能误标，部分外语合拍作品可能被排除。
- 可选豆瓣辅助评分可在模块全局参数中关闭；只补充卡片展示，不改变 TMDB 的筛选或排序。匹配不唯一、年份／类型不符或请求失败时不显示豆瓣分；剧集会标明匹配条目范围。
- 豆瓣评分读取其网页端未公开承诺稳定性的 JSON 接口，并非官方开放 API；接口可能变化或拒绝请求。未在 Rex App 原生环境完成验收，使用前请自行确认相关数据使用条款。
- 「近期首播」指最近 180 天首次播出的剧集，不表示老番最近更新。
- 「已完结」采用 TMDB 的剧集结束状态，不保证原著故事已经改编完结。
- 搜索会过滤不符合条件的条目，因此页数可能稀疏；某页为空不代表后续原始页一定没有匹配。
- 二次元日漫以 TMDB 动画类型与产地日本筛选，包含跨季长篇与总集篇；「本季新番」指最近 90 天首播的剧集。
- 流媒体片单依据 TMDB 的上架数据（订阅类），只反映某地区该平台是否有该条目，不代表条目可在本机直接观看；TMDB 目前没有中国大陆的平台数据，地区可选台湾、香港、新加坡、日本、美国。某平台在该地区无上架记录时列表为空，属数据现状而非故障。
- 国内平台专属片单不依赖 TMDB。爱奇艺收录带独播标记的电影／剧集；哔哩哔哩使用独家分类收录番剧／国创；腾讯视频按电影目录的独播筛选和作品角标收录，只提供电影，使用游标顺序翻页。哔哩哔哩和腾讯视频详情可按作品编号查询；爱奇艺详情使用片单快照，失效时会重查原页，作品换页后需要刷新片单。
- 优酷独播精选只读取官网电视剧频道首屏有「独播」角标的条目，单页、不分页，不是完整片库。详情仅展示首屏卡片快照中的元数据；缓存未命中或过期时重读首屏，作品已离开首屏则提示刷新。各平台独播／独家以各自标记为准，不代表跨平台版权审计。目录和页面结构可能变更；不提供播放源。
- 豆瓣评分通过 147 项离线测试、43 项兼容回归及有限的模拟联网样例验证；日漫片单与国际流媒体片单也通过字段校验和联网抽查。国内平台专属片单另有入口回归、离线样例及匿名联网检查；这些结果均不等同于 Rex App 原生导入验收，目前尚未在 Rex App 内确认界面与端到端网络行为。
- 追剧日历读取 TMDB 的今日排播与近期待播数据，只表示「今天／本周有排播」，不含具体集数与播出时间；「即将开播」指未来 30 天内首播的新剧。「今日动画」最多扫描 3 页当日排播，产地可选不限／中国／日本／美国。Trakt 的公开接口同样需要 client_id，因此这里不使用 Trakt，也不需要任何账号或密钥。
- 追更只读取 Bangumi 公开放送表（api.bgm.tv/calendar），不需要账号、用户名或密钥，打开列表时自动抓取；本机缓存 10 分钟。只列放送表收录的当季番剧，条目上的「周几」来自放送表，不含具体集数与播出时刻；「本周高分」按放送表里的评分排序，取前 30 部。Trakt 的公开接口要求 client_id，做不到免 key，因此这里不使用 Trakt。
- 许舟弹幕是播放器侧弹幕接入模块，不提供弹幕服务端；未填写「弹幕服务器」时不发请求，也不会显示弹幕。上游维护在 [Danmaku-Studio](https://github.com/zhiaon/Danmaku-Studio)，本合集保留一份同步副本，更新时运行 `node scripts/sync-danmaku.mjs` 再重建目录。

## 仓库结构

```text
Xzhou.rex                   合集目录，供 Rex 订阅
widgets/                    各模块源码（guoman.js、anime-jp.js、platform.js、platform-cn.js、calendar-tv.js、bangumi-follow.js、tiangua.js、pure.js、danmaku.js）
assets/rex-icon.png         合集头像
scripts/build-index.mjs     合集目录生成与一致性校验
scripts/sync-danmaku.mjs    从 Danmaku-Studio 同步弹幕模块
README.md                   使用说明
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

5. 将新增或修改的 JS 与生成后的 `Xzhou.rex` 一起提交。

生成器仅用于本仓库可信、自行维护的代码；不要用它执行未知来源的 JS。仓库不收录个人账号、令牌、Cookie、私有服务器地址或其他凭据。
