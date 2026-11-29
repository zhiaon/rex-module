var WidgetMetadata = {
  id: "rex.platform.cn.exclusive",
  title: "国内平台专属片单",
  author: "许舟",
  version: "1.0.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "按爱奇艺独播标记和哔哩哔哩独家分类浏览作品。独家口径以平台为准，仅提供片单与详情，不提供播放源。",
  modules: [
    {
      id: "iqiyiMovie", title: "爱奇艺独播电影", functionName: "loadIqiyiMovies", cacheDuration: 1800,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "iqiyiTv", title: "爱奇艺独播剧集", functionName: "loadIqiyiTv", cacheDuration: 1800,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "biliAnime", title: "哔哩哔哩独家番剧", functionName: "loadBiliAnime", cacheDuration: 1800,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "biliGuochuang", title: "哔哩哔哩独家国创", functionName: "loadBiliGuochuang", cacheDuration: 1800,
      params: [{ name: "page", title: "页码", type: "page" }]
    }
  ]
};

var CN_IQIYI_LIST = "https://pcw-api.iqiyi.com/search/recommend/list";
var CN_BILI_API = "https://api.bilibili.com/pgc/";
var CN_IQIYI_CACHE_SLOTS = 16;

function cnPage(params) {
  var text = params && params.page != null ? String(params.page).trim() : "1";
  if (!/^\d{1,3}$/.test(text) || Number(text) < 1 || Number(text) > 500) {
    throw new Error("国内平台片单：页码须为 1–500 的整数。");
  }
  return Number(text);
}

function cnId(value) {
  if (typeof value === "number" && !Number.isSafeInteger(value)) return "";
  return (typeof value === "string" || typeof value === "number") && /^[1-9]\d{0,23}$/.test(String(value)) ? String(value) : "";
}

function cnText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function cnCover(value) {
  var url = cnText(value).replace(/^(?:http:)?\/\//i, "https://");
  return /^https:\/\/(?:[a-z0-9-]+\.)+(?:iqiyipic\.com|hdslb\.com)\/[^\s\\]+$/i.test(url) ? url : "";
}

function cnItem(id, link, mediaType, title, subtitle, description, cover) {
  var item = { id: id, type: "url", link: link, mediaType: mediaType, title: title, subtitle: subtitle };
  if (description) item.description = description;
  if (cover) item.coverUrl = cover;
  return item;
}

function cnRows(rows, normalize, source) {
  if (!Array.isArray(rows)) throw new Error(source + "：片单数据格式异常。");
  var seen = Object.create(null);
  var items = [];
  for (var i = 0; i < rows.length; i++) {
    var item = rows[i] && normalize(rows[i]);
    if (item && !seen[item.id]) {
      seen[item.id] = true;
      items.push(item);
    }
  }
  return items;
}

async function cnGet(source, url, params, okCode) {
  var response;
  try {
    response = await Widget.http.get(url, { params: params, headers: { Accept: "application/json" } });
  } catch (error) {
    throw new Error(source + "：请求失败，请检查网络后重试。");
  }
  var body = response && response.data;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error(source + "：返回的数据格式异常。");
  }
  if (body.code !== okCode) {
    throw new Error(source + "：接口暂未返回成功，请稍后重试。");
  }
  return body;
}

// 仅缓存近期片单页。详情链接同时记录来源页，重启或缓存淘汰后可重查。
function cnIqiyiKey(channel, page) {
  return "iqiyi-page:" + channel + ":" + (page % CN_IQIYI_CACHE_SLOTS);
}

async function cnIqiyiList(channel, page) {
  var body = await cnGet("爱奇艺", CN_IQIYI_LIST, { channel_id: channel, data_type: 1, mode: 4, page_id: page, ret_num: 60 }, "A00000");
  var items = cnRows(body.data && body.data.list, function (row) {
    if (row.exclusive !== true && row.exclusive !== 1) return null;
    var album = cnId(row.albumId);
    var title = cnText(row.title) || cnText(row.name);
    if (!album || !title) return null;
    return cnItem("iqiyi:" + album, "iqiyi:" + channel + ":" + page + ":" + album,
      channel === 1 ? "movie" : "tv", title, "爱奇艺 · 独播", cnText(row.description), cnCover(row.imageUrl));
  }, "爱奇艺");
  try { Widget.storage.set(cnIqiyiKey(channel, page), { page: page, items: items }); } catch (error) { /* 缓存不可用时仍可重查。 */ }
  return items;
}

async function loadIqiyiMovies(params) { return cnIqiyiList(1, cnPage(params)); }
async function loadIqiyiTv(params) { return cnIqiyiList(2, cnPage(params)); }

async function cnBiliList(category, page) {
  var body = await cnGet("哔哩哔哩", CN_BILI_API + "season/index/result", {
    season_type: category, type: 1, st: category, pagesize: 20, page: page, copyright: 3
  }, 0);
  var data = body.data || body.result;
  // 越过末页时，接口只返回分页信息，不返回 list。
  if (data && data.list == null && data.has_next === 0 && typeof data.total === "number" && page > Math.ceil(data.total / 20)) return [];
  // 独家以 copyright=3 为准；其他角标可能盖住「独家」。
  return cnRows(data && data.list, function (row) {
    var season = cnId(row.season_id);
    var title = cnText(row.title);
    if (!season || !title) return null;
    return cnItem("bili:" + season, "bili:" + season, "tv", title, "哔哩哔哩 · 独家", "", cnCover(row.cover));
  }, "哔哩哔哩");
}

async function loadBiliAnime(params) { return cnBiliList(1, cnPage(params)); }
async function loadBiliGuochuang(params) { return cnBiliList(4, cnPage(params)); }

async function loadDetail(link) {
  if (typeof link !== "string") throw new Error("国内平台片单：无法识别详情链接。");
  var match = /^iqiyi:([12]):([1-9]\d{0,2}):([1-9]\d{0,23})$/.exec(link);
  if (match && Number(match[2]) <= 500) {
    var channel = Number(match[1]);
    var page = Number(match[2]);
    var saved;
    try { saved = Widget.storage.get(cnIqiyiKey(channel, page)); } catch (error) { /* 继续联网重查。 */ }
    var item = saved && saved.page === page && Array.isArray(saved.items) && saved.items.find(function (row) { return row.link === link; });
    if (item) return item;
    var items = await cnIqiyiList(channel, page);
    item = items.find(function (row) { return row.link === link; });
    if (item) return item;
    throw new Error("爱奇艺：该作品已不在原片单页，请刷新片单后重试。");
  }
  match = /^bili:([1-9]\d{0,23})$/.exec(link);
  if (match) {
    var body = await cnGet("哔哩哔哩", CN_BILI_API + "view/web/season", { season_id: match[1] }, 0);
    var data = body.result || body.data;
    var title = data && (cnText(data.title) || cnText(data.season_title));
    if (!title || cnId(data.season_id) !== match[1]) throw new Error("哔哩哔哩：未找到对应的番剧详情。");
    var detail = cnItem(link, link, "tv", title, "哔哩哔哩", cnText(data.evaluate), cnCover(data.cover));
    var score = data.rating && data.rating.score;
    if (typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 10) detail.rating = score;
    var date = data.publish && cnText(data.publish.pub_time).slice(0, 10);
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) detail.releaseDate = date;
    return detail;
  }
  throw new Error("国内平台片单：无法识别详情链接。");
}
