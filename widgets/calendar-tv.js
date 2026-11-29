var WidgetMetadata = {
  id: "rex.calendar.tv",
  title: "追剧日历",
  author: "许舟",
  version: "1.0.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "按排播看剧：今日播出、本周播出、即将开播，以及今日更新的动画。数据来自 TMDB 的当日与近期待播列表，只提供条目与内置详情，不提供播放源，也不需要任何账号或密钥。",
  globalParams: [{
    name: "language", title: "资料语言", type: "enumeration", value: "zh-CN",
    enumOptions: [
      { title: "简体中文", value: "zh-CN" },
      { title: "繁體中文", value: "zh-TW" },
      { title: "English", value: "en-US" }
    ]
  }, {
    name: "timezone", title: "时区", type: "timezone"
  }],
  modules: [
    {
      id: "today", title: "今日播出", functionName: "loadToday", cacheDuration: 900,
      subtitle: "按 TMDB 当日排播，随所在时区变化",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "week", title: "本周播出", functionName: "loadWeek", cacheDuration: 1800,
      subtitle: "TMDB 近 7 天内有新集排播的剧集",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "upcoming", title: "即将开播", functionName: "loadUpcoming", cacheDuration: 3600,
      subtitle: "未来 30 天内首播的新剧",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "animeToday", title: "今日动画", functionName: "loadAnimeToday", cacheDuration: 900,
      subtitle: "从今日排播中筛出动画，最多扫描 3 页",
      params: [
        { name: "origin", title: "产地", type: "enumeration", value: "all", enumOptions: [
          { title: "不限", value: "all" }, { title: "中国", value: "CN" },
          { title: "日本", value: "JP" }, { title: "美国", value: "US" }
        ] }
      ]
    }
  ]
};

var CAL_ORIGIN = {
  CN: "中国", JP: "日本", US: "美国", KR: "韩国", GB: "英国",
  TW: "台湾", HK: "香港", FR: "法国", CA: "加拿大", AU: "澳大利亚"
};

function calPage(value) {
  if (value == null) return 1;
  var text = String(value).trim();
  var n = Number(text);
  if (!/^\d+$/.test(text) || !Number.isInteger(n) || n < 1 || n > 500) {
    throw new Error("追剧日历：页码须为 1–500 的整数。");
  }
  return n;
}
function calLanguage(value) {
  var language = value == null ? "zh-CN" : String(value);
  if (["zh-CN", "zh-TW", "en-US"].indexOf(language) < 0) {
    throw new Error("追剧日历：请选择有效的资料语言。");
  }
  return language;
}
function calTimezone(value) {
  var zone = value == null ? "" : String(value).trim();
  if (!zone || !/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(zone)) return "Asia/Shanghai";
  return zone;
}
function calDate(date) {
  function two(n) { return n < 10 ? "0" + n : String(n); }
  return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
}
function calOriginLabel(row) {
  var list = Array.isArray(row && row.origin_country) ? row.origin_country : [];
  if (!list.length) return "";
  return CAL_ORIGIN[list[0]] || list[0];
}
function calItem(row) {
  var id = Number(row && row.id);
  var title = row && (row.name || row.original_name);
  if (!row || !Number.isSafeInteger(id) || id < 1 || typeof title !== "string" || !title.trim()) return null;
  var origin = calOriginLabel(row);
  var animation = Array.isArray(row.genre_ids) && row.genre_ids.some(function (g) { return Number(g) === 16; });
  var year = typeof row.first_air_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.first_air_date)
    ? row.first_air_date.slice(0, 4) : "";
  var tags = [];
  if (origin) tags.push(origin);
  if (animation) tags.push("动画");
  if (year) tags.push(year + " 首播");
  var rating = row.vote_average == null ? NaN : Number(row.vote_average);
  var item = {
    id: id, type: "tmdb", mediaType: "tv", title: title.trim(),
    subtitle: tags.length ? tags.join(" · ") : "剧集",
    description: typeof row.overview === "string" ? row.overview : ""
  };
  if (typeof row.poster_path === "string" && /^\/[^/]/.test(row.poster_path)) item.posterPath = row.poster_path;
  if (typeof row.backdrop_path === "string" && /^\/[^/]/.test(row.backdrop_path)) item.backdropPath = row.backdrop_path;
  if (typeof row.first_air_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.first_air_date)) item.releaseDate = row.first_air_date;
  if (Number.isFinite(rating) && rating >= 0 && rating <= 10) item.rating = rating;
  return item;
}
function calUnique(items) {
  var seen = Object.create(null);
  return items.filter(function (item) {
    if (!item) return false;
    var key = item.id;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}
async function calGet(api, params) {
  var body;
  try {
    body = await Widget.tmdb.get(api, { params: params || {} });
  } catch (error) {
    var out = new Error("追剧日历：TMDB 请求失败，请检查 Rex 的 TMDB 连接后重试。");
    out.notFound = /(?:\bHTTP\s*404\b|^404\b|the resource you requested could not be found)/i.test(String(error && error.message || ""));
    throw out;
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.success === false) {
    throw new Error("追剧日历：TMDB 返回无效数据，请稍后重试。");
  }
  if (!Array.isArray(body.results)) throw new Error("追剧日历：TMDB 列表数据格式异常。");
  return body.results;
}
async function calSchedule(api, params) {
  var rows = await calGet(api, params);
  return calUnique(rows.map(calItem));
}
async function loadToday(params) {
  params = params || {};
  return calSchedule("tv/airing_today", {
    page: calPage(params.page), language: calLanguage(params.language), timezone: calTimezone(params.timezone)
  });
}
async function loadWeek(params) {
  params = params || {};
  return calSchedule("tv/on_the_air", {
    page: calPage(params.page), language: calLanguage(params.language), timezone: calTimezone(params.timezone)
  });
}
async function loadUpcoming(params) {
  params = params || {};
  var now = new Date();
  var end = new Date(now.getTime());
  end.setDate(end.getDate() + 30);
  return calSchedule("discover/tv", {
    page: calPage(params.page), language: calLanguage(params.language),
    include_adult: false, sort_by: "first_air_date.asc",
    "first_air_date.gte": calDate(now), "first_air_date.lte": calDate(end)
  });
}
async function loadAnimeToday(params) {
  params = params || {};
  var origin = String(params.origin || "all");
  if (["all", "CN", "JP", "US"].indexOf(origin) < 0) throw new Error("追剧日历：产地选项无效。");
  var base = {
    language: calLanguage(params.language), timezone: calTimezone(params.timezone)
  };
  var pages = [1, 2, 3];
  var batches = await Promise.all(pages.map(function (page) {
    var query = { page: page, language: base.language, timezone: base.timezone };
    return calGet("tv/airing_today", query).catch(function () { return []; });
  }));
  var rows = [];
  batches.forEach(function (list) { rows = rows.concat(list); });
  return calUnique(rows.filter(function (row) {
    var animation = Array.isArray(row && row.genre_ids) &&
      row.genre_ids.some(function (g) { return Number(g) === 16; });
    if (!animation) return false;
    if (origin === "all") return true;
    return Array.isArray(row.origin_country) && row.origin_country.indexOf(origin) >= 0;
  }).map(calItem));
}
