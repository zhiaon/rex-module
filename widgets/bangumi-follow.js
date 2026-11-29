var WidgetMetadata = {
  id: "rex.bangumi.follow",
  title: "追更",
  author: "许舟",
  version: "1.0.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "填写 Bangumi 用户名即可查看该账号的动画收藏：在看、看过、想看，以及今日更新的番剧。全部使用 Bangumi 公开接口，不需要 API key、不需要登录，也不提供播放源。",
  globalParams: [{
    name: "username", title: "Bangumi 用户名", type: "input", value: "",
    description: "填写 bgm.tv 的公开用户名或 UID，例如 sai。留空时只能看「今日新番」。",
    placeholders: [{ title: "示例", value: "sai" }]
  }],
  modules: [
    {
      id: "doing", title: "我在看", functionName: "loadDoing", cacheDuration: 600,
      subtitle: "该账号标记为「在看」的动画，按最近更新排序",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "collect", title: "我看过", functionName: "loadCollected", cacheDuration: 1800,
      subtitle: "该账号标记为「看过」的动画",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "wish", title: "想看", functionName: "loadWish", cacheDuration: 1800,
      subtitle: "该账号标记为「想看」的动画",
      params: [{ name: "page", title: "页码", type: "page" }]
    },
    {
      id: "today", title: "今日新番", functionName: "loadAiringToday", cacheDuration: 900,
      subtitle: "按 Bangumi 放送表显示今天更新的番剧，无需用户名",
      params: []
    }
  ]
};

var BGM_UA = "zhiaon-rex-module/1.0 (https://github.com/zhiaon/rex-module)";
var BGM_TYPES = { doing: 3, collect: 2, wish: 1 };
var BGM_LABELS = { doing: "在看", collect: "看过", wish: "想看" };

function bgmPage(value) {
  if (value == null) return 1;
  var text = String(value).trim();
  var n = Number(text);
  if (!/^\d+$/.test(text) || !Number.isInteger(n) || n < 1 || n > 200) {
    throw new Error("追更：页码须为 1–200 的整数。");
  }
  return n;
}
function bgmUser(value) {
  var name = value == null ? "" : String(value).trim();
  if (!name) return "";
  if (!/^[A-Za-z0-9_.-]{1,40}$/.test(name)) {
    throw new Error("追更：用户名只能包含字母、数字、下划线、点或连字符。");
  }
  return name;
}
async function bgmGet(path, params) {
  var url = "https://api.bgm.tv" + path;
  if (params) {
    var parts = [];
    Object.keys(params).forEach(function (key) {
      if (params[key] == null) return;
      parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(params[key])));
    });
    if (parts.length) url += "?" + parts.join("&");
  }
  var response;
  try {
    response = await Widget.http.get(url, {
      headers: {
        "User-Agent": BGM_UA,
        "Accept": "application/json"
      }
    });
  } catch (error) {
    var out = new Error("追更：Bangumi 请求失败，请确认用户名存在且网络可用。");
    out.notFound = /(?:\bHTTP\s*404\b|^404\b)/i.test(String(error && error.message || ""));
    throw out;
  }
  var body = response && response.data;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_) { body = null; }
  }
  if (!body || typeof body !== "object") throw new Error("追更：Bangumi 返回了非预期数据。");
  return body;
}
function bgmCover(images) {
  if (!images || typeof images !== "object") return "";
  var url = images.large || images.common || images.medium || images.grid || images.small || "";
  return typeof url === "string" && /^https:\/\//.test(url) ? url : "";
}
function bgmRating(score) {
  var n = Number(score);
  return Number.isFinite(n) && n > 0 && n <= 10 ? n : null;
}
function bgmSubjectScore(subject) {
  if (!subject || typeof subject !== "object") return null;
  var direct = bgmRating(subject.score);
  if (direct !== null) return direct;
  return bgmRating(subject.rating && subject.rating.score);
}
function bgmSubjectItem(subject, extra) {
  var id = Number(subject && subject.id);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  var title = subject.name_cn && String(subject.name_cn).trim() || String(subject.name || "").trim();
  if (!title) return null;
  var tags = [];
  if (extra && extra.label) tags.push(extra.label);
  var total = Number(subject.eps);
  if (extra && Number.isInteger(extra.epStatus) && extra.epStatus > 0 && total > 1) {
    tags.push("EP " + extra.epStatus + "/" + total);
  } else if (total > 1) {
    tags.push("全 " + total + " 集");
  }
  if (typeof subject.date === "string" && /^\d{4}/.test(subject.date)) tags.push(subject.date.slice(0, 4));
  var item = {
    id: "bgm:" + id, type: "url", link: "bgm:" + id,
    title: title,
    subtitle: tags.length ? tags.join(" · ") : "动画",
    description: typeof subject.summary === "string" ? subject.summary.replace(/\r/g, "").trim() : ""
  };
  var cover = bgmCover(subject.images);
  if (cover) item.coverUrl = cover;
  var rating = bgmSubjectScore(subject);
  if (rating !== null) item.rating = rating;
  if (typeof subject.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(subject.date)) item.releaseDate = subject.date;
  return item;
}
async function bgmCollection(kind, params) {
  params = params || {};
  var user = bgmUser(params.username);
  if (!user) throw new Error("追更：请先在模块全局参数填写 Bangumi 用户名。");
  var page = bgmPage(params.page);
  var body = await bgmGet("/v0/users/" + encodeURIComponent(user) + "/collections", {
    subject_type: 2, type: BGM_TYPES[kind], limit: 20, offset: (page - 1) * 20
  });
  var rows = body.data;
  if (!Array.isArray(rows)) throw new Error("追更：Bangumi 收藏数据格式异常。");
  var items = rows.map(function (row) {
    return bgmSubjectItem(row && row.subject, {
      label: BGM_LABELS[kind],
      epStatus: row && Number.isInteger(row.ep_status) ? row.ep_status : null
    });
  }).filter(Boolean);
  return items;
}
async function loadDoing(params) { return bgmCollection("doing", params); }
async function loadCollected(params) { return bgmCollection("collect", params); }
async function loadWish(params) { return bgmCollection("wish", params); }
async function loadAiringToday() {
  var list = await bgmGet("/calendar");
  if (!Array.isArray(list)) throw new Error("追更：Bangumi 放送表格式异常。");
  var now = new Date();
  var day = now.getDay();
  var weekday = day === 0 ? 7 : day;
  var bucket = null;
  for (var i = 0; i < list.length; i++) {
    var row = list[i];
    if (row && row.weekday && Number(row.weekday.id) === weekday) { bucket = row; break; }
  }
  if (!bucket || !Array.isArray(bucket.items)) return [];
  var items = bucket.items.map(function (raw) {
    var id = Number(raw && raw.id);
    if (!Number.isSafeInteger(id) || id < 1) return null;
    var title = raw.name_cn && String(raw.name_cn).trim() || String(raw.name || "").trim();
    if (!title) return null;
    var sub = ["今日更新"];
    if (typeof raw.air_date === "string" && raw.air_date) sub.push(raw.air_date);
    var rated = bgmRating(raw.rating && raw.rating.score);
    var item = {
      id: "bgm:" + id, type: "url", link: "bgm:" + id, title: title,
      subtitle: sub.join(" · "),
      description: typeof raw.summary === "string" ? raw.summary.replace(/\r/g, "").trim() : ""
    };
    var cover = bgmCover(raw.images);
    if (cover) item.coverUrl = cover;
    if (rated !== null) item.rating = rated;
    return item;
  }).filter(Boolean);
  return items;
}
async function loadDetail(link) {
  var match = /^bgm:(\d+)$/.exec(String(link || ""));
  if (!match) throw new Error("追更：无法识别的条目链接。");
  var id = Number(match[1]);
  var subject = await bgmGet("/v0/subjects/" + id);
  var title = subject.name_cn && String(subject.name_cn).trim() || String(subject.name || "").trim();
  if (!title) throw new Error("追更：条目信息缺失。");
  var detail = { id: "bgm:" + id, type: "url", link: "bgm:" + id, title: title };
  var cover = bgmCover(subject.images);
  if (cover) detail.coverUrl = cover;
  var summary = typeof subject.summary === "string" ? subject.summary.replace(/\r/g, "").trim() : "";
  detail.description = summary;
  var rating = bgmSubjectScore(subject);
  if (rating !== null) detail.rating = rating;
  if (typeof subject.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(subject.date)) detail.releaseDate = subject.date;
  if (Array.isArray(subject.tags) && subject.tags.length) {
    detail.genreTitle = subject.tags.slice(0, 4).map(function (tag) {
      return tag && tag.name ? String(tag.name) : "";
    }).filter(Boolean).join(" / ");
  }
  return detail;
}
