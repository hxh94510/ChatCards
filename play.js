"use strict";
const $ = (q) => document.querySelector(q),
  app = $("#app"),
  dlg = $("dialog"),
  modal = $("#modal"),
  { names: N, stats } = DB,
  C = new Array(stats.total),
  T = ["N", "R", "SR", "SSR", "UR"],
  D = ["抽象力", "攻击力", "含金量", "炸裂度", "梗潜力", "羞耻度"],
  saveKey = "chatcards.v1",
  id = new Map(),
  fmt = (n) => n.toLocaleString("zh-CN"),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  by = (i) => N[C[i][1]],
  price = [0, 0, 150, 400, 1200],
  dust = [1, 2, 5, 20, 100],
  xp = [1, 2, 5, 10, 50],
  icons = [
    "M3 5h18v15H3z M3 9h18 M12 11v7 M9 14h6",
    "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
    "M7 3h10v6a5 5 0 0 1-10 0z M7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 2v6m-5 1h10",
    "M3 10l2-7h14l2 7q-2 4-6 1-3 3-6 0-4 3-6-1M5 13v8h14v-8m-9 8v-6h4v6",
    "M3 9h18v4H3z M5 13v8h14v-8M12 9v12M12 9C1 9 5-2 12 9c7-11 11 0 0 0",
    "M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8m3-11q7 7 0 14",
    "M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6",
    "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  ];
const svg = (i) =>
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    icons[i] +
    '"/></svg>',
  B = (a, t, cl = "", dis = false) =>
    '<button data-a="' +
    a +
    '" class="' +
    cl +
    '" ' +
    (dis ? "disabled" : "") +
    ">" +
    t +
    "</button>",
  opts = (a, v) =>
    a
      .map(
        ([x, t]) =>
          '<option value="' +
          x +
          '" ' +
          (String(x) === String(v) ? "selected" : "") +
          ">" +
          esc(t) +
          "</option>",
      )
      .join(""),
  row = (x, y) => '<div class="row">' + x + y + "</div>",
  panel = (x) => '<section class="panel">' + x + "</section>",
  actions = (x) => '<div class="actions">' + x + "</div>";
const packs = {},
  labels = {},
  add = (k, n) => {
    packs[k] = T.map(() => []);
    labels[k] = n;
  };
add("base", "基础包");
N.forEach((n, i) => add("p" + i, n + "包"));
for (let y = 2023; y <= 2026; y++) add("y" + y, y + " 年包");
[
  "打工人",
  "游戏现场",
  "群友圈",
  "吃喝日常",
  "深夜发言",
  "抽象发言",
  "精准吐槽",
  "高含金量",
  "炸裂发言",
  "群聊金句",
  "自爆现场",
  "传世名言",
].forEach((n, i) => add("t" + i, n + "包"));
// The manifest contains exact counts per pack, tier and shard. No cards are sampled at build time.
const loaded = new Map(),
  requests = new Map(),
  occurrences = new Map();
const bucket = (key) => parseInt(key.slice(0, 2), 16) % DB.buckets;
const keyOK = (k) => typeof k === "string" && /^[0-9a-f]{16}$/.test(k);
const allBuckets = Array.from({ length: DB.buckets }, (_, i) => i);
const cache = globalThis.caches
  ?.open("chatcards-" + DB.version)
  .catch(() => null);
async function readPart(name) {
  const url = new URL(
    "data/" + DB.version + "/" + name + ".json",
    location.href,
  ).href;
  if (requests.has(url)) return requests.get(url);
  const task = (async () => {
    const store = await cache;
    const cached = await store?.match(url).catch(() => null);
    if (cached) {
      try {
        return await cached.json();
      } catch {
        await store.delete(url).catch(() => {});
      }
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), attempt ? 20000 : 12000);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          cache: attempt ? "reload" : "default",
        });
        if (!res.ok) throw Error("HTTP " + res.status);
        const data = await res.json();
        if (!Array.isArray(data)) throw Error("Invalid data");
        if (store)
          store
            .put(
              url,
              new Response(JSON.stringify(data), {
                headers: { "Content-Type": "application/json" },
              }),
            )
            .catch(() => {});
        return data;
      } catch (e) {
        if (attempt) throw e;
      } finally {
        clearTimeout(timer);
      }
    }
  })();
  requests.set(url, task);
  try {
    return await task;
  } finally {
    requests.delete(url);
  }
}
function ingest(rows) {
  const groups = {};
  for (const [i, c, tags, occ] of rows) {
    C[i] = c;
    id.set(c[0], i);
    if (occ) occurrences.set(i, occ);
    for (const k of ["base", "p" + c[1], ...tags]) {
      groups[k] ??= T.map(() => []);
      groups[k][c[5]].push(i);
    }
  }
  return groups;
}
async function loadBucket(b) {
  if (loaded.has(b)) return loaded.get(b);
  const rows = await readPart("c" + b);
  if (!loaded.has(b)) loaded.set(b, ingest(rows));
  return loaded.get(b);
}
async function many(numbers, progress, active = () => true) {
  let q = [...new Set(numbers)].filter((b) => !loaded.has(b)),
    total = q.length,
    done = 0,
    failed = false;
  progress?.(0, total);
  async function worker() {
    while (q.length && !failed && active()) {
      try {
        await loadBucket(q.shift());
        progress?.(++done, total);
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, total) }, worker));
}
const missingKeys = (keys) =>
  keys
    .filter(keyOK)
    .filter((k) => !id.has(k))
    .map(bucket)
    .filter((b) => !loaded.has(b));
const missingOwned = () => missingKeys([...Object.keys(S.owned), ...S.fav]);
let urReady = false;
async function loadUR() {
  if (!urReady) {
    ingest(await readPart("ur"));
    urReady = true;
  }
}
function loadedIDs() {
  return Array.from(id.values()).sort((a, b) => a - b);
}
function loading(done, total) {
  return (
    '<p role="status">正在读取卡片　' +
    done +
    " / " +
    total +
    '</p><progress max="' +
    Math.max(1, total) +
    '" value="' +
    done +
    '"></progress><p class="sub">已读取的数据会在本机复用，可以先返回开包。</p>'
  );
}
function failure(action) {
  return (
    "<p>网络较慢，部分卡片没有加载完成。</p>" + B(action, "重试", "primary")
  );
}
let listToken = 0,
  dealToken = 0,
  contextToken = 0;
for (const k of Object.keys(packs))
  packs[k] = DB.counts[k].map((a) => ({
    length: a.reduce((x, y) => x + y, 0),
  }));

const specials = Object.keys(packs)
    .slice(1)
    .filter((k) => packs[k].some((a) => a.length)),
  size = (k) => packs[k].reduce((n, a) => n + a.length, 0);
const fresh = () => ({
  version: 1,
  owned: {},
  fav: [],
  bag: { base: 10 },
  selected: "base",
  exp: 0,
  stars: 0,
  draws: 0,
  pity: [0, 0, 0],
  seen: false,
  chests: 0,
  free: 0,
  shelf: 0,
  taken: [],
  giftDay: "",
  gifts: [],
  received: [],
  sound: true,
  gold: 0,
  last: [],
  pending: -1,
  exchanges: 0,
});
function validate(s) {
  if (
    s?.version !== 1 ||
    !s.owned ||
    !s.bag ||
    !Array.isArray(s.pity) ||
    s.pity.length !== 3
  )
    throw Error("存档格式不匹配");
  let v = { ...fresh(), ...s };
  for (let x of [
    v.gold,
    v.exp,
    v.stars,
    v.draws,
    v.chests,
    v.free,
    v.shelf,
    v.exchanges,
    ...v.pity,
    ...Object.values(v.bag),
    ...Object.values(v.owned),
  ])
    if (!Number.isSafeInteger(x) || x < 0 || x > 1e14) throw Error("无效计数");
  if (
    !Object.hasOwn(packs, v.selected) ||
    Object.keys(v.bag).some((k) => !Object.hasOwn(packs, k))
  )
    throw Error("无效卡包");
  for (let k of ["fav", "last", "taken", "gifts", "received"])
    if (!Array.isArray(v[k]) || v[k].some((x) => typeof x !== "string"))
      throw Error("无效列表");
  if (
    !Number.isInteger(v.pending) ||
    v.pending < -1 ||
    v.pending > v.last.length
  )
    throw Error("无效进度");
  v.last = v.last.filter((k) => keyOK(k.split(":")[0]));
  if (!v.last.length) v.pending = -1;
  if (
    v.last.length > 10 ||
    v.last.some((x) => !/^([0-9a-f]{16}):(0|1|2|5|20|100)$/.test(x))
  )
    throw Error("无效结果");
  return v;
}
let S = fresh(),
  bad = false;
try {
  let raw = localStorage.getItem(saveKey);
  if (raw) S = validate(JSON.parse(raw));
} catch {
  bad = true;
}
let page = 0,
  filter = { q: "", n: "", t: "", mode: "owned", order: "recent" },
  pg = 0,
  busy = false,
  ac,
  timer;
const own = (i) => S.owned[C[i][0]] || 0,
  owned = () =>
    Object.keys(S.owned)
      .filter((k) => id.has(k))
      .map((k) => id.get(k)),
  level = () => 1 + Math.floor(S.exp / 10),
  day = () => new Date().toLocaleDateString("sv-SE"),
  num = (n) => String(n).padStart(2, "0"),
  clock = (n) => num(Math.floor(n / 60)) + ":" + num(n % 60);
function say(t) {
  let el = $("aside");
  (dlg.open ? dlg : document.body).append(el);
  el.textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 2700);
}
function save() {
  try {
    if (bad) throw Error();
    localStorage.setItem(saveKey, JSON.stringify(S));
  } catch {
    say("本地存档不可写，请到礼物页导出备份");
  }
}
function show(t, h) {
  modal.innerHTML = "<h2>" + t + "</h2>" + h;
  if (!dlg.open) dlg.showModal();
  fillMini(modal);
  dlg.scrollTop = 0;
}
dlg.addEventListener("close", () => document.body.append($("aside")));
dlg.addEventListener("click", (e) => {
  if (e.target === dlg) {
    let r = dlg.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dlg.close();
  }
});
function tone(r = 0) {
  if (!S.sound) return;
  try {
    ac ??= new AudioContext();
    ac.resume();
    for (let j = 0; j < 2 + r; j++) {
      let o = ac.createOscillator(),
        g = ac.createGain(),
        t = ac.currentTime + j * 0.065;
      o.frequency.value = 330 * [1, 1.25, 1.5, 2, 2.5, 3][j];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.065, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.3);
    }
  } catch {}
}
function odds() {
  let f = 1 - Math.exp(-0.0246 * (level() - 1));
  return [51 - 12 * f, 30, 14 + 6 * f, 4 + 4 * f, 1 + 2 * f];
}
function left() {
  return [10, 50, S.seen ? 80 : 50].map((v, i) => Math.max(1, v - S.pity[i]));
}
function collect(i) {
  let c = C[i],
    d = own(i) ? dust[c[5]] : 0;
  S.owned[c[0]] = own(i) + 1;
  S.stars += d;
  return d;
}
// Plan independently uniform draws against the complete pool. A failed download never consumes packs or pity.
function plan(k, n, paid) {
  const pool = packs[k],
    pity = S.pity.slice(),
    rolls = [];
  let seen = S.seen,
    exp = S.exp,
    best = -1;
  for (let j = 0; j < n; j++) {
    const floor = Math.min(
      pool.findLastIndex((x) => x.length),
      pity[2] + 1 >= (seen ? 80 : 50)
        ? 4
        : pity[1] >= 49 || (n === 10 && j === 9 && best < 3)
          ? 3
          : pity[0] >= 9
            ? 2
            : 0,
    );
    const f = 1 - Math.exp(-0.0246 * Math.floor(exp / 10));
    const weights = [51 - 12 * f, 30, 14 + 6 * f, 4 + 4 * f, 1 + 2 * f].map(
      (v, t) => (t >= floor && pool[t].length ? v : 0),
    );
    let r = Math.random() * weights.reduce((x, y) => x + y, 0),
      t = weights.findIndex((v) => (r -= v) < 0);
    if (t < 0) t = pool.findLastIndex((x) => x.length);
    let rank = Math.floor(Math.random() * pool[t].length),
      b = 0;
    while (rank >= DB.counts[k][t][b]) rank -= DB.counts[k][t][b++];
    rolls.push({ b, t, rank });
    best = Math.max(best, t);
    for (let l = 0; l < 3; l++) pity[l] = t >= l + 2 ? 0 : pity[l] + 1;
    if (t === 4) seen = true;
    if (!paid) exp += xp[t];
  }
  return { rolls, seen, exp, pity };
}
let previewRoll;
const rollKey = (k, n, paid) =>
  [k, n, paid, S.draws, S.exp, S.seen, ...S.pity].join("/");
function warm() {
  if (
    !S.bag[S.selected] ||
    S.pending >= 0 ||
    navigator.connection?.saveData ||
    busy
  )
    return;
  const key = rollKey(S.selected, 1, false);
  if (previewRoll?.key === key) return;
  const next = plan(S.selected, 1, false);
  previewRoll = { key, next };
  setTimeout(() => {
    if (previewRoll?.key === key) loadBucket(next.rolls[0].b).catch(() => {});
  }, 350);
}
async function openPack(n, cost = 0) {
  const k = S.selected,
    paid = cost > 0,
    original = S;
  if (busy || S.pending >= 0 || (paid ? S.stars < cost : !(S.bag[k] >= n)))
    return;
  busy = true;
  window.scrollTo(0, 0);
  if (S.sound)
    try {
      ac ??= new AudioContext();
      ac.resume();
    } catch {}
  const key = rollKey(k, n, paid),
    next = previewRoll?.key === key ? previewRoll.next : plan(k, n, paid);
  let committed = false;
  const hint = $(".hint");
  app.setAttribute("aria-busy", "true");
  try {
    await many(
      next.rolls.map((r) => r.b),
      (done, total) => {
        if (hint && total)
          hint.textContent =
            "正在取卡　" + done + " / " + total + "　·　请稍候";
      },
    );
    if (S !== original || key !== rollKey(k, n, paid)) return;
    const cards = next.rolls.map(({ b, t, rank }) => loaded.get(b)[k][t][rank]);
    if (cards.some((i) => !C[i])) throw Error("Missing card");
    if (paid) {
      S.stars -= cost;
      S.exchanges++;
    } else S.bag[k] -= n;
    S.chests += Math.floor(next.exp / 10) - Math.floor(S.exp / 10);
    S.exp = next.exp;
    S.pity = next.pity;
    S.seen = next.seen;
    S.draws += n;
    S.last = cards.map((i) => C[i][0] + ":" + collect(i));
    S.pending = n === 10 && S.quick ? n : 0;
    previewRoll = null;
    save();
    committed = true;
    document.body.classList.add("opening");
    await PackFX.tear($(".pack"), Math.max(...next.rolls.map((r) => r.t)));
  } catch (e) {
    console.error(e);
    say(
      committed
        ? "演出中断，已保留抽卡结果"
        : "取卡失败，未扣卡包或星辰，请重试",
    );
  } finally {
    app.removeAttribute("aria-busy");
    document.body.classList.remove("opening");
    busy = false;
    lastScene = "";
    render();
  }
}

const last = (j) => id.get(S.last[j].split(":")[0]),
  tag = (j) =>
    +S.last[j].split(":")[1]
      ? "重复 · ✦ +" + S.last[j].split(":")[1]
      : "首次收录";
function card(i, anim = false) {
  let [k, n, t, at, count, r, v, tags] = C[i],
    len = [...t].length,
    fs =
      len <= 8
        ? 14
        : len <= 20
          ? 10.8
          : len <= 38
            ? 8.6
            : len <= 64
              ? 7
              : len <= 92
                ? 5.8
                : 4.7;
  return (
    '<button data-a="detail ' +
    i +
    '" class="card r' +
    r +
    (anim ? " reveal" : "") +
    '">' +
    row(
      '<b class="rar">' + T[r] + "</b>",
      '<span class="serial">#' + k.slice(0, 6).toUpperCase() + "</span>",
    ) +
    '<div class="quote" style="--size:' +
    fs +
    'cqw">' +
    esc(t) +
    '</div><div class="by"><span class="avatar" style="--a:' +
    n * 137 +
    '">' +
    N[n].slice(-1) +
    "</span><div>" +
    N[n] +
    '<div class="date">' +
    at +
    '</div></div></div><div class="cardfoot"><span>' +
    esc(tags[0]) +
    "</span><span>✦ " +
    v[3] +
    " 炸裂</span></div></button>"
  );
}
function radar(v) {
  let pt = (j, r) => [
      170 + Math.sin((j * Math.PI) / 3) * r,
      136 - Math.cos((j * Math.PI) / 3) * r,
    ],
    poly = (r) => D.map((_, j) => pt(j, r)).join(" ");
  return (
    '<svg class="radar" viewBox="0 0 340 282">' +
    [90, 72, 54, 36, 18]
      .map(
        (r) =>
          '<polygon points="' + poly(r) + '" fill="#f8f7ff" stroke="#d9d4f3"/>',
      )
      .join("") +
    D.map(
      (_, j) => '<path d="M170 136L' + pt(j, 90) + '" stroke="#d9d4f3"/>',
    ).join("") +
    '<polygon points="' +
    v.map((x, j) => pt(j, x * 0.9)).join(" ") +
    '" fill="#7360ea55" stroke="#6048cc" stroke-width="2.5"/>' +
    D.map((s, j) => {
      let [x, y] = pt(j, 124);
      return (
        '<text x="' +
        x +
        '" y="' +
        (y + 3) +
        '" text-anchor="middle" font-size="13" fill="#3e366e">' +
        s +
        " " +
        v[j] +
        "</text>"
      );
    }).join("") +
    "</svg>"
  );
}
function eSame(i) {
  return modal.querySelector(".card")?.dataset.a === "detail " + i;
}
function detail(i) {
  let [k, n, t, at, count, r, v, tags] = C[i];
  show(
    T[r] + " · " + N[n],
    card(i) +
      '<div class="center">' +
      tags.map((t) => '<span class="tag">' + esc(t) + "</span>").join("") +
      "</div>" +
      (t.length > 55 || t.includes("\n")
        ? '<p class="full">' + esc(t) + "</p>"
        : "") +
      '<p class="center sub">发过 ' +
      count +
      " 次 · 已收录 " +
      own(i) +
      " 次 · " +
      at +
      "</p>" +
      actions(
        B("context " + i, "查看案发现场", "primary") +
          B("fav " + i, S.fav.includes(k) ? "★ 已收藏" : "☆ 收藏"),
      ) +
      radar(v) +
      '<p class="sub center">直白粗俗的用词会提高炸裂度，短句也能出高稀有度。六维仅供娱乐。</p>' +
      actions(
        B("share " + i, "生成礼物码", "", !own(i) || S.received.includes(k)) +
          B("poster " + i, "保存卡图"),
      ),
  );
}
async function context(i, pos = 0) {
  const token = ++contextToken,
    c = C[i],
    occ = occurrences.get(i) || [[c[8], 0]],
    p = occ[pos][0],
    part = Math.floor(p / DB.window),
    lo = Math.max(0, part * DB.window - 5),
    idx = p - lo;
  const time = (m) =>
    new Date(Date.UTC(2020, 0, 1) + m * 60000)
      .toISOString()
      .slice(0, 16)
      .replace("T", " ");
  show("案发现场", '<p id="context-wait">正在读取附近发言…</p>');
  const current = () =>
    token === contextToken && dlg.open && $("#context-wait");
  try {
    const rows = await readPart("l" + part);
    if (!current()) return;
    let start = Math.max(0, idx - 5);
    show(
      "案发现场",
      '<p class="sub">仅显示前后半小时内各最多 5 条已清洗发言。中间可能有被过滤的消息。</p>' +
        row(
          B("detail " + i, "← 台词"),
          occ.length > 1
            ? '<select id="occ" data-i="' +
                i +
                '">' +
                opts(
                  occ.map(([, m], j) => [j, time(m)]),
                  pos,
                ) +
                "</select>"
            : "",
        ) +
        rows
          .slice(start, idx + 6)
          .map(([m, n, t], j) =>
            Math.abs(m - rows[idx][0]) > 30
              ? ""
              : '<div class="chat ' +
                (j + start === idx ? "active" : "") +
                '"><small>' +
                N[n] +
                " · " +
                time(m) +
                "</small><p>" +
                esc(t) +
                "</p></div>",
          )
          .join(""),
    );
  } catch {
    if (current()) show("案发现场", failure("context " + i));
  }
}
const chestIcon =
  '<svg viewBox="0 0 44 40" width="35" height="33" aria-hidden="true"><defs><linearGradient id="lid" x2="0" y2="1"><stop stop-color="#ae8afe"/><stop offset=".45" stop-color="#6848b4"/><stop offset="1" stop-color="#302054"/></linearGradient><linearGradient id="trim" x2=".15" y2="1"><stop stop-color="#fff9c8"/><stop offset=".5" stop-color="#efb33f"/><stop offset="1" stop-color="#99532b"/></linearGradient></defs><g stroke="#774224" stroke-width="1"><rect x="4" y="15" width="36" height="21" rx="4" fill="url(#lid)"/><path d="M4 20V13Q4 6 11 6H33Q40 6 40 13V20Z" fill="url(#lid)"/><path fill="url(#trim)" d="M9 6h4v29H9zm22 0h4v29h-4zM3 17h38v5H3zm2 15h34v4H5z"/><path fill="#ffdd72" d="m22 12 7 7-7 9-7-9z"/><path fill="#ed7cff" d="m22 16 3.5 3.5-3.5 5-3.5-5z"/></g></svg>';
const tierList = (k) => T.filter((_, j) => packs[k][j].length);
const mini = (k, count = 1) =>
  '<span class="mini-foil" data-foil="' +
  k +
  '" data-count="' +
  count +
  '" aria-hidden="true"></span>';
function fillMini(root) {
  for (const slot of root.querySelectorAll("[data-foil]:empty")) {
    let k = slot.dataset.foil;
    slot.append(
      PackFX.thumb(k, labels[k], Number(slot.dataset.count), tierList(k)),
    );
  }
}
function available() {
  return Object.keys(S.bag).filter((k) => S.bag[k] > 0);
}
function home() {
  if (S.pending >= 0) return result();
  let k = S.selected,
    n = S.bag[k] || 0,
    options = available(),
    canCycle = options.length > 1 || (!n && options.length);
  return (
    '<div class="home">' +
    '<header class="mast"><h1><em>十万</em>分之一</h1><p>老田的嫡系们 · 群聊语录收藏</p>' +
    B("sound", svg(S.sound ? 5 : 6), "round") +
    "</header>" +
    '<div class="level">' +
    B("odds", "Lv. " + level() + " <small>ⓘ</small>", "lv-button bare") +
    '<div class="cells" role="meter" aria-label="本级经验" aria-valuemax="10" aria-valuenow="' +
    (S.exp % 10) +
    '" title="' +
    (S.exp % 10) +
    ' / 10">' +
    Array.from(
      { length: 10 },
      (_, i) => '<i class="' + (i < S.exp % 10 ? "filled" : "") + '"></i>',
    ).join("") +
    "</div>" +
    B(
      "chest",
      chestIcon + (S.chests ? "<b>" + S.chests + "</b>" : ""),
      "treasure bare" + (S.chests ? " ready" : ""),
    ) +
    "</div>" +
    '<div class="stage">' +
    (canCycle
      ? B("cycle -1", "‹", "cycle prev-pack") +
        B("cycle 1", "›", "cycle next-pack")
      : "") +
    '<div class="foil-slot"><button class="pack" aria-label="' +
    (n ? "撕开" + labels[k] : "选择卡包") +
    '"></button>' +
    B("bag", "×" + n, "stock") +
    "</div></div>" +
    '<div class="pack-tools">' +
    B("bag", labels[k] + "　⌄", "bag-link bare") +
    '<p class="hint">' +
    (n ? "横向撕开封口，或轻点卡包" : "当前卡包已用完，换一包继续") +
    "</p>" +
    actions(
      n
        ? B("open 1", "开一包", "primary big") +
            B("open 10", "十连", "big", n < 10)
        : B("bag", "换卡包") + B("nav 3", "去市场领包", "primary"),
    ) +
    '<div class="under">' +
    B("mode", S.quick ? "十连 · 快速" : "十连 · 逐张", "bare mode") +
    "<span>·</span>" +
    B("odds", "距 UR 保底 " + left()[2] + " 抽", "bare") +
    "<span>·</span>" +
    B("backup", "存档与说明", "bare") +
    "</div></div></div>"
  );
}
function face(i) {
  let [key, n, t, at, count, r, v, tags] = C[i],
    len = [...t].length;
  let scale =
    len < 10
      ? 12
      : len <= 23
        ? 9
        : len <= 38
          ? 7.3
          : len <= 60
            ? 6.1
            : len <= 90
              ? 5.1
              : 4.4;
  return (
    '<button data-a="detail ' +
    i +
    '" class="card full-face r' +
    r +
    '"><div class="speech"><span class="foil-no">NO. ' +
    key.slice(0, 6).toUpperCase() +
    '</span><div class="quote" style="--size:' +
    scale +
    'cqw">' +
    esc(t) +
    "</div></div>" +
    '<div class="profile"><div class="by"><span class="rar">' +
    T[r] +
    "</span><strong>" +
    N[n] +
    '</strong><span class="avatar" style="--a:' +
    n * 137 +
    '">' +
    N[n].slice(-1) +
    '</span></div><div class="date">' +
    at +
    "　·　发过 " +
    count +
    " 次</div>" +
    '<div class="traits">' +
    tags.map((t) => "<span>" + esc(t) + "</span>").join("") +
    "</div>" +
    radar(v) +
    "</div></button>"
  );
}
function result() {
  let j = S.pending,
    n = S.last.length;
  if (j >= n) {
    let fresh = S.last.filter((x) => x.endsWith(":0")).length,
      dustGain = S.last.reduce((a, x) => a + Number(x.split(":")[1]), 0);
    return (
      '<section class="ten-page"><h2>十连收获</h2><p class="sub">新收录 ' +
      fresh +
      " 张　·　星辰 +" +
      dustGain +
      '</p><div class="grid ten-grid">' +
      S.last
        .map(
          (_, i) =>
            "<div>" +
            card(last(i)) +
            '<div class="center sub">' +
            tag(i) +
            "</div></div>",
        )
        .join("") +
      "</div>" +
      actions(
        B("done", "返回开包", "primary") +
          B("again 10", "再来十连", "", !(S.bag[S.selected] >= 10)),
      ) +
      "</section>"
    );
  }
  let i = last(j),
    loved = S.fav.includes(C[i][0]);
  return (
    '<div class="result center"><div class="reveal-head"><span class="new">' +
    tag(j) +
    "</span>" +
    (n > 1 ? "<b>" + (j + 1) + " / " + n + "</b>" : "") +
    B(
      "heart " + i,
      loved ? "♥" : "♡",
      "round heart" + (loved ? " loved" : ""),
    ) +
    "</div>" +
    face(i) +
    '<p class="sub gesture">' +
    (n > 1 ? "左右滑动换卡 · " : "") +
    "点卡片查看案发现场</p>" +
    actions(
      n === 1
        ? B("done", "返回开包") +
            B("again 1", "下一包　→", "primary", !S.bag[S.selected])
        : B("skip", "全部揭晓") +
            B("next", j === n - 1 ? "查看全部　→" : "下一张　→", "primary"),
    ) +
    "</div>"
  );
}
let lastScene = "",
  turn = 0;
function hookScene() {
  let p = $(".pack"),
    res = $(".result"),
    grid = $(".ten-grid"),
    scene = res || grid ? S.last.join("|") + "/" + S.pending : "";
  if (p) {
    const k = S.selected;
    PackFX.mount(p, {
      key: k,
      label: labels[k],
      count: 1,
      tiers: tierList(k),
      sound: () => S.sound,
      onOpen: () => act("open", "1"),
    });
    for (let [sel, title] of [
      [".prev-pack", "上一个卡包"],
      [".next-pack", "下一个卡包"],
      [".treasure", "升级宝箱 " + S.chests],
      [".stock", "我的卡包，当前剩余 " + (S.bag[k] || 0) + " 包"],
    ])
      $(sel)?.setAttribute("aria-label", title);
    if (turn && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      $(".foil-slot").animate(
        [
          {
            opacity: 0,
            transform:
              "translateX(" + turn * 55 + "px) rotate(" + turn * 7 + "deg)",
          },
          { opacity: 1, transform: "none" },
        ],
        { duration: 360, easing: "cubic-bezier(.16,.8,.2,1)" },
      );
    turn = 0;
  }
  if (res || grid) {
    let tier = grid
      ? Math.max(...S.last.map((_, j) => C[last(j)][5]))
      : C[last(S.pending)][5];
    if (res) $(".heart").setAttribute("aria-label", "收藏这张卡");
    if (grid && S.quick && scene !== lastScene) highlight(grid);
    RevealFX.mount(res || grid, {
      tier,
      index: S.pending,
      total: S.last.length,
      summary: !!grid,
      animate: scene !== lastScene,
      onNext: () => {
        if (!dlg.open && res?.isConnected)
          act(S.last.length === 1 ? "done" : "next");
      },
    });
  }
  lastScene = scene;
  fillMini(app);
}
document.addEventListener("revealimpact", (e) => {
  if (!e.detail.summary || e.detail.index % 3 === 0)
    tone(e.detail.summary ? 0 : e.detail.tier);
});
document.addEventListener("keydown", (e) => {
  if (
    dlg.open ||
    busy ||
    page !== 0 ||
    e.repeat ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  if (S.pending < 0 && available().length)
    act("cycle", e.key === "ArrowLeft" ? "-1" : "1");
  else if (S.pending >= 0 && S.pending < S.last.length && S.last.length > 1)
    act("next");
});

// A quick ten-pull highlights the best card, then returns it to its slot.
let spotlightTimer,
  spotlightActive = false;
function cancelSpotlight() {
  clearTimeout(spotlightTimer);
  spotlightActive = false;
  $(".spotlight")?.remove();
}
function highlight(grid) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let best = 0;
  for (let j = 1; j < S.last.length; j++)
    if (C[last(j)][5] > C[last(best)][5]) best = j;
  let i = last(best),
    tier = C[i][5];
  if (tier < 3) return;
  spotlightActive = true;
  spotlightTimer = setTimeout(() => {
    if (!grid.isConnected || dlg.open || !spotlightActive) return;
    let layer = document.createElement("div");
    layer.className = "spotlight shine-" + tier;
    layer.innerHTML =
      '<div class="feature"><b>✦　' +
      T[tier] +
      "　✦</b>" +
      card(i) +
      "<span>轻点收起</span></div>";
    let tile = grid.querySelectorAll(".card")[best],
      big = layer.querySelector(".card");
    big.removeAttribute("data-a");
    big.setAttribute("aria-label", "收起稀有卡展示");
    document.body.append(layer);
    tone(tier);
    big.animate(
      [
        {
          transform: "perspective(900px) rotateY(88deg) scale(.42)",
          opacity: 0.25,
        },
        {
          transform: "perspective(900px) rotateY(-6deg) scale(1.06)",
          offset: 0.76,
        },
        { transform: "none" },
      ],
      { duration: 470, easing: "ease-out" },
    );
    let leaving = false;
    function land() {
      if (leaving || !layer.isConnected) return;
      leaving = true;
      clearTimeout(spotlightTimer);
      let a = big.getBoundingClientRect(),
        b = tile.getBoundingClientRect();
      let dx = b.x + b.width / 2 - a.x - a.width / 2,
        dy = b.y + b.height / 2 - a.y - a.height / 2;
      big.animate(
        [
          { transform: "none" },
          {
            transform:
              "translate(" +
              dx +
              "px," +
              dy +
              "px) scale(" +
              b.width / a.width +
              ")",
          },
        ],
        { duration: 340, easing: "cubic-bezier(.3,0,.45,1)", fill: "forwards" },
      );
      layer.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 350,
        fill: "forwards",
      });
      spotlightTimer = setTimeout(cancelSpotlight, 360);
    }
    layer.addEventListener("click", (e) => {
      e.stopPropagation();
      land();
    });
    spotlightTimer = setTimeout(land, tier === 4 ? 2250 : 1550);
  }, 1190);
}
document.addEventListener(
  "pointerdown",
  () => {
    if (spotlightActive && !$(".spotlight")) cancelSpotlight();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if ($(".spotlight") && ["Escape", "Enter", " "].includes(e.key)) {
    e.preventDefault();
    cancelSpotlight();
  }
});

function album() {
  let a = owned();
  return (
    row(
      "<h2>台词图鉴</h2>",
      "<b>" + fmt(a.length) + " / " + fmt(C.length) + "</b>",
    ) +
    '<div class="bar">' +
    T.map(
      (t, j) =>
        '<i title="' +
        t +
        '" class="' +
        (a.some((i) => C[i][5] === j) ? "" : "off") +
        '"></i>',
    ).join("") +
    '</div><div class="filters"><input id="search" placeholder="搜索原话、特性或编号" value="' +
    esc(filter.q) +
    '"><select id="n">' +
    opts([["", "全部群友"], ...N.map((n, i) => [i, n])], filter.n) +
    '</select><select id="t">' +
    opts([["", "全部等级"], ...T.map((t, i) => [i, t])], filter.t) +
    '</select><select id="mode">' +
    opts(
      [
        ["owned", "已收录"],
        ["fav", "收藏"],
        ["all", "全部图鉴"],
        ["preview", "浏览全池"],
      ],
      filter.mode,
    ) +
    '</select><select id="order">' +
    opts(
      [
        ["recent", "默认顺序"],
        ["rare", "稀有优先"],
        ["time", "最近发言"],
        ["hot", "炸裂优先"],
      ],
      filter.order,
    ) +
    '</select></div><div id="album"></div>'
  );
}
async function list() {
  const token = ++listToken,
    el = $("#album"),
    current = () => token === listToken && el?.isConnected;
  if (!current()) return;
  try {
    if (filter.mode === "owned" || filter.mode === "fav") {
      if (missingOwned().length)
        await many(
          missingOwned(),
          (d, n) => {
            if (current()) el.innerHTML = loading(d, n);
          },
          current,
        );
    } else if (filter.t === "4") {
      if (!urReady) {
        el.innerHTML = "<p>正在读取 UR…</p>";
        await loadUR();
      }
    } else if (loaded.size < DB.buckets) {
      await many(
        allBuckets,
        (d, n) => {
          if (current()) {
            el.innerHTML = loading(d, n);
            if (d && d % 8 === 0) paintList(el, loading(d, n));
          }
        },
        current,
      );
    }
    if (current()) paintList(el, "");
  } catch {
    if (current()) el.innerHTML = failure("retryList");
  }
}
function paintList(el, notice) {
  let a =
    filter.mode === "owned"
      ? owned().reverse()
      : filter.mode === "fav"
        ? S.fav.filter((k) => id.has(k)).map((k) => id.get(k))
        : loadedIDs();
  let q = filter.q.trim().toLowerCase().replace(/^#/, "");
  a = a.filter((i) => {
    let [k, n, t, , , r, , tags] = C[i];
    return (
      (filter.n === "" || n == filter.n) &&
      (filter.t === "" || r == filter.t) &&
      (!q ||
        k.startsWith(q) ||
        t.toLowerCase().includes(q) ||
        tags.join("").includes(q))
    );
  });
  if (filter.order === "rare") a.sort((x, y) => C[y][5] - C[x][5]);
  if (filter.order === "time") a.sort((x, y) => C[y][3].localeCompare(C[x][3]));
  if (filter.order === "hot") a.sort((x, y) => C[y][6][3] - C[x][6][3]);
  let pages = Math.max(1, Math.ceil(a.length / 30));
  pg = Math.min(pg, pages - 1);
  let pager = actions(
    B("prev", "上一页", "compact", pg === 0) +
      "<span>" +
      (pg + 1) +
      " / " +
      pages +
      "</span>" +
      B("more", "下一页", "compact", pg === pages - 1),
  );
  el.innerHTML =
    notice +
    "<small>匹配 " +
    fmt(a.length) +
    " 张" +
    (filter.mode === "preview"
      ? " · 可查看未抽到的原话，浏览不会计入收集"
      : "") +
    "</small>" +
    (a.length
      ? pager +
        '<div class="grid">' +
        a
          .slice(pg * 30, pg * 30 + 30)
          .map((i) =>
            filter.mode === "all" && !own(i)
              ? '<div class="locked"><b>?</b>' +
                by(i) +
                " · " +
                T[C[i][5]] +
                "</div>"
              : card(i),
          )
          .join("") +
        "</div>" +
        pager
      : panel("暂无匹配台词。可以切换到「浏览全池」查看原话。"));
}
function trophies() {
  let a = owned(),
    p = N.map((_, n) => a.filter((i) => C[i][1] === n).length),
    t = T.map((_, r) => a.filter((i) => C[i][5] === r).length),
    tasks = [
      ["初次开包", S.draws, 1],
      ["百里挑一", S.draws, 100],
      ["千言万语", S.draws, 1000],
      ["全员到齐", p.filter(Boolean).length, N.length],
      ["传世名言", t[4], 1],
      ["群史研究员", t[4], 10],
      ["五色齐聚", t.filter(Boolean).length, 5],
      ["收藏家", a.length, 500],
      ["星辰商人", S.exchanges, 10],
      ["礼尚往来", S.received.length, 1],
    ];
  return (
    "<h2>奖杯</h2><p>累计 " +
    fmt(S.draws) +
    " 抽 · 已解锁 " +
    tasks.filter(([, v, n]) => v >= n).length +
    " / " +
    tasks.length +
    " 枚</p>" +
    panel(
      tasks
        .map(([s, v, n]) =>
          row(
            '<b class="' +
              (v >= n ? "gold" : "dim") +
              '">' +
              (v >= n ? "🏆 " : "◇ ") +
              s +
              "</b>",
            "<span>" + Math.min(v, n) + " / " + n + "</span>",
          ),
        )
        .join(""),
    ) +
    "<h3>稀有度收集</h3>" +
    panel(
      T.map((s, i) => row(s, t[i] + " / " + fmt(packs.base[i].length))).join(
        "",
      ),
    ) +
    "<h3>群友语录集</h3>" +
    panel(
      N.map((s, i) =>
        row(B("person " + i, s, "bare"), p[i] + " / " + fmt(size("p" + i))),
      ).join(""),
    )
  );
}
function refresh() {
  let time = Math.floor(Date.now() / 300000);
  if (S.shelf !== time) {
    S.shelf = time;
    S.taken = [];
  }
  if (S.giftDay !== day()) {
    S.giftDay = day();
    S.gifts = [];
  }
}
function shelf() {
  let l = specials.filter((k) => k !== "t11"),
    a = [],
    s = S.shelf;
  while (a.length < 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    a.push(l.splice(s % l.length, 1)[0]);
  }
  return a;
}
const people = () => [0, 1, 2].map((j) => "p" + ((S.shelf * 3 + j) % N.length));
function goldNeed() {
  let n = S.gold;
  return n < 10
    ? 10
    : n < 100
      ? 20 * (1 + Math.floor(n / 20))
      : n < 250
        ? 100 + 30 * (1 + Math.floor((n - 100) / 30))
        : n < 500
          ? 250 + 50 * (1 + Math.floor((n - 250) / 50))
          : n + 100;
}
function market() {
  refresh();
  return (
    row("<h2>市场</h2>", '<b class="gold">✦ ' + fmt(S.stars) + " 星辰</b>") +
    panel(
      row(
        mini("base") +
          "<div><b>基础包 × 5</b><br><small>每 2 分钟可领一次</small></div>",
        B("free", "免费领取", "primary free"),
      ) +
        row(
          mini("t11") +
            "<div><b>传世名言包</b><br><small>仅含 SSR 和 UR · Lv. " +
            goldNeed() +
            " 可领</small></div>",
          B("gold", "领取 1 包", "compact", level() < goldNeed()),
        ),
    ) +
    '<h3>轮换货架　<small id="tick"></small></h3>' +
    panel(
      shelf()
        .map((k) =>
          row(
            mini(k) + "<b>" + labels[k] + "</b>",
            B(
              "claim " + k,
              S.taken.includes(k) ? "已领取" : "领取 1 包",
              "compact",
              S.taken.includes(k),
            ),
          ),
        )
        .join(""),
    ) +
    '<h3>星辰商店</h3><p class="sub">重复卡自动转为星辰。星辰十连累计保底，不增加经验。</p>' +
    panel(
      ["base", ...people()]
        .map((k) =>
          row(
            mini(k, 10) + "<b>" + labels[k] + "十连</b>",
            B("buy " + k, "✦ 100", "compact", S.stars < 100),
          ),
        )
        .join("") +
        row("自选群友十连", B("choose", "✦ 150", "compact")) +
        row("指定兑换 SR 及以上", B("deal", "选择台词", "compact")),
    ) +
    actions(B("bag", "我的卡包"))
  );
}
function tick() {
  if (!$("#tick")) return;
  if (S.shelf !== Math.floor(Date.now() / 300000)) {
    render();
    return;
  }
  $("#tick").textContent =
    clock(Math.ceil(((S.shelf + 1) * 300000 - Date.now()) / 1000)) + " 后刷新";
  let b = $(".free"),
    s = Math.ceil((S.free - Date.now()) / 1000);
  b.disabled = s > 0;
  b.textContent = s > 0 ? clock(s) : "免费领取";
}
setInterval(tick, 1000);
async function shopList() {
  const token = ++dealToken,
    el = $("#deals"),
    current = () => token === dealToken && dlg.open && el?.isConnected;
  try {
    if ($("#dr").value === "4") {
      if (!urReady) {
        el.innerHTML = "正在读取 UR…";
        await loadUR();
      }
    } else if (loaded.size < DB.buckets)
      await many(
        allBuckets,
        (d, n) => {
          if (current() && (!d || d % 6 === 0)) paintDeals(loading(d, n));
        },
        current,
      );
    if (current()) paintDeals("");
  } catch {
    if (current()) el.innerHTML = failure("retryDeal");
  }
}
function paintDeals(notice) {
  let q = $("#dq").value.trim().toLowerCase().replace(/^#/, ""),
    r = +$("#dr").value,
    a = loadedIDs()
      .filter((i) => C[i][5] === r)
      .filter(
        (i) =>
          !own(i) &&
          (!q ||
            by(i).includes(q) ||
            C[i][2].toLowerCase().includes(q) ||
            C[i][0].startsWith(q)),
      );
  $("#deals").innerHTML =
    notice +
    "<small>匹配 " +
    fmt(a.length) +
    " 张 · 显示前 40 张，可输入原话缩小范围</small>" +
    a
      .slice(0, 40)
      .map((i) =>
        B(
          "redeem " + i,
          esc(C[i][2]) + "<small>" + by(i) + " · ✦ " + price[r] + "</small>",
          "",
          S.stars < price[r],
        ),
      )
      .join("");
}
function gifts() {
  refresh();
  return (
    "<h2>礼物</h2>" +
    panel(
      '<h3>领取群友的台词</h3><p class="sub">每天最多领取 3 份，今天已领 ' +
        S.gifts.length +
        ' 份。礼物码仅适用于同一套卡池。</p><div class="filters"><input id="code" maxlength="60" placeholder="粘贴 CC 开头的礼物码">' +
        B("receive", "领取", "primary") +
        "</div>",
    ) +
    panel(
      "<h3>送一张卡</h3><p>在图鉴中打开已抽到的卡片，生成礼物码。赠送不会消耗自己的卡片。</p>" +
        B("nav 1", "去图鉴"),
    ) +
    panel(row("本地进度与数据", B("backup", "存档与说明")))
  );
}
function backup() {
  show(
    "存档与说明",
    "<p>十万分之一 · 老田的嫡系们</p><p>" +
      stats.start.slice(0, 10) +
      " 至 " +
      stats.end.slice(0, 10) +
      "，共 " +
      N.length +
      " 人、" +
      fmt(C.length) +
      " 张卡。同一人的相同原话合并，时间按首次出现记录。</p><p>公开版使用群昵称，卡池及上下文可被下载。来源过滤和六维初评使用规则，可能误收、漏收或误判。头像使用昵称末字。部分疑似私人信息已隐藏。分享前请检查原话和隐私。</p><p>进度保存在当前浏览器，换设备、移动文件或清理浏览器前请导出。存档只包含进度，恢复时还需要同一套游戏文件。</p>" +
      actions(B("export", "导出存档", "primary") + B("import", "导入存档")) +
      '<input id="file" type="file" accept=".json" hidden><p class="sub">玩法参考《四万分之一》和《1000亿分之一》。本项目独立实现。</p>',
  );
}
function download(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function poster(i) {
  let [k, n, t, at, , r, v, tags] = C[i],
    cv = document.createElement("canvas");
  cv.width = 800;
  cv.height = 1120;
  let g = cv.getContext("2d"),
    col = ["#566880", "#2054ab", "#6927a9", "#9e580b", "#ac236c"][r],
    gr = g.createLinearGradient(0, 0, 800, 1100);
  gr.addColorStop(0, "#fff");
  gr.addColorStop(
    0.52,
    ["#ecf0fa", "#dbedff", "#ecdeff", "#fff1bd", "#ffd8ef"][r],
  );
  gr.addColorStop(1, r === 4 ? "#c5f8fa" : "#fff");
  g.fillStyle = col;
  g.fillRect(0, 0, 800, 1120);
  g.fillStyle = gr;
  g.fillRect(14, 14, 772, 1092);
  g.fillStyle = col;
  g.font = "italic bold 72px Arial";
  g.fillText(T[r], 68, 115);
  g.font = "26px monospace";
  g.fillText("#" + k.slice(0, 6), 590, 110);
  let lines = [],
    fs = 72;
  for (; fs >= 18; fs -= 2) {
    g.font = "bold " + fs + "px Microsoft YaHei";
    lines = [""];
    for (let ch of t) {
      if (ch === "\n" || g.measureText(lines.at(-1) + ch).width > 640)
        lines.push("");
      if (ch !== "\n") lines[lines.length - 1] += ch;
    }
    if (lines.length * fs * 1.48 < 570) break;
  }
  g.textAlign = "center";
  g.fillStyle = "#232140";
  lines.forEach((s, j) =>
    g.fillText(s, 448 + (j - (lines.length - 1) / 2) * fs * 1.48, 644),
  );
  g.font = "bold 39px Microsoft YaHei";
  g.fillText(N[n], 400, 808);
  g.font = "26px Microsoft YaHei";
  g.fillText(at + "　·　" + tags[0], 400, 862);
  g.fillStyle = col;
  for (let j = 0; j < 6; j++)
    g.fillText(
      D[j] + " " + v[j],
      180 + (j % 3) * 220,
      940 + Math.floor(j / 3) * 48,
    );
  g.fillText("十万分之一   /   群聊典藏", 400, 1060);
  cv.toBlob((b) => download(b, "台词-" + k + ".png"));
}
let viewToken = 0;
function render() {
  const token = ++viewToken;
  const need =
    page === 0 && S.pending >= 0
      ? missingKeys(S.last.map((k) => k.split(":")[0]))
      : page === 2 || page === 1
        ? missingOwned()
        : [];
  if (need.length) {
    RevealFX.clear();
    cancelSpotlight();
    $("nav").innerHTML = ["开包", "图鉴", "奖杯", "市场", "礼物"]
      .map((s, j) => B("nav " + j, svg(j) + s, page === j ? "on" : ""))
      .join("");
    many(
      need,
      (d, n) => {
        if (token === viewToken) app.innerHTML = loading(d, n);
      },
      () => token === viewToken,
    )
      .then(() => {
        if (token !== viewToken) return;
        if (page === 0 && S.last.some((k) => !id.has(k.split(":")[0]))) {
          app.innerHTML = panel(
            "这份存档中的卡片不在当前卡池。" + B("done", "返回开包"),
          );
          return;
        }
        render();
      })
      .catch(() => {
        if (token === viewToken) app.innerHTML = failure("retryView");
      });
    return;
  }
  document.body.classList.toggle(
    "rare",
    page === 0 &&
      S.pending >= 0 &&
      S.pending < S.last.length &&
      C[last(S.pending)][5] >= 3,
  );
  cancelSpotlight();
  RevealFX.clear();
  app.innerHTML = [home, album, trophies, market, gifts][page]();
  $("nav").innerHTML = ["开包", "图鉴", "奖杯", "市场", "礼物"]
    .map((s, j) => B("nav " + j, svg(j) + s, page === j ? "on" : ""))
    .join("");
  if (page === 1) list();
  if (page === 3) tick();
  hookScene();
  if (page === 0) warm();
  let snd = $("[data-a=sound]");
  if (snd) snd.setAttribute("aria-label", S.sound ? "关闭音效" : "开启音效");
}
function go(n) {
  if (dlg.open) dlg.close();
  page = n;
  render();
  window.scrollTo(0, 0);
}
function give(k, n = 1) {
  S.bag[k] = (S.bag[k] || 0) + n;
}
function bag() {
  show(
    "我的卡包",
    '<p class="sub">选择要打开的卡包。市场可领取更多。</p><div class="list">' +
      Object.keys(S.bag)
        .filter((k) => S.bag[k] > 0)
        .map((k) =>
          B(
            "select " + k,
            mini(k) +
              "<span>" +
              labels[k] +
              " × " +
              S.bag[k] +
              "<small>" +
              fmt(size(k)) +
              " 张可抽 · " +
              T.filter((_, j) => packs[k][j].length).join(" / ") +
              "</small></span>",
          ),
        )
        .join("") +
      B("nav 3", "去市场领包", "primary") +
      "</div>",
  );
}
function oddsBox() {
  show(
    "概率与保底",
    "<p>Lv. " +
      level() +
      " · 基础包当前概率</p>" +
      panel(
        T.map((t, j) =>
          row(t, odds()[j].toFixed(2) + "%　重复 +" + dust[j] + " ✦"),
        ).join(""),
      ) +
      "<p>每抽获得 1 / 2 / 5 / 10 / 50 经验，每 10 点升一级并获得宝箱。星辰购买不计经验。升级可提高高稀有度概率。</p><p>十连至少一张 SSR。跨包累计，10 抽保 SR，50 抽保 SSR，首次 50 抽保 UR，此后 80 抽。定向包缺少某等级时按可用等级重算，无法兑现的保底顺延。</p>" +
      panel(
        left()
          .map((x, j) => row(T[j + 2] + " 或以上", "最多再抽 " + x + " 次"))
          .join(""),
      ),
  );
}
function giftCode(k) {
  return "CC-" + k.toUpperCase();
}
async function act(a, x, y) {
  let i = +x,
    k = C[i]?.[0];
  if (busy) return;
  switch (a) {
    case "retryList":
      return list();
    case "retryDeal":
      return shopList();
    case "retryView":
      return render();
    case "nav":
      go(i);
      return;
    case "mode":
      S.quick = !S.quick;
      say(
        S.quick
          ? "十连快速揭晓，突出最高稀有度卡"
          : "十连逐张翻开，可随时查看全部",
      );
      break;
    case "cycle": {
      let a = available();
      if (!a.length) return;
      let j = a.indexOf(S.selected);
      turn = i;
      S.selected =
        a[j < 0 ? (i < 0 ? a.length - 1 : 0) : (j + i + a.length) % a.length];
      break;
    }
    case "heart": {
      S.fav = S.fav.includes(k) ? S.fav.filter((v) => v !== k) : [k, ...S.fav];
      let h = $(".heart"),
        on = S.fav.includes(k);
      h.classList.toggle("loved", on);
      h.textContent = on ? "♥" : "♡";
      h.setAttribute("aria-pressed", String(on));
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        h.animate(
          [
            { transform: "scale(.84)" },
            { transform: "scale(1.18)" },
            { transform: "none" },
          ],
          { duration: 270 },
        );
      save();
      return;
    }
    case "sound":
      S.sound = !S.sound;
      tone();
      break;
    case "odds":
      return oddsBox();
    case "bag":
      return bag();
    case "select":
      if (!S.bag[x]) return;
      S.selected = x;
      save();
      go(0);
      return;
    case "open":
      if (!S.bag[S.selected]) return bag();
      return openPack(i);
    case "next":
      if (S.pending < 0 || S.pending >= S.last.length) return;
      S.pending++;
      window.scrollTo(0, 0);
      break;
    case "skip":
      window.scrollTo(0, 0);
      S.pending = S.last.length;

      break;
    case "done":
      S.pending = -1;
      window.scrollTo(0, 0);
      break;
    case "again":
      S.pending = -1;
      window.scrollTo(0, 0);
      render();
      return openPack(i);
    case "chest":
      if (!S.chests)
        return show(
          "升级宝箱",
          "每升一级获得一个宝箱。打开后可获得基础包和随机主题或群友包。",
        );
      return show(
        "升级宝箱",
        "<p>还有 " +
          S.chests +
          " 个待开启。</p>" +
          actions(
            B("loot 1", "开一个", "primary") +
              B("loot " + S.chests, "全部开启"),
          ),
      );
    case "loot": {
      let n = Math.min(i, S.chests, 1000),
        got = {};
      S.chests -= n;
      give("base", n * 3);
      for (let j = 0; j < n; j++) {
        let p = pick(specials.filter((k) => k !== "t11"));
        give(p);
        got[p] = (got[p] || 0) + 1;
      }
      tone(2);
      show(
        "宝箱收获",
        "<p>基础包 × " +
          n * 3 +
          "</p>" +
          Object.entries(got)
            .map(([p, n]) => "<p>" + labels[p] + " × " + n + "</p>")
            .join("") +
          B("bag", "查看卡包", "primary"),
      );
      break;
    }
    case "detail":
      if (dlg.open && eSame(i)) return;
      return detail(i);
    case "context":
      return context(i);
    case "fav":
      S.fav = S.fav.includes(k) ? S.fav.filter((v) => v !== k) : [k, ...S.fav];
      detail(i);
      break;
    case "poster":
      return poster(i);
    case "prev":
      pg--;
      list();
      scrollTo(0, 0);
      return;
    case "more":
      pg++;
      list();
      scrollTo(0, 0);
      return;
    case "person":
      filter = { q: "", n: x, t: "", mode: "all", order: "recent" };
      pg = 0;
      go(1);
      return;
    case "gold":
      if (level() < goldNeed()) return;
      S.gold = goldNeed();
      give("t11");
      S.selected = "t11";
      say("已领取传世名言包");
      break;
    case "free":
      if (S.free > Date.now()) return;
      S.free = Date.now() + 120000;
      give("base", 5);
      S.selected = "base";
      say("已领取 5 个基础包");
      break;
    case "claim":
      refresh();
      if (!shelf().includes(x) || S.taken.includes(x)) return;
      S.taken.push(x);
      give(x);
      S.selected = x;
      say("已领取 " + labels[x]);
      break;
    case "choose":
      return show(
        "自选群友十连",
        '<p>每次消耗 150 星辰</p><div class="list">' +
          N.map((n, j) => B("custom p" + j, n, "", S.stars < 150)).join("") +
          "</div>",
      );
    case "custom":
    case "buy": {
      if (S.pending >= 0) {
        say("请先回开包页看完上次结果");
        return;
      }
      let cost = a === "buy" ? 100 : 150;
      if (S.stars < cost) return;
      S.selected = x;
      go(0);
      return openPack(10, cost);
    }
    case "deal":
      show(
        "指定兑换",
        '<div class="filters"><input id="dq" placeholder="群友、原话或编号"><select id="dr">' +
          opts(
            [
              [2, "SR · 150"],
              [3, "SSR · 400"],
              [4, "UR · 1200"],
            ],
            2,
          ) +
          '</select></div><div class="list" id="deals"></div>',
      );
      return shopList();
    case "redeem": {
      let p = price[C[i][5]];
      if (
        !p ||
        own(i) ||
        S.stars < p ||
        !confirm("消耗 " + p + " 星辰兑换这张台词？")
      )
        return;
      S.stars -= p;
      S.exchanges++;
      collect(i);
      detail(i);
      break;
    }
    case "share":
      if (!own(i) || S.received.includes(k)) return;
      return show(
        "台词礼物",
        '<p>将礼物码交给拥有同一套卡池的群友。不会自动发送任何内容。</p><div class="filters"><input id="giftCode" readonly value="' +
          giftCode(k) +
          '">' +
          B("copy", "复制", "primary") +
          "</div>",
      );
    case "copy":
      $("#giftCode").select();
      try {
        await navigator.clipboard.writeText($("#giftCode").value);
        say("已复制");
      } catch {
        say("已选中，请手动复制");
      }
      return;
    case "receive": {
      refresh();
      let code = $("#code").value.trim().toLowerCase(),
        key = code.slice(3);
      if (!code.startsWith("cc-") || !keyOK(key)) return say("礼物码无效");
      try {
        if (!id.has(key)) await loadBucket(bucket(key));
      } catch {
        return say("读取礼物失败，请重试");
      }
      if (!id.has(key)) return say("礼物码无效");
      if (S.received.includes(key)) return say("已经领取过这份礼物");
      if (S.gifts.length >= 3) return say("今天已领满 3 份");
      let j = id.get(key);
      if (own(j)) return say("已经拥有这张卡");
      S.received.push(key);
      S.gifts.push(key);
      collect(j);
      detail(j);
      break;
    }
    case "backup":
      return backup();
    case "export":
      return download(
        new Blob([JSON.stringify(S)], { type: "application/json" }),
        "十万分之一-" + day() + ".json",
      );
    case "import":
      return $("#file").click();
  }
  save();
  render();
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (b && !b.disabled) act(...b.dataset.a.split(" "));
});
let debounce;
document.addEventListener("input", (e) => {
  let el = e.target;
  if (el.id === "search") {
    filter.q = el.value;
    pg = 0;
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      if (page === 1) list();
    }, 130);
  }
  if (el.id === "dq") shopList();
});
document.addEventListener("change", async (e) => {
  let el = e.target;
  if (["n", "t", "mode", "order"].includes(el.id)) {
    filter[el.id] = el.value;
    pg = 0;
    list();
  }
  if (el.id === "occ") context(+el.dataset.i, +el.value);
  if (el.id === "dr") shopList();
  if (el.id === "file" && el.files[0]) {
    try {
      let next = validate(JSON.parse(await el.files[0].text()));
      if (confirm("用导入的进度替换当前浏览器存档？")) {
        S = next;
        bad = false;
        save();
        go(0);
        say("已恢复存档");
      }
    } catch {
      say("无法读取这份存档");
    }
    el.value = "";
  }
});

window.addEventListener("storage", (e) => {
  if (e.key === saveKey && e.newValue) {
    try {
      S = validate(JSON.parse(e.newValue));
      dlg.close();
      render();
    } catch {}
  }
});
refresh();
render();
if (bad) say("原存档无法读取，未覆盖。可在礼物页导入备份。");
