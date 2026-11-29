var WidgetMetadata = {
  id: "rex.guoman.tmdb",
  title: "国漫",
  author: "许舟",
  version: "1.0.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "国漫剧集与动画电影片单，支持热门、近期首播、口碑、完结、题材年份筛选和搜索。结合 TMDB 动画类型、产地和原始语言记录筛选，可能排除外语合拍作品；不提供播放源。",
  globalParams: [{
    name: "language", title: "资料语言", type: "enumeration", value: "zh-CN",
    enumOptions: [
      { title: "简体中文", value: "zh-CN" },
      { title: "繁體中文", value: "zh-TW" },
      { title: "English", value: "en-US" }
    ]
  }],
  modules: [
    {
      id: "popular", title: "热门国漫", functionName: "loadPopular", cacheDuration: 3600,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "recent", title: "近期首播", functionName: "loadRecent", cacheDuration: 3600,
      subtitle: "最近 180 天首次播出，不代表老番最近更新",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "topRated", title: "口碑国漫", functionName: "loadTopRated", cacheDuration: 21600,
      subtitle: "至少 25 人评价，按 TMDB 评分排序",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "completed", title: "已完结", functionName: "loadCompleted", cacheDuration: 21600,
      subtitle: "采用 TMDB 剧集结束状态，不等于原著改编完结",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "movies", title: "国漫电影", functionName: "loadMovies", cacheDuration: 3600,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "discover", title: "分类筛选", functionName: "loadDiscover", cacheDuration: 3600,
      params: [
        { name: "mediaType", title: "作品类型", type: "enumeration", value: "tv", enumOptions: [
          { title: "国漫剧集", value: "tv" }, { title: "动画电影", value: "movie" }
        ] },
        { name: "tvGenre", title: "剧集题材", type: "enumeration", value: "all",
          belongTo: { paramName: "mediaType", value: ["tv"] },
          enumOptions: [
            { title: "全部", value: "all" }, { title: "动作冒险", value: "10759" },
            { title: "科幻奇幻", value: "10765" }, { title: "喜剧", value: "35" },
            { title: "少儿", value: "10762" }
          ]
        },
        { name: "movieGenre", title: "电影题材", type: "enumeration", value: "all",
          belongTo: { paramName: "mediaType", value: ["movie"] },
          enumOptions: [
            { title: "全部", value: "all" }, { title: "动作", value: "28" },
            { title: "奇幻", value: "14" }, { title: "科幻", value: "878" },
            { title: "喜剧", value: "35" }, { title: "家庭", value: "10751" }
          ]
        },
        { name: "year", title: "首播 / 上映年份", type: "input", value: "", description: "留空不限；填写四位年份，例如 2024。剧集按整部剧首次播出年份筛选。" },
        { name: "sort", title: "排序", type: "enumeration", value: "popular", enumOptions: [
          { title: "热度优先", value: "popular" }, { title: "评分优先", value: "score" },
          { title: "首播 / 上映时间最新", value: "newest" }
        ] },
        { name: "page", title: "页码", type: "page" }
      ]
    }
  ],
  search: {
    id: "search", title: "国漫搜索", functionName: "search", cacheDuration: 600,
    params: [
      { name: "keyword", title: "片名关键词", type: "input", value: "", placeholders: [
        { title: "斗破苍穹", value: "斗破苍穹" }, { title: "哪吒", value: "哪吒" }
      ] },
      { name: "mediaType", title: "搜索范围", type: "enumeration", value: "all", enumOptions: [
        { title: "剧集和电影", value: "all" }, { title: "仅剧集", value: "tv" },
        { title: "仅电影", value: "movie" }
      ] },
      { name: "page", title: "页码", type: "page" }
    ]
  }
};

// Only Rex's injected Widget API is used. TMDB details are opened natively by Rex.
function guomanPage(value) {
  if (value == null) return 1;
  var text = String(value).trim();
  var n = Number(text);
  if (!/^\d+$/.test(text) || !Number.isInteger(n) || n < 1 || n > 500) {
    throw new Error("国漫：页码须为 1–500 的整数。");
  }
  return n;
}
function guomanLanguage(value) {
  var language = value == null ? "zh-CN" : String(value);
  if (["zh-CN", "zh-TW", "en-US"].indexOf(language) < 0) {
    throw new Error("国漫：请选择有效的资料语言。");
  }
  return language;
}
function guomanDate(date) {
  function two(n) { return n < 10 ? "0" + n : String(n); }
  return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
}
function guomanOriginalLanguage(row) {
  var language = row && row.original_language;
  // Supplement (never replace) the origin check; reject common import misclassifications.
  // Missing language metadata is tolerated. This can omit foreign-language co-productions.
  return !language || ["zh", "cn", "yue", "bo", "ug", "mn"].indexOf(String(language).toLowerCase()) >= 0;
}
function guomanIsAnimation(row) {
  return !!row && row.adult !== true && guomanOriginalLanguage(row) && Array.isArray(row.genre_ids) &&
    row.genre_ids.some(function (id) { return Number(id) === 16; });
}
function guomanHasCountry(countries) {
  return Array.isArray(countries) && countries.some(function (country) {
    return (typeof country === "string" ? country : country && country.iso_3166_1) === "CN";
  });
}
function guomanCountry(row) {
  // An explicit origin-country array takes precedence over production locations.
  if (Array.isArray(row.origin_country) && row.origin_country.length) {
    return guomanHasCountry(row.origin_country);
  }
  return guomanHasCountry(row.production_countries);
}
async function guomanGet(api, params) {
  var body;
  try { body = await Widget.tmdb.get(api, { params: params || {} }); }
  catch (error) {
    var out = new Error("国漫：TMDB 请求失败，请检查 Rex 的 TMDB 连接后重试。");
    out.notFound = /(?:\bHTTP\s*404\b|^404\b|the resource you requested could not be found)/i.test(String(error && error.message || ""));
    throw out;
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.success === false) {
    var invalid = new Error("国漫：TMDB 返回无效数据，请稍后重试。");
    invalid.notFound = !!body && Number(body.status_code) === 34;
    throw invalid;
  }
  return body;
}
async function guomanResults(api, params) {
  var body = await guomanGet(api, params);
  if (!Array.isArray(body.results)) throw new Error("国漫：TMDB 列表数据格式异常。");
  return body.results;
}
function guomanItem(row, mediaType) {
  var id = Number(row && row.id);
  var title = row && (mediaType === "tv" ? row.name || row.original_name : row.title || row.original_title);
  if (!row || !Number.isSafeInteger(id) || id < 1 || typeof title !== "string" || !title.trim()) return null;
  var date = mediaType === "tv" ? row.first_air_date : row.release_date;
  var year = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 4) : "年份待补";
  var rating = row.vote_average == null ? NaN : Number(row.vote_average);
  var item = {
    id: id, type: "tmdb", mediaType: mediaType, title: title.trim(),
    subtitle: mediaType === "tv" ? "国漫剧集" : "动画电影",
    description: typeof row.overview === "string" ? row.overview : ""
  };
  if (typeof row.poster_path === "string" && /^\/[^/]/.test(row.poster_path)) item.posterPath = row.poster_path;
  if (typeof row.backdrop_path === "string" && /^\/[^/]/.test(row.backdrop_path)) item.backdropPath = row.backdrop_path;
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) item.releaseDate = date;
  if (Number.isFinite(rating) && rating >= 0 && rating <= 10) item.rating = rating;
  return item;
}
function guomanUnique(items) {
  var seen = Object.create(null);
  return items.filter(function (item) {
    if (!item) return false;
    var key = item.mediaType + ":" + item.id;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

async function guomanDiscover(params, preset) {
  params = params || {};
  var mediaType = preset === "movies" ? "movie" : preset === "discover" ? String(params.mediaType || "tv") : "tv";
  if (["tv", "movie"].indexOf(mediaType) < 0) throw new Error("国漫：作品类型无效。");
  var now = new Date();
  var query = {
    page: guomanPage(params.page), language: guomanLanguage(params.language),
    with_genres: "16", with_origin_country: "CN", include_adult: false, sort_by: "popularity.desc"
  };
  var dateKey = mediaType === "tv" ? "first_air_date" : "primary_release_date";
  query[dateKey + ".lte"] = guomanDate(now);
  if (mediaType === "tv") query.include_null_first_air_dates = false;
  if (preset === "recent") {
    var start = new Date(now.getTime());
    start.setDate(start.getDate() - 180);
    query[dateKey + ".gte"] = guomanDate(start);
    query.sort_by = dateKey + ".desc";
  }
  if (preset === "topRated") {
    query.sort_by = "vote_average.desc";
    query["vote_count.gte"] = 25;
  }
  if (preset === "completed") query.with_status = "3";
  if (preset === "discover") {
    var genre = String((mediaType === "tv" ? params.tvGenre : params.movieGenre) || "all");
    var allowed = mediaType === "tv" ? ["all", "10759", "10765", "35", "10762"] : ["all", "28", "14", "878", "35", "10751"];
    if (allowed.indexOf(genre) < 0) throw new Error("国漫：题材选项无效，请重新选择。");
    if (genre !== "all") query.with_genres = "16," + genre;
    var year = String(params.year == null ? "" : params.year).trim();
    if (year) {
      if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > now.getFullYear() + 1) {
        throw new Error("国漫：请输入 1900 至明年之间的四位年份，或留空。");
      }
      query[mediaType === "tv" ? "first_air_date_year" : "primary_release_year"] = Number(year);
    }
    var sort = String(params.sort || "popular");
    if (["popular", "score", "newest"].indexOf(sort) < 0) throw new Error("国漫：排序方式无效。");
    if (sort === "newest") query.sort_by = dateKey + ".desc";
    if (sort === "score") {
      query.sort_by = "vote_average.desc";
      query["vote_count.gte"] = mediaType === "tv" ? 25 : 50;
    }
  }
  var rows = await guomanResults("discover/" + mediaType, query);
  return guomanUnique(rows.filter(function (row) {
    if (!guomanIsAnimation(row)) return false;
    // Discover applies origin filtering server-side. Reject explicit contradictory metadata.
    return !Array.isArray(row.origin_country) || !row.origin_country.length || guomanHasCountry(row.origin_country);
  }).map(function (row) { return guomanItem(row, mediaType); }));
}
async function loadPopular(params) { return guomanDiscover(params, "popular"); }
async function loadRecent(params) { return guomanDiscover(params, "recent"); }
async function loadTopRated(params) { return guomanDiscover(params, "topRated"); }
async function loadCompleted(params) { return guomanDiscover(params, "completed"); }
async function loadMovies(params) { return guomanDiscover(params, "movies"); }
async function loadDiscover(params) { return guomanDiscover(params, "discover"); }

async function guomanSearchType(mediaType, query) {
  var rows = await guomanResults("search/" + mediaType, query);
  rows = rows.filter(guomanIsAnimation);
  // Four requests per batch at most. No cross-call global state or hidden extra pages.
  var items = [];
  for (var start = 0; start < rows.length; start += 4) {
    var batch = await Promise.all(rows.slice(start, start + 4).map(async function (row) {
      var item = guomanItem(row, mediaType);
      if (!item) return null;
      if (Array.isArray(row.origin_country) && row.origin_country.length) {
        return guomanHasCountry(row.origin_country) ? item : null;
      }
      var detail;
      try { detail = await guomanGet(mediaType + "/" + item.id, { language: query.language }); }
      catch (error) { if (error.notFound) return null; throw error; }
      if (Number(detail.id) !== item.id || !Array.isArray(detail.genres)) {
        throw new Error("国漫：TMDB 详情数据格式异常。");
      }
      if (detail.adult === true || !guomanOriginalLanguage(detail) || !detail.genres.some(function (genre) { return genre && Number(genre.id) === 16; })) return null;
      return guomanCountry(detail) ? item : null;
    }));
    items = items.concat(batch);
  }
  return guomanUnique(items);
}
async function search(params) {
  params = params || {};
  var keyword = String(params.keyword == null ? "" : params.keyword).trim();
  if (!keyword) return [];
  if (keyword.length > 200) throw new Error("国漫：搜索关键词请勿超过 200 字。");
  var mediaType = String(params.mediaType || "all");
  if (["all", "tv", "movie"].indexOf(mediaType) < 0) throw new Error("国漫：搜索范围无效。");
  var query = {
    query: keyword, page: guomanPage(params.page), language: guomanLanguage(params.language), include_adult: false
  };
  // Keep raw upstream page numbers stable. Filtering can leave sparse or empty pages.
  var items = [];
  if (mediaType === "all" || mediaType === "tv") items = await guomanSearchType("tv", query);
  if (mediaType === "all" || mediaType === "movie") items = items.concat(await guomanSearchType("movie", query));
  return guomanUnique(items);
}
