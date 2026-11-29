var WidgetMetadata = {
  id: "rex.platform.catalog",
  title: "流媒体片单",
  author: "许舟",
  version: "1.0.1",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "按流媒体平台上架情况浏览电影与剧集，支持切换地区、平台与排序。片单取自已上线该平台的条目，不提供播放源；平台是否可用随地区版权变动，列表为空表示该地区暂无该平台上架记录。",
  globalParams: [{
    name: "region", title: "地区", type: "enumeration", value: "TW",
    description: "按该地区的上架情况筛选。TMDB 目前没有中国大陆的平台数据。",
    enumOptions: [
      { title: "台湾", value: "TW" }, { title: "香港", value: "HK" },
      { title: "新加坡", value: "SG" }, { title: "日本", value: "JP" },
      { title: "美国", value: "US" }
    ]
  }, {
    name: "language", title: "资料语言", type: "enumeration", value: "zh-CN",
    enumOptions: [
      { title: "简体中文", value: "zh-CN" },
      { title: "繁體中文", value: "zh-TW" },
      { title: "English", value: "en-US" }
    ]
  }],
  modules: [
    {
      id: "catalog", title: "平台片单", functionName: "loadCatalog", cacheDuration: 3600,
      subtitle: "所选地区已上架的条目，不含播放地址",
      params: [
        { name: "platform", title: "平台", type: "enumeration", value: "netflix", enumOptions: [
          { title: "Netflix", value: "netflix" },
          { title: "Disney+", value: "disney" },
          { title: "Prime Video", value: "prime" },
          { title: "Apple TV+", value: "appletv" },
          { title: "HBO Max", value: "max" },
          { title: "Hulu", value: "hulu" },
          { title: "Crunchyroll", value: "crunchyroll" },
          { title: "Viu", value: "viu" },
          { title: "iQIYI 爱奇艺", value: "iqiyi" },
          { title: "Tencent Video 腾讯", value: "tencent" },
          { title: "CATCHPLAY+", value: "catchplay" },
          { title: "U-NEXT", value: "unext" },
          { title: "ABEMA", value: "abema" }
        ] },
        { name: "mediaType", title: "作品类型", type: "enumeration", value: "tv", enumOptions: [
          { title: "剧集", value: "tv" }, { title: "电影", value: "movie" }
        ] },
        { name: "sort", title: "排序", type: "enumeration", value: "popular", enumOptions: [
          { title: "热度优先", value: "popular" },
          { title: "评分优先", value: "score" },
          { title: "时间最新", value: "newest" }
        ] },
        { name: "page", title: "页码", type: "page" }
      ]
    },
    {
      id: "fresh", title: "平台新上", functionName: "loadFresh", cacheDuration: 1800,
      subtitle: "最近 60 天在该地区上线的条目",
      params: [
        { name: "platform", title: "平台", type: "enumeration", value: "netflix", enumOptions: [
          { title: "Netflix", value: "netflix" },
          { title: "Disney+", value: "disney" },
          { title: "Prime Video", value: "prime" },
          { title: "Apple TV+", value: "appletv" },
          { title: "HBO Max", value: "max" },
          { title: "Hulu", value: "hulu" },
          { title: "Crunchyroll", value: "crunchyroll" },
          { title: "Viu", value: "viu" },
          { title: "iQIYI 爱奇艺", value: "iqiyi" },
          { title: "Tencent Video 腾讯", value: "tencent" },
          { title: "CATCHPLAY+", value: "catchplay" },
          { title: "U-NEXT", value: "unext" },
          { title: "ABEMA", value: "abema" }
        ] },
        { name: "mediaType", title: "作品类型", type: "enumeration", value: "tv", enumOptions: [
          { title: "剧集", value: "tv" }, { title: "电影", value: "movie" }
        ] },
        { name: "page", title: "页码", type: "page" }
      ]
    }
  ]
};

var PLATFORM_PROVIDERS = {
  netflix: "8", disney: "337", prime: "119|9", appletv: "350", max: "1899",
  hulu: "15", crunchyroll: "283", viu: "158", iqiyi: "581", tencent: "623",
  catchplay: "159", unext: "84", abema: "1884"
};

function platformRegion(value) {
  var region = value == null ? "TW" : String(value).toUpperCase();
  if (["TW", "HK", "SG", "JP", "US"].indexOf(region) < 0) {
    throw new Error("平台：请选择有效的地区。");
  }
  return region;
}
function platformProvider(value) {
  var key = String(value == null ? "netflix" : value);
  if (!Object.prototype.hasOwnProperty.call(PLATFORM_PROVIDERS, key)) {
    throw new Error("平台：请选择有效的平台。");
  }
  return PLATFORM_PROVIDERS[key];
}
function platformPage(value) {
  if (value == null) return 1;
  var text = String(value).trim();
  var n = Number(text);
  if (!/^\d+$/.test(text) || !Number.isInteger(n) || n < 1 || n > 500) {
    throw new Error("平台：页码须为 1–500 的整数。");
  }
  return n;
}
function platformLanguage(value) {
  var language = value == null ? "zh-CN" : String(value);
  if (["zh-CN", "zh-TW", "en-US"].indexOf(language) < 0) {
    throw new Error("平台：请选择有效的资料语言。");
  }
  return language;
}
function platformDate(date) {
  function two(n) { return n < 10 ? "0" + n : String(n); }
  return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
}
async function platformGet(api, params) {
  var body;
  try {
    body = await Widget.tmdb.get(api, { params: params || {} });
  } catch (error) {
    var out = new Error("平台：TMDB 请求失败，请检查 Rex 的 TMDB 连接后重试。");
    out.notFound = /(?:\bHTTP\s*404\b|^404\b|the resource you requested could not be found)/i.test(String(error && error.message || ""));
    throw out;
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.success === false) {
    throw new Error("平台：TMDB 返回无效数据，请稍后重试。");
  }
  return body;
}
function platformItem(row, mediaType) {
  var id = Number(row && row.id);
  var title = row && (mediaType === "tv" ? row.name || row.original_name : row.title || row.original_title);
  if (!row || !Number.isSafeInteger(id) || id < 1 || typeof title !== "string" || !title.trim()) return null;
  var date = mediaType === "tv" ? row.first_air_date : row.release_date;
  var rating = row.vote_average == null ? NaN : Number(row.vote_average);
  var language = typeof row.original_language === "string" ? row.original_language.toLowerCase() : "";
  var original = typeof row.original_title === "string" ? row.original_title : typeof row.original_name === "string" ? row.original_name : "";
  var item = {
    id: id, type: "tmdb", mediaType: mediaType, title: title.trim(),
    subtitle: (mediaType === "tv" ? "剧集" : "电影") + (language === "ja" ? " · 日本" : language === "ko" ? " · 韩国" : language === "zh" ? " · 中文" : ""),
    description: typeof row.overview === "string" ? row.overview : ""
  };
  // Keep the localised title as-is; expose the original name in the description line only when it differs.
  if (original && typeof row.title === "string" && original !== row.title) {
    item.description = "原名：" + original + (item.description ? "\n\n" + item.description : "");
  }
  if (typeof row.poster_path === "string" && /^\/[^/]/.test(row.poster_path)) item.posterPath = row.poster_path;
  if (typeof row.backdrop_path === "string" && /^\/[^/]/.test(row.backdrop_path)) item.backdropPath = row.backdrop_path;
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) item.releaseDate = date;
  if (Number.isFinite(rating) && rating >= 0 && rating <= 10) item.rating = rating;
  return item;
}
function platformUnique(items) {
  var seen = Object.create(null);
  return items.filter(function (item) {
    if (!item) return false;
    var key = item.mediaType + ":" + item.id;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}
async function platformDiscover(params, fresh) {
  params = params || {};
  var mediaType = String(params.mediaType || "tv");
  if (["tv", "movie"].indexOf(mediaType) < 0) throw new Error("平台：作品类型无效。");
  var now = new Date();
  var dateKey = mediaType === "tv" ? "first_air_date" : "primary_release_date";
  var query = {
    page: platformPage(params.page), language: platformLanguage(params.language),
    watch_region: platformRegion(params.region),
    with_watch_providers: platformProvider(params.platform),
    with_watch_monetization_types: "flatrate",
    include_adult: false, sort_by: "popularity.desc"
  };
  if (fresh) {
    var start = new Date(now.getTime());
    start.setDate(start.getDate() - 60);
    query[dateKey + ".gte"] = platformDate(start);
    query[dateKey + ".lte"] = platformDate(now);
    query.sort_by = dateKey + ".desc";
  } else {
    var sort = String(params.sort || "popular");
    if (["popular", "score", "newest"].indexOf(sort) < 0) throw new Error("平台：排序方式无效。");
    if (sort === "score") {
      query.sort_by = "vote_average.desc";
      query["vote_count.gte"] = mediaType === "tv" ? 30 : 60;
    }
    if (sort === "newest") {
      query.sort_by = dateKey + ".desc";
      query[dateKey + ".lte"] = platformDate(now);
    }
  }
  var body = await platformGet("discover/" + mediaType, query);
  if (!Array.isArray(body.results)) throw new Error("平台：TMDB 列表数据格式异常。");
  return platformUnique(body.results.map(function (row) { return platformItem(row, mediaType); }));
}
async function loadCatalog(params) { return platformDiscover(params, false); }
async function loadFresh(params) { return platformDiscover(params, true); }
