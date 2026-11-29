{
  "title": "许舟模块合集",
  "description": "面向 Rex 的模块合集，各模块独立更新、可分别订阅。当前收录国漫片单、二次元日漫与播放平台片单，均基于 TMDB 提供条目与内置详情，不提供播放源。",
  "icon": "https://raw.githubusercontent.com/zhiaon/rex-module/main/assets/rex-icon.png",
  "widgets": [
    {
      "id": "rex.anime.jp",
      "title": "二次元日漫",
      "description": "日本动画剧集与动画电影片单，含热门、本季新番、高分、剧场版与题材年份筛选，并支持按片名搜索。数据来自 TMDB，只提供条目与内置详情，不提供播放源。",
      "requiredVersion": "0.0.7",
      "version": "1.0.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/anime-jp.js"
    },
    {
      "id": "rex.guoman.tmdb",
      "title": "国漫",
      "description": "国漫剧集与动画电影片单，支持热门、近期首播、口碑、完结、题材年份筛选和搜索。结合 TMDB 动画类型、产地和原始语言记录筛选，可能排除外语合拍作品；不提供播放源。可选豆瓣辅助评分，无可靠匹配则不显示；列表仍按 TMDB 排序。",
      "requiredVersion": "0.0.7",
      "version": "1.1.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/guoman.js"
    },
    {
      "id": "rex.platform.catalog",
      "title": "播放平台",
      "description": "按流媒体平台上架情况浏览电影与剧集，支持切换地区、平台与排序。片单取自已上线该平台的条目，不提供播放源；平台是否可用随地区版权变动，列表为空表示该地区暂无该平台上架记录。",
      "requiredVersion": "0.0.7",
      "version": "1.0.0",
      "author": "许舟",
      "url": "https://raw.githubusercontent.com/zhiaon/rex-module/main/widgets/platform.js"
    }
  ]
}
