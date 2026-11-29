var WidgetMetadata = {
  id: "rex.platform.cn.exclusive",
  title: "国内平台专属片单",
  author: "许舟",
  version: "1.1.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "浏览爱奇艺独播电影与剧集、哔哩哔哩独家番剧与国创、腾讯视频独播电影，以及优酷电视剧频道官网首屏的独播精选（单页，不分页）。独播与独家以平台标记为准，仅提供片单与详情，不提供播放源。",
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
    },
    {
      id: "qqMovie", title: "腾讯视频独播电影", functionName: "loadQqMovies", cacheDuration: 120,
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "youkuFeatured", title: "优酷独播精选（官网首屏）", functionName: "loadYoukuFeatured", cacheDuration: 600,
      params: []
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

var CN_QQ_ROOT = "https://pbaccess.video.qq.com";
var CN_QQ_ORIGIN = "https://v.qq.com";
var CN_QQ_LIST = CN_QQ_ROOT + "/trpc.multi_vector_layout.mvl_controller.MVLPageHTTPService/getMVLPage?&vversion_platform=2";
var CN_QQ_DETAIL = CN_QQ_ROOT + "/trpc.universal_backend_service.union_extra_data.UnionExtraData/FillUnionInfo?video_appid=3000010&vversion_platform=2&vversion_name=8.2.95";
var CN_QQ_CACHE_KEY = "qq-movie-characteristic-5:v1";
var CN_QQ_CACHE_TTL = 5 * 60 * 1000;
var CN_QQ_CACHE_PAGES = 12;
var CN_QQ_BACKFILL = 3;

function cnQqObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cnQqCid(value) {
  return typeof value === "string" && value.length === 15 && !/[^a-z0-9]/.test(value) ? value : "";
}

function cnQqCover(value) {
  var url = cnText(value).replace(/^(?:http:)?\/\//i, "https://");
  return /^https:\/\/(?:vcover-vt-pic\.)?puui\.qpic\.cn\/[^\s\\]+$/i.test(url) ? url : "";
}

async function cnQqPost(url, data, referer) {
  var response;
  try {
    response = await Widget.http.request({ url: url, method: "POST", timeout: 8, allow_redirects: false, data: data,
      headers: { Accept: "application/json", "Content-Type": "application/json", Origin: CN_QQ_ORIGIN, Referer: referer } });
  } catch (error) {
    throw new Error("腾讯视频：请求失败，请检查网络后重试。");
  }
  if (!response || !Number.isInteger(response.statusCode) || response.statusCode < 200 || response.statusCode > 299) {
    throw new Error("腾讯视频：HTTP 响应状态异常。");
  }
  var body = response.data;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (error) { throw new Error("腾讯视频：响应不是有效 JSON。"); }
  }
  if (!cnQqObject(body) || !Number.isInteger(body.ret)) throw new Error("腾讯视频：响应数据格式异常。");
  if (body.ret !== 0) throw new Error("腾讯视频：接口返回错误（" + body.ret + "），请刷新后重试。");
  if (!cnQqObject(body.data)) throw new Error("腾讯视频：响应缺少数据。");
  return body.data;
}

function cnQqCursor(value) {
  if (!cnQqObject(value) || typeof value.page_index !== "string" || !/^[1-9]\d{0,8}$/.test(value.page_index) ||
      typeof value.sdk_page_ctx !== "string" || !value.sdk_page_ctx.trim()) return false;
  var keys = Object.keys(value);
  return keys.length <= 32 && keys.every(function (key) {
    return /^[_a-zA-Z0-9]{1,96}$/.test(key) && key !== "__proto__" && key !== "constructor" && key !== "prototype" &&
      typeof value[key] === "string" && value[key].length <= 2048;
  });
}

function cnQqExclusive(label) {
  if (typeof label !== "string" || label.length > 4096) return false;
  var marks;
  try { marks = JSON.parse(label); } catch (error) { return false; }
  return cnQqObject(marks) && Object.keys(marks).some(function (key) {
    var info = marks[key] && marks[key].info;
    return cnQqObject(info) && info.id === "15" && info.text === "独播";
  });
}

async function cnQqFetchPage(cursor) {
  var body = { page_params: { page_type: "operation", page_id: "channel_list", channel_id: "100173", filter_params: "characteristic=5" } };
  if (cursor) body.page_context = cursor;
  var d = await cnQqPost(CN_QQ_LIST, body, CN_QQ_ORIGIN + "/tv-series-list/v-index.html");
  var cards = d.modules && d.modules.normal && d.modules.normal.cards;
  if (typeof d.has_next_page !== "boolean" || !Array.isArray(cards) || !cards.length) {
    throw new Error("腾讯视频：片单数据格式异常。");
  }
  var rows = [];
  var found = false;
  for (var i = 0; i < cards.length; i++) {
    if (!cards[i] || cards[i].type !== "searchlist_card") continue;
    var children = cards[i].children_list;
    if (!cnQqObject(children)) throw new Error("腾讯视频：片单缺少卡片数据。");
    found = true;
    // 官网的合法空末页可只有筛选与导航卡，没有 poster_card。
    if (!Object.prototype.hasOwnProperty.call(children, "poster_card") && d.has_next_page === false &&
        children.filter_card && Array.isArray(children.filter_card.cards) && children.nav_card && Array.isArray(children.nav_card.cards)) continue;
    var poster = children.poster_card && children.poster_card.cards;
    if (!Array.isArray(poster)) throw new Error("腾讯视频：片单缺少海报卡片数据。");
    rows = rows.concat(poster);
  }
  if (!found || rows.length > 64) throw new Error("腾讯视频：片单卡片结构异常。");
  if (d.has_next_page && (!cnQqCursor(d.page_context) || (cursor && Number(d.page_context.page_index) <= Number(cursor.page_index)))) {
    throw new Error("腾讯视频：分页游标无效，请从第一页刷新。");
  }
  var items = cnRows(rows, function (row) {
    var p = row.params;
    if (row.type !== "searchlist_poster_card" || !cnQqObject(p) || p.item_type !== "2" || p.type !== "1" || !cnQqExclusive(p.latest_mark_label)) return null;
    var cid = cnQqCid(p.cid);
    var title = cnText(p.title);
    if (!cid || !title) return null;
    var link = "qq:" + cid;
    return cnItem(link, link, "movie", title, "腾讯视频 · 独播", cnText(p.second_title), cnQqCover(p.new_pic_vt));
  }, "腾讯视频");
  if (d.has_next_page && !items.length) throw new Error("腾讯视频：此页无可确认独播的电影，但目录尚未结束，请刷新后重试。");
  return { items: items, next: d.has_next_page ? d.page_context : null };
}

// One bounded snapshot with a fixed lifetime: never extend the life of old cursors by paging.
function cnQqLoadCache(now) {
  try {
    var saved = Widget.storage.get(CN_QQ_CACHE_KEY);
    if (cnQqObject(saved) && Number.isFinite(saved.started) && saved.started <= now && now - saved.started < CN_QQ_CACHE_TTL &&
        Array.isArray(saved.pages) && saved.pages.length <= CN_QQ_CACHE_PAGES) {
      return { started: saved.started, pages: saved.pages.filter(function (p) {
        return cnQqObject(p) && Number.isInteger(p.page) && p.page >= 1 && p.page <= 500 &&
          Array.isArray(p.items) && p.items.length <= 64 && (p.next === null || cnQqCursor(p.next));
      }) };
    }
  } catch (error) { /* Storage is optional for the first few pages. */ }
  return { started: now, pages: [] };
}

function cnQqSaveCache(cache) {
  try {
    // The module response is a separate copy even on hosts whose storage retains references.
    Widget.storage.set(CN_QQ_CACHE_KEY, JSON.parse(JSON.stringify(cache)));
  } catch (error) { /* The current invocation may still complete its bounded fetch. */ }
}

function cnQqCopyItems(items) {
  return items.map(function (item) { return Object.assign({}, item); });
}

async function loadQqMovies(params) {
  var target = cnPage(params);
  var now = Date.now();
  var cache = cnQqLoadCache(now);
  var predecessor;
  for (var i = 0; i < cache.pages.length; i++) {
    var saved = cache.pages[i];
    if (saved.page === target) return cnQqCopyItems(saved.items);
    if (saved.page < target) {
      if (saved.next === null) return [];
      if (!predecessor || saved.page > predecessor.page) predecessor = saved;
    }
  }
  var start = predecessor ? predecessor.page + 1 : 1;
  if (target - start >= CN_QQ_BACKFILL) throw new Error("腾讯视频：缺少近期分页游标，请从第一页顺序加载。");
  if (!predecessor) cache = { started: now, pages: [] };
  var cursor = predecessor ? predecessor.next : null;
  for (var page = start; page <= target; page++) {
    var result = await cnQqFetchPage(cursor);
    cache.pages = cache.pages.filter(function (p) { return p.page < page; });
    var seen = Object.create(null);
    cache.pages.forEach(function (p) { p.items.forEach(function (item) { seen[item.id] = true; }); });
    result.items = result.items.filter(function (item) { return !seen[item.id]; });
    if (result.next && !result.items.length) throw new Error("腾讯视频：此页电影与已加载页面重复，请从第一页刷新。");
    cache.pages.push({ page: page, items: result.items, next: result.next });
    if (cache.pages.length > CN_QQ_CACHE_PAGES) cache.pages.shift();
    cnQqSaveCache(cache);
    if (page === target) return cnQqCopyItems(result.items);
    if (result.next === null) return [];
    cursor = result.next;
  }
  throw new Error("腾讯视频：未能取得请求的页码。");
}

async function cnQqDetail(cid) {
  var data = await cnQqPost(CN_QQ_DETAIL, { cids: [cid], appid: "10001" }, CN_QQ_ORIGIN + "/");
  var covers = data.cover_infos;
  var c = cnQqObject(covers) && Object.prototype.hasOwnProperty.call(covers, cid) && covers[cid];
  var title = c && cnText(c.title);
  // Tencent currently leaves the internal cover_id empty. If populated it must match the requested key.
  if (!cnQqObject(c) || !title || c.type !== "1" || (c.cover_id != null && c.cover_id !== "" && c.cover_id !== cid)) {
    throw new Error("腾讯视频：未找到对应的电影详情。");
  }
  var link = "qq:" + cid;
  return cnItem(link, link, "movie", title, "腾讯视频", cnText(c.description) || cnText(c.second_title), cnQqCover(c.new_pic_vt));
}

var CN_YOUKU_SOURCE = "https://www.youku.com/ku/webtv";
var CN_YOUKU_CACHE = "youku-featured-webtv:v1";
var CN_YOUKU_TTL = 10 * 60 * 1000;
var CN_YOUKU_LIMIT = 128;

function cnYoukuCover(value) {
  var url = cnText(value).replace(/^(?:http:)?\/\//i, "https://").split(/[?#]/, 1)[0];
  return /^https:\/\/(?:liangcang-material\.alicdn\.com|m\.ykimg\.com)\/[a-z0-9_./%+@~=-]{1,500}$/i.test(url) ? url : "";
}

function cnYoukuCards(html) {
  if (typeof html !== "string" || !html || html.length > 4000000) throw new Error("优酷：官网首屏 HTML 响应异常。");
  var $ = Widget.html.load(html);
  var invalid = "优酷：未收到可识别的电视剧频道首屏，可能为验证页或官网结构已更新。";
  if ($("title").text().indexOf("电视剧频道") === -1) throw new Error(invalid);
  var seen = Object.create(null);
  var items = [];
  var found = false;
  $("a[href*='v.youku.com/video?s=']").each(function (_, el) {
    var card = $(el);
    var show = /^(?:https:)?\/\/v\.youku\.com\/video\?s=([a-f0-9]{20})(?:&[^\s#]*)?$/.exec((card.attr("href") || "").trim());
    var titles = card.find("[class^='pack_title_']");
    var image = card.find("img[class^='pack_img_']");
    if (!show || titles.length !== 1 || image.length !== 1) return;
    var title = cnText(titles.text());
    if (!title || title.length > 200) return;
    found = true;
    if (seen[show[1]] || items.length >= CN_YOUKU_LIMIT) return;
    var marked = card.find("[class^='pack_mark_'] > span").toArray().some(function (node) {
      return cnText($(node).text()) === "独播";
    });
    if (!marked) return;
    var cover = cnYoukuCover(image.attr("src")) || cnYoukuCover(image.attr("data-src"));
    var status = cnText(card.find("[class^='lb_texts_wrap_'] > span").first().text());
    var link = "youku:" + show[1];
    items.push(cnItem(link, link, "tv", title, "优酷 · 独播", status.length <= 64 ? status : "", cover));
    seen[show[1]] = true;
  });
  if (!found) throw new Error(invalid);
  return items;
}

async function loadYoukuFeatured() {
  var response;
  try {
    response = await Widget.http.request({ url: CN_YOUKU_SOURCE, method: "GET", timeout: 12, decodable: false,
      allow_redirects: false, headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0" } });
  } catch (error) {
    throw new Error("优酷：无法读取官网电视剧频道，请检查网络或稍后重试。");
  }
  if (!response || response.statusCode !== 200) throw new Error("优酷：官网电视剧频道未返回正常 HTTP 响应。");
  var items = cnYoukuCards(response.data);
  // 详情缓存只保存展示字段，不保存原始 HTML 或跟踪参数。
  try { Widget.storage.set(CN_YOUKU_CACHE, { at: Date.now(), items: items.map(function (item) { return Object.assign({}, item); }) }); }
  catch (error) { /* 详情仍可重新读取官网首屏。 */ }
  return items;
}

async function cnYoukuDetail(link) {
  if (link.length !== 26 || !/^youku:[a-f0-9]{20}$/.test(link)) throw new Error("优酷：无法识别作品链接。");
  var saved;
  try { saved = Widget.storage.get(CN_YOUKU_CACHE); } catch (error) { /* 继续读取官网首屏。 */ }
  var now = Date.now();
  if (saved && Number.isFinite(saved.at) && saved.at <= now && now - saved.at < CN_YOUKU_TTL &&
      Array.isArray(saved.items) && saved.items.length <= CN_YOUKU_LIMIT) {
    var cached = saved.items.find(function (item) { return item && item.id === link && item.link === link; });
    if (cached) return Object.assign({}, cached);
  }
  var items = await loadYoukuFeatured();
  var item = items.find(function (row) { return row.id === link; });
  if (item) return item;
  throw new Error("优酷：该作品已不在官网首屏独播精选，请刷新片单。");
}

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
  if (link.slice(0, 3) === "qq:" && cnQqCid(link.slice(3))) return cnQqDetail(link.slice(3));
  if (link.slice(0, 6) === "youku:") return cnYoukuDetail(link);
  throw new Error("国内平台片单：无法识别详情链接。");
}
