var WidgetMetadata = {
  id: "rex.tiangua.drama",
  title: "甜瓜短剧",
  author: "许舟",
  version: "1.1.0",
  requiredVersion: "0.0.7",
  contentType: "shortDrama",
  description: "甜瓜 AI 短剧片库：最新上架、分类浏览、搜索与详情播放，列表带海报。自带播放源，站点为单集整片，不做分集拆分。",
  continuousPlay: false,
  detailCacheDuration: 300,
  modules: [
    {
      id: "latest",
      title: "最新上架",
      functionName: "loadLatest",
      cacheDuration: 600,
      params: [{ name: "page", title: "页码", type: "page" }],
    },
    {
      id: "category",
      title: "分类浏览",
      functionName: "loadCategory",
      cacheDuration: 600,
      params: [
        {
          name: "genre",
          title: "题材",
          type: "enumeration",
          value: "all",
          enumOptions: [
            { title: "全部", value: "all" },
            { title: "复仇", value: "fuchou" },
            { title: "甜宠", value: "tianchong" },
            { title: "修仙", value: "xiuxian" },
            { title: "豪门", value: "haomen" },
            { title: "校园", value: "xiaoyuan" },
            { title: "虐恋", value: "nuelian" },
          ],
        },
        { name: "page", title: "页码", type: "page" },
      ],
    },
    {
      id: "loadResource",
      title: "播放",
      functionName: "loadResource",
      type: "stream",
      cacheDuration: 0,
      params: [],
    },
  ],
  search: {
    id: "search",
    title: "搜索",
    functionName: "search",
    params: [
      { name: "keyword", title: "关键词", type: "input", placeholders: [{ title: "片名", value: "杀手" }] },
      { name: "page", title: "页码", type: "page" },
    ],
  },
};

var BASE = "https://tianguaai.com";
var UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function hdrs(extra) {
  var h = {
    Accept: "application/json, text/html;q=0.9,*/*;q=0.8",
    Referer: BASE + "/",
    "User-Agent": UA,
  };
  if (extra) {
    for (var k in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
    }
  }
  return h;
}

function toInt(v, dflt) {
  var n = Number(v);
  return isFinite(n) ? n : dflt;
}

function page(v) {
  var n = Number(v);
  return Number.isSafeInteger(n) && n >= 1 && n <= 500 ? n : 1;
}

// WordPress 标题会带 HTML 实体和「（全15集）」这类后缀
function cleanTitle(raw) {
  var t = String(raw == null ? "" : raw);
  t = t.replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(Number(d)); });
  return t.trim();
}

async function wpGet(path, params) {
  var res;
  try {
    res = await Widget.http.get(BASE + path, { params: params || {}, headers: hdrs() });
  } catch (e) {
    var m = /\bHTTP\s+(\d{3})\b/.exec(String((e && e.message) || ""));
    if (m && m[1] === "400") return [];
    throw new Error("甜瓜短剧：接口请求失败（" + ((e && e.message) || "网络错误") + "）");
  }
  var body = res && res.data;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { throw new Error("甜瓜短剧：接口返回格式异常"); }
  }
  if (!Array.isArray(body)) throw new Error("甜瓜短剧：接口返回格式异常");
  return body;
}

// 把带换行/多空白的简介压成单行
function squash(raw) {
  return cleanTitle(raw).replace(/\s+/g, " ").trim();
}

function toItem(row) {
  if (!row || row.id == null) return null;
  var slug = typeof row.slug === "string" ? row.slug : "";
  if (!slug) return null;
  var title = cleanTitle(row.title && row.title.rendered);
  if (!title) return null;

  var item = {
    id: String(row.id),
    type: "url",
    link: "tg:" + slug,
    title: title,
    subtitle: "",
    description: "",
    coverRatio: 0.75,
    mediaType: "other",
  };

  // 摘要里常是剧情简介，但带换行和【剧情梗概】前缀，压成单行再截断
  var ex = squash((row.excerpt && row.excerpt.rendered) || "");
  var content = squash((row.content && row.content.rendered) || "");
  ex = ex.replace(/^【[^】]*】/, "").replace(/^[《「][^》」]*[》」][：:]/, "").trim();
  if (ex) item.subtitle = ex.length > 36 ? ex.slice(0, 36) + "…" : ex;
  if (content) item.description = content;
  if (typeof row.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(row.date)) {
    item.releaseDate = row.date.slice(0, 10);
  }
  return item;
}

/* ───────────── 列表 ───────────── */

var COVER_CACHE_KEY = "cover:v1";
var COVER_TTL = 7 * 24 * 60 * 60 * 1000;
var COVER_LIMIT = 400;
var COVER_CONCURRENCY = 8;

function coverFromHtml(html) {
  if (typeof html !== "string" || !html) return "";
  var m = /poster="([^"]+)"/.exec(html);
  if (m && /^https:\/\/[^\s"]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"]*)?$/i.test(m[1])) return m[1];
  m = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i.exec(html);
  if (m && /^https:\/\//.test(m[1])) return m[1];
  return "";
}
function coverCache() {
  try {
    var saved = Widget.storage.get(COVER_CACHE_KEY);
    if (saved && typeof saved === "object" && saved.map && typeof saved.map === "object") return saved;
  } catch (e) { /* 缓存不可用时直接抓取。 */ }
  return { map: {} };
}
function coverCacheSave(cache) {
  var keys = Object.keys(cache.map);
  if (keys.length > COVER_LIMIT) {
    keys.sort(function (a, b) { return (cache.map[a].at || 0) - (cache.map[b].at || 0); });
    for (var i = 0; i < keys.length - COVER_LIMIT; i++) delete cache.map[keys[i]];
  }
  try { Widget.storage.set(COVER_CACHE_KEY, cache); } catch (e) { /* 忽略。 */ }
}
async function oneCover(slug) {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return "";
  try {
    var res = await Widget.http.get(BASE + "/d/" + slug + "/", { headers: hdrs() });
    return coverFromHtml(res && res.data);
  } catch (e) {
    return "";
  }
}
// 列表接口不带图片，逐条从作品页取 poster；并发 4，结果缓存 7 天。
async function fillCovers(items) {
  if (!items.length) return items;
  var cache = coverCache();
  var now = Date.now();
  var todo = [];
  items.forEach(function (item) {
    if (!item || item.coverUrl) return;
    var slug = String(item.link || "").replace(/^tg:/, "");
    var hit = cache.map[slug];
    if (hit && typeof hit.url === "string" && hit.url && now - (hit.at || 0) < COVER_TTL) {
      item.coverUrl = hit.url;
      item.posterPath = hit.url;
      item.backdropPaths = [hit.url];
      return;
    }
    todo.push({ slug: slug, item: item });
  });
  for (var i = 0; i < todo.length; i += COVER_CONCURRENCY) {
    var batch = todo.slice(i, i + COVER_CONCURRENCY);
    var urls = await Promise.all(batch.map(function (job) { return oneCover(job.slug); }));
    for (var j = 0; j < batch.length; j++) {
      var url = urls[j];
      if (!url) continue;
      batch[j].item.coverUrl = url;
      batch[j].item.posterPath = url;
      batch[j].item.backdropPaths = [url];
      cache.map[batch[j].slug] = { url: url, at: now };
    }
  }
  coverCacheSave(cache);
  return items;
}

async function loadLatest(params) {
  var rows = await wpGet("/wp-json/wp/v2/drama", {
    per_page: 20,
    page: page(params && params.page),
    orderby: "date",
    order: "desc",
  });
  return fillCovers(rows.map(toItem).filter(Boolean));
}

async function loadCategory(params) {
  var q = {
    per_page: 20,
    page: page(params && params.page),
    orderby: "date",
    order: "desc",
  };
  var genre = String((params && params.genre) || "all");
  if (genre !== "all" && /^[a-z0-9-]{1,32}$/.test(genre)) {
    // 题材是 drama_cat 分类法，先用 slug 查 ID；查到就带上，查不到就按全部返回
    var cats = null;
    try {
      var cres = await Widget.http.get(BASE + "/wp-json/wp/v2/drama_cat", {
        params: { slug: genre, per_page: 1 },
        headers: hdrs(),
      });
      cats = cres && cres.data;
      if (typeof cats === "string") { try { cats = JSON.parse(cats); } catch (e) { cats = null; } }
    } catch (e) { cats = null; }
    if (Array.isArray(cats) && cats.length && cats[0] && cats[0].id != null) {
      q.drama_cat = cats[0].id;
    }
  }
  if (q.drama_cat == null) delete q.drama_cat;

  var rows = await wpGet("/wp-json/wp/v2/drama", q);
  return fillCovers(rows.map(toItem).filter(Boolean));
}

async function search(params) {
  params = params || {};
  var keyword = String(params.keyword == null ? "" : params.keyword).trim();
  if (!keyword) return [];
  if (keyword.length > 100) throw new Error("甜瓜短剧：搜索关键词请勿超过 100 字。");
  var rows = await wpGet("/wp-json/wp/v2/drama", {
    search: keyword,
    per_page: 20,
    page: page(params.page),
  });
  return fillCovers(rows.map(toItem).filter(Boolean));
}

/* ───────────── 详情 ───────────── */

function pickCover(html) {
  var m = /poster="([^"]+)"/.exec(html) || /"image"\s*:\s*"([^"]+)"/.exec(html);
  if (!m) return "";
  var u = String(m[1]);
  return /^https?:\/\//.test(u) ? u : "";
}

// 详情页里 m3u8 可能出现在 <video src> 或 JSON-LD 的 contentUrl，
// 域名也不固定（play.* / vod1.* / play.xluuss.com 等），这里统一抓所有 m3u8。
function pickStream(html) {
  var urls = [];
  var re = /https?:\/\/[^\s"'<>\\]+?\.m3u8[^\s"'<>\\]*/g;
  var m;
  while ((m = re.exec(html))) {
    if (urls.indexOf(m[0]) < 0) urls.push(m[0]);
  }
  return urls;
}

function pickTags(html) {
  var m = /"genre"\s*:\s*"([^"]+)"/.exec(html);
  if (!m) return [];
  return String(m[1]).split(/[,，]/).map(function (s) { return s.trim(); })
    .filter(function (s) { return s; }).slice(0, 6);
}

async function loadDetail(link) {
  var m = /^tg:([a-z0-9-]+)$/.exec(String(link || ""));
  if (!m) throw new Error("无法识别的详情链接");
  var slug = m[1];

  var res;
  try {
    res = await Widget.http.get(BASE + "/d/" + slug + "/", { headers: hdrs() });
  } catch (e) {
    throw new Error("甜瓜短剧：详情页加载失败（" + ((e && e.message) || "网络错误") + "）");
  }
  var html = typeof res.data === "string" ? res.data : "";
  if (!html) throw new Error("甜瓜短剧：详情页为空");

  var title = cleanTitle(/<title>([^<]*)/.exec(html) ? /<title>([^<]*)/.exec(html)[1] : "");
  title = title.replace(/短剧在线观看.*$/, "").replace(/\s*-\s*剧情简介与观看入口.*$/, "").trim();

  var streams = pickStream(html);
  var tags = pickTags(html);
  var cover = pickCover(html);

  // 站点是单集整片，把主播放地址直接挂在详情上
  var item = {
    id: "tg:" + slug,
    type: "url",
    link: "tg:" + slug,
    title: title || slug,
    subtitle: tags.length ? tags.join(" / ") : "单集整片",
    description: streams.length
      ? "共 " + streams.length + " 条播放地址，默认取第一条。站点为整片单集，无分集。"
      : "未在页面中找到可播放地址，可能已下架或需要换线路。",
    mediaType: "other",
    coverRatio: 0.75,
    customHeaders: { Referer: BASE + "/" },
  };
  if (cover) {
    item.coverUrl = cover;
    item.backdropPaths = [cover];
  }
  if (tags.length) {
    item.genreItems = tags.map(function (t, i) { return { id: String(i), title: t }; });
  }
  if (streams.length) item.videoUrl = streams[0];
  return item;
}

/* ───────────── 播放 ───────────── */

async function loadResource(ctx) {
  ctx = ctx || {};
  var m = /^tg:([a-z0-9-]+)$/.exec(String(ctx.link || ""));
  if (!m) throw new Error("缺少剧集标识");
  var slug = m[1];

  var res;
  try {
    res = await Widget.http.get(BASE + "/d/" + slug + "/", { headers: hdrs() });
  } catch (e) {
    throw new Error("甜瓜短剧：获取播放地址失败（" + ((e && e.message) || "网络错误") + "）");
  }
  var html = typeof res.data === "string" ? res.data : "";
  var streams = pickStream(html);
  if (!streams.length) throw new Error("该剧暂无可用播放地址");

  // 站点给的是 master 清单（实测 1920x1080），直接交给播放器即可自动选码率。
  // 多条地址时并列成线路，便于某条失效时手动切换。
  return streams.map(function (u, i) {
    var host = "";
    var hm = /^https?:\/\/([^/]+)/.exec(u);
    if (hm) host = hm[1];
    return {
      name: streams.length > 1 ? "线路 " + (i + 1) : "默认线路",
      url: u,
      description: host ? "整片 · " + host : "整片播放",
      customHeaders: { Referer: BASE + "/" },
    };
  });
}
