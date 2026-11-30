var WidgetMetadata = {
  id: "rex.bangumi.follow",
  title: "追更",
  author: "许舟",
  version: "2.0.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "免账号、免密钥的番剧放送表：今日新番、明日放送、本周放送、周末放送与本周高分。数据来自 Bangumi 公开放送表，只提供条目与详情，不提供播放源。",
  modules: [
    {
      id: "today", title: "今日新番", functionName: "loadAiringToday", cacheDuration: 900,
      subtitle: "按放送表显示今天更新的番剧，打开即抓取，无需填写任何信息",
      params: []
    },
    {
      id: "tomorrow", title: "明日放送", functionName: "loadAiringTomorrow", cacheDuration: 1800,
      subtitle: "明天更新的番剧",
      params: []
    },
    {
      id: "week", title: "本周放送", functionName: "loadAiringWeek", cacheDuration: 1800,
      subtitle: "整周放送表，条目带星期几",
      params: []
    },
    {
      id: "weekend", title: "周末放送", functionName: "loadAiringWeekend", cacheDuration: 1800,
      subtitle: "周六与周日的放送表",
      params: []
    },
    {
      id: "top", title: "本周高分", functionName: "loadTopRated", cacheDuration: 3600,
      subtitle: "本周放送作品中评分最高的 30 部",
      params: []
    }
  ]
};

var BGM_UA = "zhiaon-rex-module/2.0 (https://github.com/zhiaon/rex-module)";
var BGM_CACHE_KEY = "calendar:v2";
var BGM_CACHE_TTL = 10 * 60 * 1000;
var BGM_MAX_WEEK = 200;
var BGM_WEEKDAYS = { "星期一": 1, "星期二": 2, "星期三": 3, "星期四": 4, "星期五": 5, "星期六": 6, "星期日": 7 };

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
function bgmWeekdayIndex() {
  var day = new Date().getDay();
  return day === 0 ? 7 : day;
}
function bgmDayLabel(cn) {
  return typeof cn === "string" && BGM_WEEKDAYS[cn] ? cn.replace("星期", "周") : "放送";
}
function bgmEntry(raw, weekday) {
  var id = Number(raw && raw.id);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  var title = raw.name_cn && String(raw.name_cn).trim() || String(raw.name || "").trim();
  if (!title) return null;
  var tags = [];
  if (weekday) tags.push(bgmDayLabel(weekday));
  tags.push("放送中");
  var item = {
    id: "bgm:" + id, type: "url", link: "bgm:" + id, title: title,
    subtitle: tags.join(" · "),
    description: typeof raw.summary === "string" ? raw.summary.replace(/\r/g, "").trim() : ""
  };
  var cover = bgmCover(raw.images);
  if (cover) item.coverUrl = cover;
  var rated = bgmRating(raw.rating && raw.rating.score);
  if (rated !== null) item.rating = rated;
  if (typeof raw.air_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.air_date)) item.releaseDate = raw.air_date;
  return item;
}
function bgmValidCalendar(value) {
  if (!Array.isArray(value) || !value.length || value.length > 7) return false;
  return value.every(function (row) {
    return row && row.weekday && BGM_WEEKDAYS[row.weekday.cn] && Array.isArray(row.items) &&
      row.items.length <= 400;
  });
}
async function bgmCalendar() {
  var saved;
  try { saved = Widget.storage.get(BGM_CACHE_KEY); } catch (error) { /* 缓存不可用时直接抓取。 */ }
  var now = Date.now();
  if (saved && Number.isFinite(saved.at) && saved.at <= now && now - saved.at < BGM_CACHE_TTL && bgmValidCalendar(saved.data)) {
    return saved.data;
  }
  var body;
  try {
    var response = await Widget.http.request({
      url: "https://api.bgm.tv/calendar", method: "GET", timeout: 15,
      headers: { "User-Agent": BGM_UA, "Accept": "application/json" }
    });
    body = response && response.data;
  } catch (error) {
    throw new Error("追更：Bangumi 放送表请求失败，请检查网络后重试。");
  }
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_) { body = null; }
  }
  if (!bgmValidCalendar(body)) throw new Error("追更：Bangumi 放送表数据格式异常。");
  try { Widget.storage.set(BGM_CACHE_KEY, { at: now, data: body }); } catch (error) { /* 仍返回本次结果。 */ }
  return body;
}
function bgmBucket(calendar, weekday) {
  for (var i = 0; i < calendar.length; i++) {
    var row = calendar[i];
    if (row && row.weekday && Number(row.weekday.id) === weekday && Array.isArray(row.items)) return row.items;
  }
  return [];
}
function bgmCollect(rows, weekday) {
  var seen = Object.create(null);
  var items = [];
  for (var i = 0; i < rows.length; i++) {
    var id = Number(rows[i] && rows[i].id);
    if (!Number.isSafeInteger(id) || id < 1 || seen[id]) continue;
    var item = bgmEntry(rows[i], weekday);
    if (!item) continue;
    seen[id] = true;
    items.push(item);
  }
  return items;
}
async function loadAiringToday() {
  var calendar = await bgmCalendar();
  return bgmCollect(bgmBucket(calendar, bgmWeekdayIndex()), null);
}
async function loadAiringTomorrow() {
  var calendar = await bgmCalendar();
  var next = bgmWeekdayIndex() + 1;
  return bgmCollect(bgmBucket(calendar, next > 7 ? 1 : next), null);
}
async function loadAiringWeek() {
  var calendar = await bgmCalendar();
  var rows = calendar.slice().sort(function (a, b) {
    return (BGM_WEEKDAYS[a.weekday.cn] || 9) - (BGM_WEEKDAYS[b.weekday.cn] || 9);
  });
  var seen = Object.create(null);
  var items = [];
  for (var i = 0; i < rows.length && items.length < BGM_MAX_WEEK; i++) {
    var row = rows[i];
    if (!row || !Array.isArray(row.items)) continue;
    for (var j = 0; j < row.items.length && items.length < BGM_MAX_WEEK; j++) {
      var raw = row.items[j];
      var id = Number(raw && raw.id);
      if (!Number.isSafeInteger(id) || id < 1 || seen[id]) continue;
      var item = bgmEntry(raw, row.weekday && row.weekday.cn);
      if (!item) continue;
      seen[id] = true;
      items.push(item);
    }
  }
  return items;
}
async function loadAiringWeekend() {
  var calendar = await bgmCalendar();
  var items = bgmCollect(bgmBucket(calendar, 6), "星期六").concat(bgmCollect(bgmBucket(calendar, 7), "星期日"));
  var seen = Object.create(null);
  return items.filter(function (item) {
    if (seen[item.id]) return false;
    seen[item.id] = true;
    return true;
  });
}
async function loadTopRated() {
  var week = await loadAiringWeek();
  return week.filter(function (item) {
    return typeof item.rating === "number" && item.rating > 0;
  }).sort(function (a, b) {
    return b.rating - a.rating;
  }).slice(0, 30);
}
async function loadDetail(link) {
  var match = /^bgm:(\d+)$/.exec(String(link || ""));
  if (!match) throw new Error("追更：无法识别的条目链接。");
  var id = Number(match[1]);
  var response;
  try {
    response = await Widget.http.request({
      url: "https://api.bgm.tv/v0/subjects/" + id, method: "GET", timeout: 15,
      headers: { "User-Agent": BGM_UA, "Accept": "application/json" }
    });
  } catch (error) {
    throw new Error("追更：Bangumi 条目详情请求失败，请稍后重试。");
  }
  var subject = response && response.data;
  if (typeof subject === "string") {
    try { subject = JSON.parse(subject); } catch (_) { subject = null; }
  }
  if (!subject || typeof subject !== "object") throw new Error("追更：Bangumi 返回了非预期数据。");
  var title = subject.name_cn && String(subject.name_cn).trim() || String(subject.name || "").trim();
  if (!title) throw new Error("追更：条目信息缺失。");
  var detail = { id: "bgm:" + id, type: "url", link: "bgm:" + id, title: title };
  var cover = bgmCover(subject.images);
  if (cover) detail.coverUrl = cover;
  detail.description = typeof subject.summary === "string" ? subject.summary.replace(/\r/g, "").trim() : "";
  var rating = bgmSubjectScore(subject);
  if (rating !== null) detail.rating = rating;
  if (typeof subject.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(subject.date)) detail.releaseDate = subject.date;
  if (Array.isArray(subject.tags) && subject.tags.length) {
    detail.genreTitle = subject.tags.slice(0, 4).map(function (tag) {
      return tag && tag.name ? String(tag.name) : "";
    }).filter(Boolean).join(" / ");
  }
  var eps = Number(subject.eps);
  if (Number.isInteger(eps) && eps > 1) {
    detail.description = (detail.description ? detail.description + "\n\n" : "") + "全 " + eps + " 集";
  }
  return detail;
}
