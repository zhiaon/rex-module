var WidgetMetadata = {
  id: "rex.platform.catalog",
  title: "流媒体片单",
  author: "许舟",
  version: "1.1.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "按流媒体平台上架情况浏览电影与剧集，支持切换地区、平台与排序。片单取自已上线该平台的条目，不提供播放源；平台是否可用随地区版权变动，列表为空表示该地区暂无该平台上架记录。可选豆瓣辅助评分，无可靠匹配则不显示；列表仍按 TMDB 排序。",
  globalParams: [{
    name: "douban", title: "豆瓣辅助评分", type: "enumeration", value: "on",
    enumOptions: [{ title: "开启", value: "on" }, { title: "关闭", value: "off" }]
  }, {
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

// 豆瓣辅助评分 · 通用组件
// 从国漫片单 v1.1.1 抽取，供日漫/流媒体等 TMDB 模块复用。
// 只读豆瓣网页端接口，不承诺稳定；失败一律静默回落，不影响 TMDB 列表。
//
// 用法：
//   var D = RexDouban.create({ prefix: "anime" });
//   var items = await D.finish(entries, params);
// entries 形如 [{ item: tmdbItem, original: "原名" }]

var RexDouban = (function () {
  function create(options) {
    var opt = options || {};
    var prefix = opt.prefix || "douban";
    var cacheKey = prefix + ".scores.v1";
    var cooldownKey = prefix + ".cooldown.v1";
    var limit = opt.limit || 220;
    var budget = opt.budget || 9000;
    var ttl = { hit: 86400000, miss: 3600000, error: 600000 };

    function text(v) {
      return typeof v === "string" ? v.replace(/[\u200B-\u200F\uFEFF]/g, "")
        .replace(/[\uFF01-\uFF5E]/g, function (ch) {
          return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
        }).trim() : "";
    }

    function name(v) {
      // 归一化标点，但数字之间的标点保留（1.2 不能变成 12 或 1-2）
      return text(v).toLowerCase().replace(
        /[\s'"‘’“”.,，。:：;；!！?？·・…、()（）\[\]【】《》「」『』_\-—–]+/g,
        function (marks, i, s) {
          return /[0-9]/.test(s.charAt(i - 1)) && /[0-9]/.test(s.charAt(i + marks.length)) ? marks : "";
        });
    }

    function season(v) {
      var s = text(v).replace(/[\s)\]】》」』.,，。!！?？]+$/, "");
      var m = /第\s*([0-9]+|[零〇一二三四五六七八九十百两]+)\s*季$/.exec(s);
      if (!m) {
        m = /season\s*([0-9]+)$/i.exec(s);
        if (m && /[a-z0-9]$/i.test(s.slice(0, m.index))) m = null;
      }
      return m ? { base: s.slice(0, m.index), first: /^(?:1|一)$/.test(m[1]) } : null;
    }

    // 豆瓣标题常把外文原名接在中文名后面，例如
    // 「鬼灭之刃：无限城篇 猗窝座再袭 劇場版「鬼滅の刃」無限城編 (2025)」。
    // 逐个截断点尝试，任一前缀命中即可；中文标题本身不含假名/谚文。
    function nameVariants(v) {
      var base = text(v);
      var out = [];
      var seen = Object.create(null);
      function push(candidate) {
        var n = name(candidate);
        if (n && !seen[n]) { seen[n] = 1; out.push(n); }
      }
      push(base);
      var re = /[\s()（）\[\]【】《》「」『』\-—–·・]/g;
      var m;
      while ((m = re.exec(base))) {
        if (m.index > 0) push(base.slice(0, m.index));
      }
      var kana = /[\u3040-\u30FF\uAC00-\uD7AF]/.exec(base);
      if (kana && kana.index > 0) push(base.slice(0, kana.index));
      return out;
    }

    function match(identity, title) {
      var names = nameVariants(title);
      if (!names.length) return null;
      function hit(list) {
        for (var i = 0; i < list.length; i++) if (list[i] === identity.name) return true;
        return false;
      }
      if (!identity.tv) return hit(names) ? "movie" : null;
      var se = season(title);
      if (!se) return !identity.season && hit(names) ? "entry" : null;
      if (!se.first) return null;
      if (hit(names)) return "first";
      return !identity.season && hit(nameVariants(se.base)) ? "first" : null;
    }

    function identity(entry) {
      var item = entry.item;
      // 优先用条目显示名（通常是中文），外文原名只在显示名不含中文时才用。
      // 日漫的 original_name 是日文，直接拿去查豆瓣会拿不到中文匹配条件。
      var title = typeof item.title === "string" ? item.title.trim() : "";
      if (!/[\u3400-\u9FFF]/.test(title)) {
        var alt = typeof entry.original === "string" ? entry.original.trim() : "";
        if (/[\u3400-\u9FFF]/.test(alt)) title = alt;
      }
      var year = item.releaseDate && item.releaseDate.slice(0, 4);
      if (!/[\u3400-\u9FFF]/.test(title) || !year || year === "0000") return null;
      var tv = item.mediaType === "tv";
      return {
        title: title, name: name(title), year: year, tv: tv,
        season: tv && season(title),
        key: JSON.stringify([item.mediaType, item.id, title, year]),
      };
    }

    function idOk(v) {
      return (typeof v === "number" || typeof v === "string") && /^[1-9]\d*$/.test(String(v)) &&
        Number.isSafeInteger(Number(v)) ? String(v) : null;
    }

    function yearEq(v, y) { return v === y || v === Number(y); }

    function rate(v) {
      if ((typeof v !== "number" && typeof v !== "string") || !/^\d+(?:\.\d+)?$/.test(String(v))) return null;
      var n = Number(v);
      return Number.isFinite(n) && n > 0 && n <= 10 ? n : null;
    }

    function apply(item, ident, data) {
      var label = data.label === "first" ? "豆瓣首季" : data.label === "entry" ? "豆瓣条目" : "豆瓣";
      item.subtitle = (typeof item.rating === "number" ? "TMDB " + item.rating.toFixed(1) + " · " : "") +
        label + " " + data.rate.toFixed(1);
      if (ident.tv) {
        item.description += (item.description ? "\n\n" : "") + "豆瓣匹配条目：《" + data.title +
          "》（" + ident.year + "），非全系列评分。";
      }
    }

    function read(k) {
      try {
        var v = Widget.storage.get(k);
        return typeof v === "string" ? JSON.parse(v) : v;
      } catch (_) { return null; }
    }

    function write(k, v) {
      try { Widget.storage.set(k, v); } catch (_) { /* 存储可选 */ }
    }

    function fresh(record, now) {
      if (!record || typeof record !== "object" || !Number.isSafeInteger(record.at) ||
          record.at < 0 || record.at > now) return false;
      var data = record.data;
      if (record.kind === "hit") {
        if (!data || Array.isArray(data) || !idOk(data.id) || typeof data.title !== "string" ||
            !data.title.trim() || typeof data.rate !== "number" || rate(data.rate) === null ||
            ["movie", "first", "entry"].indexOf(data.label) < 0) return false;
      } else if ((record.kind !== "miss" && record.kind !== "error") || data !== null) return false;
      return now - record.at < ttl[record.kind];
    }

    function trim(records, now) {
      var out = Object.create(null);
      Object.keys(records).filter(function (k) { return fresh(records[k], now); })
        .sort(function (a, b) { return records[b].at - records[a].at; }).slice(0, limit)
        .forEach(function (k) { out[k] = records[k]; });
      return out;
    }

    function load(now) {
      var s = read(cacheKey);
      return !s || typeof s !== "object" || Array.isArray(s) ? Object.create(null) : trim(s, now);
    }

    function save(records) {
      var now = Date.now();
      write(cacheKey, trim(Object.assign(load(now), records), now));
    }

    function cooling() {
      var at = read(cooldownKey);
      var now = Date.now();
      return Number.isSafeInteger(at) && at >= 0 && at <= now && now - at < ttl.miss;
    }

    function canRequest(state) {
      // 给 3 秒 HTTP 超时留足，整体预算 9 秒
      return !state.blocked && Date.now() + 3000 <= state.deadline && !cooling();
    }

    function block(state) {
      if (!state.blocked) {
        state.blocked = true;
        write(cooldownKey, Date.now());
      }
    }

    function restricted(status) {
      return status === 401 || status === 403 || status === 429 || (status >= 300 && status < 400);
    }

    async function json(url, state) {
      var res;
      try {
        res = await Widget.http.request({
          url: url, method: "GET", timeout: 3, allow_redirects: false,
          headers: { Accept: "application/json" },
        });
      } catch (error) {
        var m = /\bHTTP\s+(\d{3})\b/i.exec(String((error && error.message) || error || ""));
        if (restricted(Number((error && error.statusCode) || (m && m[1])))) block(state);
        return undefined;
      }
      var status = res && res.statusCode;
      if (restricted(status)) block(state);
      if (!Number.isInteger(status) || status < 200 || status >= 300) return undefined;
      var body = res.data;
      var headers = res.headers || {};
      var ck = Object.keys(headers).filter(function (k) { return k.toLowerCase() === "content-type"; })[0];
      if (/\b(?:text\/html|application\/xhtml\+xml)\b/i.test(String(headers[ck] || "")) ||
          (typeof body === "string" && /^\s*</.test(body))) {
        block(state);
        return undefined;
      }
      return typeof body === "string" ? JSON.parse(body) : body;
    }

    async function lookup(ident, state) {
      var base = "https://movie.douban.com/j/";
      var list = await json(base + "subject_suggest?q=" + encodeURIComponent(ident.title), state);
      if (!Array.isArray(list)) return undefined;
      var cands = Object.create(null);
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!c || !yearEq(c.year, ident.year)) continue;
        var label = match(ident, c.title);
        if (!label) continue;
        var id = idOk(c.id);
        if (!id) return null;
        var n = name(c.title);
        if (cands[id] && cands[id].name !== n) return null;
        cands[id] = { id: id, name: n, title: c.title.trim(), label: label };
      }
      var ids = Object.keys(cands);
      if (ids.length !== 1) return null;
      if (!canRequest(state)) return false;
      var want = cands[ids[0]];
      var body = await json(base + "subject_abstract?subject_id=" + want.id, state);
      var s = body && body.subject;
      if (!body || body.r !== 0 || !s || typeof s !== "object" || Array.isArray(s) ||
          typeof s.title !== "string" || typeof s.is_tv !== "boolean" ||
          !Array.isArray(s.types) || s.release_year == null) return undefined;
      var t = text(s.title);
      var suf = /\s*\((\d{4})\)$/.exec(t);
      if (suf) {
        if (suf[1] !== ident.year) return null;
        t = t.slice(0, suf.index);
      }
      var variants = nameVariants(t);
      var matched = false;
      for (var vi = 0; vi < variants.length; vi++) {
        if (variants[vi] === ident.name) { matched = true; break; }
      }
      var r = rate(s.rate);
      if (idOk(s.id) !== want.id || !yearEq(s.release_year, ident.year) ||
          !matched || s.is_tv !== ident.tv ||
          (s.types.indexOf("动画") < 0 && opt.requireAnimation !== false) || r === null) return null;
      return { id: want.id, title: want.title, label: want.label, rate: r };
    }

    async function finish(entries, params) {
      var items = entries.map(function (e) { return e.item; }).filter(Boolean);
      if (!items.length || (params && params.douban != null && params.douban !== "on")) return items;
      var now = Date.now();
      var state = { deadline: now + budget, blocked: false };
      var cached = load(now);
      var pending = [];
      var records = Object.create(null);
      entries.forEach(function (entry) {
        if (!entry || !entry.item) return;
        var ident = identity(entry);
        if (!ident) return;
        var rec = cached[ident.key];
        if (rec && rec.kind !== "hit") return;
        if (rec && match(ident, rec.data.title) === rec.data.label) {
          apply(entry.item, ident, rec.data);
        } else {
          pending.push({ item: entry.item, identity: ident });
        }
      });
      if (!pending.length || !Widget.http || typeof Widget.http.request !== "function") return items;
      var next = 0;
      async function worker() {
        while (next < pending.length && canRequest(state)) {
          var job = pending[next++];
          var data;
          try { data = await lookup(job.identity, state); } catch (_) { /* 单条失败不影响整页 */ }
          if (data) apply(job.item, job.identity, data);
          if (data !== false && (!state.blocked || data)) {
            records[job.identity.key] = {
              at: Date.now(),
              kind: data ? "hit" : data === null ? "miss" : "error",
              data: data || null,
            };
          }
        }
      }
      await Promise.all([worker(), worker()]);
      if (Object.keys(records).length) save(records);
      return items;
    }

    return { finish: finish, name: name, text: text };
  }
  return { create: create };
})();


var platformDouban = RexDouban.create({ prefix: "rexplatform" });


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
  item._original = original || "";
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

// 把结果交给豆瓣组件；_original 只用于匹配，返回前清掉
async function platformApplyDouban(items, params) {
  if (!items || !items.length) {
    (items||[]).forEach(function(it){ if(it) delete it._original; });
    return items;
  }
  if (params && params.douban != null && params.douban !== "on") {
    items.forEach(function (it) { delete it._original; });
    return items;
  }
  var entries = items.map(function (it) { return { item: it, original: it._original || "" }; });
  try {
    items = await platformDouban.finish(entries, params);
  } catch (_) { /* 豆瓣失败不影响 TMDB */ }
  (items || []).forEach(function (it) { if (it) delete it._original; });
  return items;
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
  var items = platformUnique(body.results.map(function (row) { return platformItem(row, mediaType); }));
  return await platformApplyDouban(items, params);
}
async function loadCatalog(params) { return platformDiscover(params, false); }
async function loadFresh(params) { return platformDiscover(params, true); }
