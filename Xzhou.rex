{
  "title": "许舟模块合集",
  "description": "面向 Rex 的模块合集，各模块独立更新、可分别订阅。当前收录国漫片单、日漫片单、流媒体片单、国内平台专属片单、追剧日历、追更、甜瓜短剧与弹幕接入模块；片单与排播来自 TMDB、爱奇艺、哔哩哔哩、腾讯视频和优酷（官网首屏独播精选，不分页），追更读取 Bangumi 公开收藏，甜瓜短剧自带播放源，其余不含播放源。",
  "icon": "https://raw.githubusercontent.com/zhiaon/rex-module/main/assets/rex-icon.png",
  "widgets": [
    {
      "id": "rex.anime.jp",
      "title": "日漫片单",
      "description": "日本动画剧集与动画电影片单，含热门、本季新番、高分、剧场版与题材年份筛选，并支持按片名搜索。数据来自 TMDB，只提供条目与内置详情，不提供播放源。可选豆瓣辅助评分，无可靠匹配则不显示；列表仍按 TMDB 排序。",
      "requiredVersion": "0.0.7",
      "version": "1.1.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/anime-jp.js"
    },
    {
      "id": "rex.bangumi.follow",
      "title": "追更",
      "description": "填写 Bangumi 用户名即可查看该账号的动画收藏：在看、看过、想看，以及今日更新的番剧。全部使用 Bangumi 公开接口，不需要 API key、不需要登录，也不提供播放源。",
      "requiredVersion": "0.0.7",
      "version": "1.0.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/bangumi-follow.js"
    },
    {
      "id": "rex.calendar.tv",
      "title": "追剧日历",
      "description": "按排播看剧：今日播出、本周播出、即将开播，以及今日更新的动画。数据来自 TMDB 的当日与近期待播列表，只提供条目与内置详情，不提供播放源，也不需要任何账号或密钥。",
      "requiredVersion": "0.0.7",
      "version": "1.0.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/calendar-tv.js"
    },
    {
      "id": "zhiaon.logvar.danmu",
      "title": "许舟弹幕",
      "description": "Forward 弹幕接入模块，对接 DandanPlay v2 兼容 API",
      "requiredVersion": "0.0.2",
      "version": "4.9.6",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/danmaku.js"
    },
    {
      "id": "rex.guoman.tmdb",
      "title": "国漫片单",
      "description": "国漫剧集与动画电影片单，支持热门、近期首播、口碑、完结、题材年份筛选和搜索。结合 TMDB 动画类型、产地和原始语言记录筛选，可能排除外语合拍作品；不提供播放源。可选豆瓣辅助评分，无可靠匹配则不显示；列表仍按 TMDB 排序。",
      "requiredVersion": "0.0.7",
      "version": "1.1.1",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/guoman.js"
    },
    {
      "id": "rex.platform.cn.exclusive",
      "title": "国内平台专属片单",
      "description": "浏览爱奇艺独播电影与剧集、哔哩哔哩独家番剧与国创、腾讯视频独播电影，以及优酷电视剧频道官网首屏的独播精选（单页，不分页）。独播与独家以平台标记为准，仅提供片单与详情，不提供播放源。",
      "requiredVersion": "0.0.7",
      "version": "1.1.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/platform-cn.js"
    },
    {
      "id": "rex.platform.catalog",
      "title": "流媒体片单",
      "description": "按流媒体平台上架情况浏览电影与剧集，支持切换地区、平台与排序。片单取自已上线该平台的条目，不提供播放源；平台是否可用随地区版权变动，列表为空表示该地区暂无该平台上架记录。可选豆瓣辅助评分，无可靠匹配则不显示；列表仍按 TMDB 排序。",
      "requiredVersion": "0.0.7",
      "version": "1.1.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/platform.js"
    },
    {
      "id": "rex.tiangua.drama",
      "title": "甜瓜短剧",
      "description": "甜瓜 AI 短剧片库：最新上架、分类浏览、搜索与详情播放。自带播放源，站点为单集整片，不做分集拆分。",
      "requiredVersion": "0.0.7",
      "version": "1.0.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/tiangua.js"
    }
  ]
}
