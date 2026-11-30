// 91 Rex 模块 —— 站点名与路径一律十六进制常量，运行时还原
// 生成：python3 /var/minis/shared/tools/tohex.py "值"

var WidgetMetadata = {
  id: "rex.91.browse",
  title: "91",
  version: "1.1.0",
  requiredVersion: "0.0.7",
  description: "十二个分类入口加关键词搜索，标题自动译中文，支持详情与直接播放。",
  author: "许舟",
  contentType: "video",
  detailCacheDuration: 300,
  modules: [
    { id: "latest", title: "最新上传", functionName: "loadList",
      params: [{ name: "page", title: "页码", type: "page" }] },
    { id: "hot", title: "热门", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "hot" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "top", title: "本周最佳", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "top" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "top_last", title: "上周最佳", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "top:last" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "favor", title: "最爱收藏", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "tf" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "most_fav", title: "收藏最多", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "mf" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "hd", title: "高清热门", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "hd" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "featured", title: "精华推荐", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "rf" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "long10", title: "长片 10 分钟+", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "long" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "long20", title: "长片 20 分钟+", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "longer" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "discussed", title: "热议", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "md" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "original", title: "原创", functionName: "loadCategory",
      params: [
        { name: "category", title: "分类", type: "constant", value: "ori" },
        { name: "page", title: "页码", type: "page" }
      ] },
    { id: "loadResource", title: "播放", functionName: "loadResource", type: "stream" }
  ],
  search: { id: "search", title: "搜索", functionName: "search",
    params: [
      { name: "sort", title: "排序", type: "enumeration",
        enumOptions: [
          { title: "默认", value: "" },
          { title: "最多收藏", value: "favorite" },
          { title: "最多评论", value: "comment" },
          { title: "最长时长", value: "duration" }
        ] },
      { name: "minDuration", title: "最短时长", type: "enumeration",
        enumOptions: [
          { title: "不限", value: "0" },
          { title: "5 分钟以上", value: "5" },
          { title: "10 分钟以上", value: "10" },
          { title: "20 分钟以上", value: "20" }
        ] },
      { name: "page", title: "页码", type: "page" }
    ] }
};

function fromHex(h) {
  if (!h) return "";
  var out = "", buf = [];
  for (var i = 0; i < h.length; i += 2) {
    var c = parseInt(h.substr(i, 2), 16);
    if (c < 0x80) {
      if (buf.length) {
        out += decodeURIComponent(buf.map(function (b) { return "%" + ("0" + b.toString(16)).slice(-2); }).join(""));
        buf = [];
      }
      out += String.fromCharCode(c);
    } else {
      buf.push(c);
    }
  }
  if (buf.length) {
    out += decodeURIComponent(buf.map(function (b) { return "%" + ("0" + b.toString(16)).slice(-2); }).join(""));
  }
  return out;
}

var _HX = {
  host: "3931706f726e2e636f6d",
  reader: "722e6a696e612e6169",
  vphp: "762e706870",
  vv: "766965775f766964656f2e706870",
  sr: "7365617263685f726573756c742e706870",
  sten: "737472656e636f646532",
  trhost: "7472616e736c6174652e676f6f676c65617069732e636f6d",
  trpath: "7472616e736c6174655f612f73696e676c65"
};

var HOST = fromHex(_HX.host);
var READER = fromHex(_HX.reader);
var P_VPHP = fromHex(_HX.vphp);
var P_VIDEO = fromHex(_HX.vv);
var P_SEARCH = fromHex(_HX.sr);
var K_STEN = fromHex(_HX.sten);

var BASE = "https://" + HOST + "/";
var TR_HOST = fromHex(_HX.trhost);
var TR_PATH = fromHex(_HX.trpath);

// ── 网络层：直连优先，失败改走阅读代理；c 签名随列表刷新并落存储 ──

var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
var SIG_KEY = "s1_sig_v1";
var SIG_TTL = 1800;

function sigGet() {
  try {
    var o = Widget.storage.get(SIG_KEY);
    if (o && o.c && (Date.now() - (o.t || 0)) < SIG_TTL * 1000) return o.c;
  } catch (e) {}
  return "";
}

function sigSet(c) {
  if (!c) return;
  try { Widget.storage.set(SIG_KEY, { c: c, t: Date.now() }); } catch (e) {}
}

function pickSig(html) {
  var m = /[?&]c=([A-Za-z0-9_-]{20,})/.exec(html);
  return m ? m[1] : "";
}

async function rawFetch(url, useReader) {
  if (useReader) {
    return Widget.http.get("https://" + READER + "/" + url, {
      headers: { "x-return-format": "html", "Accept": "text/html,*/*" }
    });
  }
  return Widget.http.get(url, {
    headers: {
      "User-Agent": UA,
      "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9"
    }
  });
}

async function getHtml(url) {
  var err;
  for (var attempt = 0; attempt < 3; attempt++) {
    for (var mode = 0; mode < 2; mode++) {
      try {
        var r = await rawFetch(url, mode === 1);
        var body = r && r.data;
        if (typeof body !== "string") body = JSON.stringify(body || "");
        if (body.length > 3000 && body.indexOf("Just a moment") < 0) {
          var s = pickSig(body);
          if (s) sigSet(s);
          return body;
        }
        err = new Error("challenge or empty page");
      } catch (e) {
        err = e;
      }
    }
  }
  throw new Error("站点暂时取不到数据，请稍后重试");
}

function abs(path) {
  if (/^https?:/.test(path)) return path;
  return BASE + String(path).replace(/^\/+/, "");
}

function withSig(url) {
  var c = sigGet();
  if (!c) return url;
  return url + (url.indexOf("?") < 0 ? "?" : "&") + "c=" + c;
}

// ── 翻译层：标题统一转中文，带本地缓存，失败保留原文 ──

var ZH_KEY = "s1_zh_v1";
var ZH_LIMIT = 600;

function zhLoad() {
  try { var o = Widget.storage.get(ZH_KEY); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; }
}

function zhSave(map) {
  try { Widget.storage.set(ZH_KEY, map); } catch (e) {}
}

async function translateRaw(text) {
  if (!text) return "";
  var url = "https://" + TR_HOST + "/" + TR_PATH +
    "?client=gtx&sl=auto&tl=zh-CN&dt=t&q=" + encodeURIComponent(text);
  var r = await Widget.http.get(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  var d = r && r.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { return ""; } }
  if (!d || !d[0] || !d[0].length) return "";
  var out = "";
  for (var i = 0; i < d[0].length; i++) {
    if (d[0][i] && d[0][i][0]) out += d[0][i][0];
  }
  return out.trim();
}

// 缩略语修正：机器翻译常把术语当政治组织，按整词替换回正确含义
var GLOSS = [
  [/(^|[^A-Za-z])MILF([^A-Za-z]|$)/gi, "$1熟女$2"],
  [/(^|[^A-Za-z])POV([^A-Za-z]|$)/gi, "$1第一视角$2"],
  [/(^|[^A-Za-z])HD([^A-Za-z]|$)/gi, "$1高清$2"],
  [/(^|[^A-Za-z])BDSM([^A-Za-z]|$)/gi, "$1调教$2"],
  [/(^|[^A-Za-z])BBC([^A-Za-z]|$)/gi, "$1粗大$2"],
  [/(^|[^A-Za-z])DP([^A-Za-z]|$)/gi, "$1双插$2"],
  [/摩洛伊斯兰解放阵线/g, "熟女"],
  [/洗奶/g, "奶浴"]
];

function glossFix(src, zh) {
  if (!zh) return zh;
  var out = zh;
  for (var i = 0; i < GLOSS.length; i++) out = out.replace(GLOSS[i][0], GLOSS[i][1]);
  // 原文是纯缩略语时，直接给对应中文
  var key = String(src || "").trim().toUpperCase();
  for (var j = 0; j < GLOSS.length; j++) {
    var m = GLOSS[j][0].source.match(/[A-Za-z]+/);
    if (m && key === m[0].toUpperCase() && GLOSS[j][2]) return GLOSS[j][2];
  }
  return out;
}

// 批量：换行分隔一次请求，行数对不上就逐条补
async function translateMany(titles) {
  var map = zhLoad();
  var out = titles.slice();
  var todo = [], idx = [];
  for (var i = 0; i < titles.length; i++) {
    var t = String(titles[i] || "").trim();
    if (!t) continue;
    if (map[t]) { out[i] = map[t]; continue; }
    if (/[\u4e00-\u9fff]/.test(t)) { map[t] = t; out[i] = t; continue; }
    todo.push(t); idx.push(i);
  }
  if (!todo.length) { zhSave(map); return out; }

  var chunk = [], chunkIdx = [], len = 0;
  var flush = async function () {
    if (!chunk.length) return;
    var joined = chunk.join("\n");
    var res = "";
    try { res = await translateRaw(joined); } catch (e) { res = ""; }
    var lines = res ? res.split("\n").filter(function (x) { return x.trim() !== ""; }) : [];
    if (lines.length === chunk.length) {
      for (var k = 0; k < chunk.length; k++) {
        var zh = lines[k].trim();
        if (zh) { zh = glossFix(chunk[k], zh); map[chunk[k]] = zh; out[chunkIdx[k]] = zh; }
      }
    } else {
      for (var k2 = 0; k2 < chunk.length; k2++) {
        var one = "";
        try { one = await translateRaw(chunk[k2]); } catch (e2) { one = ""; }
        if (one) { one = glossFix(chunk[k2], one); map[chunk[k2]] = one; out[chunkIdx[k2]] = one; }
      }
    }
    chunk = []; chunkIdx = []; len = 0;
  };

  for (var j = 0; j < todo.length; j++) {
    chunk.push(todo[j]); chunkIdx.push(idx[j]);
    len += todo[j].length + 1;
    if (len > 900 || chunk.length >= 12) await flush();
  }
  await flush();

  var keys = Object.keys(map);
  if (keys.length > ZH_LIMIT) {
    var keep = {};
    for (var q = keys.length - ZH_LIMIT; q < keys.length; q++) keep[keys[q]] = map[keys[q]];
    map = keep;
  }
  zhSave(map);
  return out;
}

async function localizeTitles(list) {
  if (!list || !list.length) return list;
  try {
    var titles = list.map(function (x) { return x.title || ""; });
    var zh = await translateMany(titles);
    for (var i = 0; i < list.length; i++) {
      if (zh[i]) list[i].title = zh[i];
    }
  } catch (e) {
    // 翻译不可用时保留原文，不影响列表
  }
  return list;
}

// ── 解析层：列表 / 详情 / 播放地址 ──

function unescapeOnce(s) {
  return String(s || "")
    .replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(Number(d)); })
    .replace(/&#x([0-9a-fA-F]+);/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function unescapeHtml(s) {
  // 站点存在二次转义（&amp;#039;），解两遍才干净
  return unescapeOnce(unescapeOnce(s));
}

function stripTags(s) {
  return unescapeHtml(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function durTextToSec(s) {
  var p = String(s || "").split(":");
  if (p.length === 3) return Number(p[0]) * 3600 + Number(p[1]) * 60 + Number(p[2]);
  if (p.length === 2) return Number(p[0]) * 60 + Number(p[1]);
  return 0;
}

// 列表条目：兼容 article.vitem 与搜索结果里的 div.well
function parseList(html) {
  var out = [];
  var blocks = html.match(/<article class="vitem[^"]*"[\s\S]*?<\/article>/g) || [];
  if (!blocks.length) {
    blocks = html.match(/<div class="well well-sm">[\s\S]*?<\/div>\s*<\/div>/g) || [];
  }
  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i];
    var vk = /viewkey=([0-9a-f]{6,})/.exec(b);
    if (!vk) continue;
    var key = vk[1];
    if (out.some(function (x) { return x.key === key; })) continue;
    var c = /[?&]c=([A-Za-z0-9_-]{20,})/.exec(b);
    var img = /thumb\/(\d+)\.jpg/.exec(b) || /src="(https?:\/\/[^"]+\.jpg)"/.exec(b);
    var dur = /class="duration">\s*([0-9:]+)/.exec(b);
    var title = /<bdi>([\s\S]*?)<\/bdi>/.exec(b) ||
                /class="video-title[^"]*"[^>]*>([\s\S]*?)<\/span>/.exec(b) ||
                /title-truncate[^>]*>([\s\S]*?)<\/span>/.exec(b);
    var idm = /playvthumb_(\d+)/.exec(b);
    var views = /Views:[\s\S]{0,40}?([0-9][0-9,]{0,9})/.exec(b);
    var hd = /class="hd-text-icon"/.test(b);
    out.push({
      key: key,
      c: c ? c[1] : "",
      vid: idm ? idm[1] : "",
      hd: hd,
      views: views ? Number(views[1].replace(/,/g, "")) : 0,
      thumb: img ? (img[0].indexOf("http") === 0 ? img[1] : "https://1729130453.rsc.cdn77.org/thumb/" + img[1] + ".jpg") : "",
      sec: dur ? durTextToSec(dur[1]) : 0,
      title: title ? stripTags(title[1]) : ""
    });
  }
  return out;
}

function toItem(x) {
  var bits = [];
  if (x.sec) bits.push(fmtDur(x.sec));
  if (x.hd) bits.push("HD");
  if (x.views) bits.push(fmtCount(x.views) + " 观看");
  return {
    id: "s1:" + x.key + (x.c ? ":" + x.c : ""),
    type: "url",
    link: "s1:" + x.key + (x.c ? ":" + x.c : ""),
    title: x.title || "无标题",
    coverUrl: x.thumb,
    duration: x.sec || undefined,
    durationText: x.sec ? fmtDur(x.sec) : undefined,
    subtitle: bits.join(" · ")
  };
}

function fmtCount(n) {
  if (n >= 100000000) return (n / 100000000).toFixed(1) + " 亿";
  if (n >= 10000) return (n / 10000).toFixed(1) + " 万";
  return String(n);
}

function fmtDur(sec) {
  var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  var p = function (n) { return (n < 10 ? "0" : "") + n; };
  return h > 0 ? h + ":" + p(m) + ":" + p(s) : p(m) + ":" + p(s);
}

// ── 详情层 ──

function decodeStren(s) {
  try { return decodeURIComponent(s); } catch (e) { return ""; }
}

function parseVideoSources(html) {
  var out = [];
  var re = new RegExp(K_STEN + '\\("([\\s\\S]*?)"\\)', "g");
  var m;
  while ((m = re.exec(html)) !== null) {
    var dec = decodeStren(m[1]);
    if (!dec) continue;
    var srcRe = /<source[^>]*src=['"]([^'"]+)['"][^>]*>/g;
    var s;
    while ((s = srcRe.exec(dec)) !== null) out.push(s[1].replace(/&amp;/g, "&"));
    if (!out.length) {
      var bare = /https?:\/\/[^\s'"]+\.(?:mp4|m3u8)[^\s'"]*/.exec(dec);
      if (bare) out.push(bare[0]);
    }
  }
  // 兜底：仅当加密串一个都没解出时，才用注释里残留的那条（实测多为失效域名）
  if (!out.length) {
    var cm = /<!--\s*<source[^>]*src=['"]([^'"]+)['"][^>]*>/.exec(html);
    if (cm) out.push(cm[1].replace(/&amp;/g, "&"));
  }
  return out.filter(function (u, i, a) { return a.indexOf(u) === i && u.indexOf("http") === 0; });
}

function parseDetail(html, link) {
  var idm = /^s1:([0-9a-f]+)/.exec(link);
  var key = idm ? idm[1] : "";
  var h4 = /<h4 class="login_register_header"[^>]*>([\s\S]*?)<\/h4>/.exec(html);
  var title = h4 ? stripTags(h4[1].replace(/<img[^>]*>/g, "")) : "";
  var cover = /poster="([^"]+)"/.exec(html) ||
              /thumb\/(\d+)\.jpg/.exec(html);
  var coverUrl = cover ? (cover[0].indexOf("http") === 0 ? cover[1] : "https://1729130453.rsc.cdn77.org/thumb/" + cover[1] + ".jpg") : "";
  var dur = /Runtime:[\s\S]{0,80}?([0-9]{2}:[0-9]{2}:[0-9]{2})/.exec(html);
  var views = /Views:[\s\S]{0,90}?([0-9][0-9,]*)/.exec(html);
  var added = /Added:[\s\S]{0,80}?(\d{4}-\d{2}-\d{2})/.exec(html);

  var item = {
    id: "s1:" + key,
    type: "url",
    link: "s1:" + key,
    title: title || "无标题",
    coverUrl: coverUrl,
    description: "",
    releaseDate: added ? added[1] : undefined
  };
  if (dur) {
    item.duration = durTextToSec(dur[1]);
    item.durationText = dur[1];
    item.subtitle = dur[1] + (views ? " · " + views[1].replace(/,/g, "") + " 次观看" : "");
  }
  var fav = /Favorites:[\s\S]{0,90}?([0-9][0-9,]*)/.exec(html);
  var cmt = /Comments:[\s\S]{0,90}?([0-9][0-9,]*)/.exec(html);
  // 详情页只有全站导航频道，不当作条目标签使用
  item.description = [
    added ? "发布：" + added[1] : "",
    dur ? "时长：" + dur[1] : "",
    views ? "观看：" + views[1].replace(/,/g, "") : "",
    fav ? "收藏：" + fav[1].replace(/,/g, "") : "",
    cmt ? "评论：" + cmt[1].replace(/,/g, "") : ""
  ].filter(function (x) { return !!x; }).join("\n");
  return { item: item, sources: parseVideoSources(html), key: key };
}

// ── 入口层 ──

function pageNo(p) {
  var n = Number(p && p.page);
  return isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

async function loadList(params) {
  var p = pageNo(params);
  var url = BASE + P_VPHP + "?next=watch&page=" + p;
  var html = await getHtml(url);
  var list = parseList(html);
  if (!list.length) throw new Error("列表为空，请稍后重试");
  await localizeTitles(list);
  return list.map(toItem);
}

async function loadCategory(params) {
  var p = pageNo(params);
  var cat = String((params && params.category) || "hot");
  var extra = "";
  if (cat === "top:last") { cat = "top"; extra = "&m=-1"; }
  var url = BASE + P_VPHP + "?category=" + encodeURIComponent(cat) + extra + "&viewtype=basic&page=" + p;
  var html = await getHtml(url);
  var list = parseList(html);
  if (!list.length) throw new Error("该分类暂时没有内容");
  await localizeTitles(list);
  return list.map(toItem);
}

async function search(params) {
  var kw = String((params && params.keyword) || "").trim();
  if (!kw) throw new Error("请输入关键词");
  var p = pageNo(params);
  var sort = String((params && params.sort) || "");
  var minDur = String((params && params.minDuration) || "0");
  var url = BASE + P_SEARCH + "?viewtype=basic&page=" + p +
    "&search_type=search_videos&search_id=" + encodeURIComponent(kw) +
    "&search_key=&min_duration=" + encodeURIComponent(minDur) +
    (sort ? "&sort=" + encodeURIComponent(sort) : "");
  var html = await getHtml(url);
  var list = parseList(html);
  if (!list.length) throw new Error("没有找到相关结果");
  await localizeTitles(list);
  return list.map(toItem);
}

async function loadDetail(link) {
  var idm = /^s1:([0-9a-f]+)(?::([A-Za-z0-9_-]+))?/.exec(String(link || ""));
  if (!idm) throw new Error("无法识别的链接");
  var key = idm[1];
  var c = idm[2] || sigGet();
  var url = BASE + P_VIDEO + "?viewkey=" + key + (c ? "&c=" + c : "");
  var html = await getHtml(url);
  var d = parseDetail(html, "s1:" + key);
  if (!d.item.title || d.item.title === "无标题") throw new Error("详情加载失败，请重试");
  if (d.sources.length) {
    d.item.videoUrl = d.sources[0];
  }
  if (!d.sources.length) {
    d.item.description = (d.item.description ? d.item.description + "\n\n" : "") +
      "该条目暂未取到直连地址，可能为新片或需登录，可稍后重试。";
  }
  try {
    var zh = await translateMany([d.item.title]);
    if (zh[0]) d.item.title = zh[0];
  } catch (e) {}
  return d.item;
}

async function loadResource(params) {
  var ctx = params || {};
  var link = String(ctx.link || "");
  var idm = /^s1:([0-9a-f]+)(?::([A-Za-z0-9_-]+))?/.exec(link);
  var key = idm ? idm[1] : String(ctx.id || "").replace(/^s1:/, "");
  if (!key) throw new Error("缺少条目信息");
  var c = (idm && idm[2]) || sigGet();
  var url = BASE + P_VIDEO + "?viewkey=" + key + (c ? "&c=" + c : "");
  var html = await getHtml(url);
  var srcs = parseVideoSources(html);
  if (!srcs.length) throw new Error("未找到可播放地址，该条目可能需要登录");
  return srcs.map(function (u, i) {
    return {
      name: srcs.length > 1 ? "线路 " + (i + 1) : "直接播放",
      url: u,
      playerType: "system",
      customHeaders: { "User-Agent": UA, Referer: BASE }
    };
  });
}
