var WidgetMetadata = {
  id: "rex.anime.jp",
  title: "日漫片单",
  author: "许舟",
  version: "1.1.0",
  requiredVersion: "0.0.7",
  contentType: "video",
  description: "日本动画剧集与动画电影片单，含热门、本季新番、高分、剧场版与题材年份筛选，并支持按片名搜索。数据来自 TMDB，只提供条目与内置详情，不提供播放源。可选豆瓣辅助评分，无可靠匹配则不显示；列表仍按 TMDB 排序。",
  globalParams: [{
    name: "language", title: "资料语言", type: "enumeration", value: "zh-CN",
    enumOptions: [
      { title: "简体中文", value: "zh-CN" },
      { title: "繁體中文", value: "zh-TW" },
      { title: "日本語", value: "ja-JP" }
    ]
  }, {
    name: "douban", title: "豆瓣辅助评分", type: "enumeration", value: "on",
    enumOptions: [{ title: "开启", value: "on" }, { title: "关闭", value: "off" }]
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


var animeDouban = RexDouban.create({ prefix: "animejp" });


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
  // 供豆瓣匹配用：中文名 + 原名 + 年份
  item._original = typeof row.original_name === "string" ? row.original_name
    : typeof row.original_title === "string" ? row.original_title : "";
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

// 把 items 交给豆瓣组件；条目里的 _original 只用于匹配，返回前清掉
async function animeApplyDouban(items, params) {
  if (!items || !items.length) return items;
  if (params && params.douban != null && params.douban !== "on") {
    items.forEach(function (it) { delete it._original; });
    return items;
  }
  var entries = items.map(function (it) {
    return { item: it, original: it._original || "" };
  });
  try {
    items = await animeDouban.finish(entries, params);
  } catch (_) { /* 豆瓣失败不影响 TMDB 列表 */ }
  (items || []).forEach(function (it) { if (it) delete it._original; });
  return items;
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
  var items = animeUnique(rows.filter(function (row) {
    if (!animeIsAnimation(row)) return false;
    return !Array.isArray(row.origin_country) || !row.origin_country.length || animeIsJapan(row.origin_country);
  }).map(function (row) { return animeItem(row, mediaType); }));
  return await animeApplyDouban(items, params);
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
  return await animeApplyDouban(animeUnique(items), params);
}
