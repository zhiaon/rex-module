var WidgetMetadata = {
  id: "rex.anime.jp",
  title: "二次元日漫",
  author: "许舟",
  version: "1.0.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "日本动画剧集与动画电影片单，含热门、本季新番、高分、剧场版与题材年份筛选，并支持按片名搜索。数据来自 TMDB，只提供条目与内置详情，不提供播放源。",
  globalParams: [{
    name: "language", title: "资料语言", type: "enumeration", value: "zh-CN",
    enumOptions: [
      { title: "简体中文", value: "zh-CN" },
      { title: "繁體中文", value: "zh-TW" },
      { title: "日本語", value: "ja-JP" }
    ]
  }],
  modules: [
    {
      id: "popular", title: "热门日漫", functionName: "loadPopular", cacheDuration: 3600,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "season", title: "本季新番", functionName: "loadSeason", cacheDuration: 1800,
      subtitle: "最近 90 天首播的日本动画剧集",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "topRated", title: "高分日漫", functionName: "loadTopRated", cacheDuration: 21600,
      subtitle: "至少 50 人评价，按 TMDB 评分排序",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "movies", title: "剧场版", functionName: "loadMovies", cacheDuration: 7200,
      subtitle: "日本动画电影，按热度排序",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "discover", title: "题材筛选", functionName: "loadDiscover", cacheDuration: 3600,
      params: [
        { name: "mediaType", title: "作品类型", type: "enumeration", value: "tv", enumOptions: [
          { title: "剧集", value: "tv" }, { title: "剧场版", value: "movie" }
        ] },
        { name: "tvGenre", title: "剧集题材", type: "enumeration", value: "all",
          belongTo: { paramName: "mediaType", value: ["tv"] },
          enumOptions: [
            { title: "全部", value: "all" }, { title: "热血动作", value: "10759" },
            { title: "科幻奇幻", value: "10765" }, { title: "日常喜剧", value: "35" },
            { title: "剧情", value: "18" }, { title: "悬疑", value: "9648" },
            { title: "恋爱", value: "10749" }
          ]
        },
        { name: "movieGenre", title: "电影题材", type: "enumeration", value: "all",
          belongTo: { paramName: "mediaType", value: ["movie"] },
          enumOptions: [
            { title: "全部", value: "all" }, { title: "动作", value: "28" },
            { title: "冒险", value: "12" }, { title: "奇幻", value: "14" },
            { title: "科幻", value: "878" }, { title: "剧情", value: "18" },
            { title: "家庭", value: "10751" }
          ]
        },
        { name: "year", title: "首播 / 上映年份", type: "input", value: "", description: "留空不限；填四位年份，例如 2024。" },
        { name: "sort", title: "排序", type: "enumeration", value: "popular", enumOptions: [
          { title: "热度优先", value: "popular" }, { title: "评分优先", value: "score" },
          { title: "时间最新", value: "newest" }
        ] },
        { name: "page", title: "页码", type: "page" }
      ]
    }
  ],
  search: {
    id: "search", title: "日漫搜索", functionName: "search", cacheDuration: 600,
    params: [
      { name: "keyword", title: "片名关键词", type: "input", value: "", placeholders: [
        { title: "鬼灭之刃", value: "鬼灭之刃" }, { title: "你的名字", value: "你的名字" }
      ] },
      { name: "mediaType", title: "搜索范围", type: "enumeration", value: "all", enumOptions: [
        { title: "剧集和剧场版", value: "all" }, { title: "仅剧集", value: "tv" },
        { title: "仅剧场版", value: "movie" }
      ] },
      { name: "page", title: "页码", type: "page" }
    ]
  }
};

function animePage(value) {
  if (value == null) return 1;
  var text = String(value).trim();
  var n = Number(text);
  if (!/^\d+$/.test(text) || !Number.isInteger(n) || n < 1 || n > 500) {
    throw new Error("日漫：页码须为 1–500 的整数。");
  }
  return n;
}
function animeLanguage(value) {
  var language = value == null ? "zh-CN" : String(value);
  if (["zh-CN", "zh-TW", "ja-JP"].indexOf(language) < 0) {
    throw new Error("日漫：请选择有效的资料语言。");
  }
  return language;
}
function animeDate(date) {
  function two(n) { return n < 10 ? "0" + n : String(n); }
  return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
}
function animeIsAnimation(row) {
  return !!row && row.adult !== true && Array.isArray(row.genre_ids) &&
    row.genre_ids.some(function (id) { return Number(id) === 16; });
}
function animeIsJapan(countries) {
  return Array.isArray(countries) && countries.some(function (country) {
    var code = typeof country === "string" ? country : country && country.iso_3166_1;
    return code === "JP";
  });
}
async function animeGet(api, params) {
  var body;
  try {
    body = await Widget.tmdb.get(api, { params: params || {} });
  } catch (error) {
    var out = new Error("日漫：TMDB 请求失败，请检查 Rex 的 TMDB 连接后重试。");
    out.notFound = /(?:\bHTTP\s*404\b|^404\b|the resource you requested could not be found)/i.test(String(error && error.message || ""));
    throw out;
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.success === false) {
    var invalid = new Error("日漫：TMDB 返回无效数据，请稍后重试。");
    invalid.notFound = !!body && Number(body.status_code) === 34;
    throw invalid;
  }
  return body;
}
async function animeResults(api, params) {
  var body = await animeGet(api, params);
  if (!Array.isArray(body.results)) throw new Error("日漫：TMDB 列表数据格式异常。");
  return body.results;
}
function animeItem(row, mediaType) {
  var id = Number(row && row.id);
  var title = row && (mediaType === "tv" ? row.name || row.original_name : row.title || row.original_title);
  if (!row || !Number.isSafeInteger(id) || id < 1 || typeof title !== "string" || !title.trim()) return null;
  var date = mediaType === "tv" ? row.first_air_date : row.release_date;
  var rating = row.vote_average == null ? NaN : Number(row.vote_average);
  var item = {
    id: id, type: "tmdb", mediaType: mediaType, title: title.trim(),
    subtitle: mediaType === "tv" ? "日本动画剧集" : "动画电影",
    description: typeof row.overview === "string" ? row.overview : ""
  };
  if (typeof row.poster_path === "string" && /^\/[^/]/.test(row.poster_path)) item.posterPath = row.poster_path;
  if (typeof row.backdrop_path === "string" && /^\/[^/]/.test(row.backdrop_path)) item.backdropPath = row.backdrop_path;
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) item.releaseDate = date;
  if (Number.isFinite(rating) && rating >= 0 && rating <= 10) item.rating = rating;
  return item;
}
function animeUnique(items) {
  var seen = Object.create(null);
  return items.filter(function (item) {
    if (!item) return false;
    var key = item.mediaType + ":" + item.id;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}
async function animeDiscover(params, preset) {
  params = params || {};
  var mediaType = preset === "movies" ? "movie" : preset === "discover" ? String(params.mediaType || "tv") : "tv";
  if (["tv", "movie"].indexOf(mediaType) < 0) throw new Error("日漫：作品类型无效。");
  var now = new Date();
  var dateKey = mediaType === "tv" ? "first_air_date" : "primary_release_date";
  var query = {
    page: animePage(params.page), language: animeLanguage(params.language),
    with_genres: "16", with_origin_country: "JP", include_adult: false,
    sort_by: "popularity.desc"
  };
  query[dateKey + ".lte"] = animeDate(now);
  if (mediaType === "tv") query.include_null_first_air_dates = false;
  if (preset === "season") {
    var start = new Date(now.getTime());
    start.setDate(start.getDate() - 90);
    query[dateKey + ".gte"] = animeDate(start);
    query.sort_by = dateKey + ".desc";
  }
  if (preset === "topRated") {
    query.sort_by = "vote_average.desc";
    query["vote_count.gte"] = 50;
  }
  if (preset === "discover") {
    var genre = String((mediaType === "tv" ? params.tvGenre : params.movieGenre) || "all");
    var allowedTv = ["all", "10759", "10765", "35", "18", "9648", "10749"];
    var allowedMovie = ["all", "28", "12", "14", "878", "18", "10751"];
    var allowed = mediaType === "tv" ? allowedTv : allowedMovie;
    if (allowed.indexOf(genre) < 0) throw new Error("日漫：题材选项无效，请重新选择。");
    if (genre !== "all") query.with_genres = "16," + genre;
    var year = String(params.year == null ? "" : params.year).trim();
    if (year) {
      if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > now.getFullYear() + 1) {
        throw new Error("日漫：请输入 1900 至明年之间的四位年份，或留空。");
      }
      query[mediaType === "tv" ? "first_air_date_year" : "primary_release_year"] = Number(year);
    }
    var sort = String(params.sort || "popular");
    if (["popular", "score", "newest"].indexOf(sort) < 0) throw new Error("日漫：排序方式无效。");
    if (sort === "score") {
      query.sort_by = "vote_average.desc";
      query["vote_count.gte"] = mediaType === "tv" ? 50 : 100;
    }
    if (sort === "newest") query.sort_by = dateKey + ".desc";
  }
  var rows = await animeResults("discover/" + mediaType, query);
  return animeUnique(rows.filter(function (row) {
    if (!animeIsAnimation(row)) return false;
    return !Array.isArray(row.origin_country) || !row.origin_country.length || animeIsJapan(row.origin_country);
  }).map(function (row) { return animeItem(row, mediaType); }));
}
async function loadPopular(params) { return animeDiscover(params, "popular"); }
async function loadSeason(params) { return animeDiscover(params, "season"); }
async function loadTopRated(params) { return animeDiscover(params, "topRated"); }
async function loadMovies(params) { return animeDiscover(params, "movies"); }
async function loadDiscover(params) { return animeDiscover(params, "discover"); }

async function animeSearchType(mediaType, query) {
  var rows = await animeResults("search/" + mediaType, query);
  rows = rows.filter(animeIsAnimation);
  var items = [];
  for (var start = 0; start < rows.length; start += 4) {
    var batch = await Promise.all(rows.slice(start, start + 4).map(async function (row) {
      var item = animeItem(row, mediaType);
      if (!item || item.id < 1) return null;
      if (Array.isArray(row.origin_country) && row.origin_country.length) {
        return animeIsJapan(row.origin_country) ? item : null;
      }
      var detail;
      try {
        detail = await animeGet(mediaType + "/" + item.id, { language: query.language });
      } catch (error) {
        if (error.notFound) return null;
        throw error;
      }
      if (Number(detail.id) !== item.id || !Array.isArray(detail.genres)) {
        throw new Error("日漫：TMDB 详情数据格式异常。");
      }
      var animation = detail.genres.some(function (genre) { return genre && Number(genre.id) === 16; });
      if (detail.adult === true || !animation) return null;
      var japan = Array.isArray(detail.origin_country) && detail.origin_country.length
        ? animeIsJapan(detail.origin_country)
        : animeIsJapan(detail.production_countries);
      return japan ? item : null;
    }));
    items = items.concat(batch);
  }
  return animeUnique(items);
}
async function search(params) {
  params = params || {};
  var keyword = String(params.keyword == null ? "" : params.keyword).trim();
  if (!keyword) return [];
  if (keyword.length > 200) throw new Error("日漫：搜索关键词请勿超过 200 字。");
  var mediaType = String(params.mediaType || "all");
  if (["all", "tv", "movie"].indexOf(mediaType) < 0) throw new Error("日漫：搜索范围无效。");
  var query = {
    query: keyword, page: animePage(params.page),
    language: animeLanguage(params.language), include_adult: false
  };
  var items = [];
  if (mediaType === "all" || mediaType === "tv") items = await animeSearchType("tv", query);
  if (mediaType === "all" || mediaType === "movie") items = items.concat(await animeSearchType("movie", query));
  return animeUnique(items);
}
