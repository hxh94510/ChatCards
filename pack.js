/* Original procedural artwork for ChatCards, inspired by the star chart and foil packs at ani.linxy.dev. */
(() => {
  "use strict";
  const TAU = Math.PI * 2,
    clamp = (x) => Math.max(0, Math.min(1, x)),
    smooth = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    },
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ranks = ["N", "R", "SR", "SSR", "UR"],
    glows = ["#d4eeff", "#7bbaff", "#c48aff", "#ffcd53", "#ff89d1"];
  const mem = new Map(),
    live = new WeakMap();

  const motifs = [
    "case",
    "pad",
    "chat",
    "cup",
    "moon",
    "orbit",
    "bolt",
    "gem",
    "burst",
    "chat",
    "heart",
    "gem",
  ];
  function gradient(c, x, y, X, Y, colors) {
    let g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function halo(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  function star(c, x, y, r, color = "#fff") {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - r);
    for (const [dx, dy] of [
      [0.71, -0.71],
      [1, 0],
      [0.71, 0.71],
      [0, 1],
      [-0.71, 0.71],
      [-1, 0],
      [-0.71, -0.71],
      [0, -1],
    ]) {
      let f = dx && dy ? 0.19 : 1;
      c.lineTo(x + dx * r * f, y + dy * r * f);
    }
    c.fill();
  }
  function box(c, x, y, w, h, r, fill, line) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (line) {
      c.strokeStyle = line;
      c.stroke();
    }
  }
  function ring(c, r, w, col) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
  }
  function lines(c, points, close = false) {
    c.beginPath();
    for (let [i, [x, y]] of points.entries())
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    if (close) c.closePath();
    c.stroke();
  }
  function dial(c, gold) {
    const metal = gradient(
      c,
      -155,
      -150,
      158,
      116,
      gold
        ? ["#fffbd0", "#fff", "#ffd26d", "#fff", "#ffc452"]
        : ["#c2ebff", "#fff", "#b4ecff", "#fff", "#d9c3ff"],
    );
    c.save();
    c.strokeStyle = metal;
    c.shadowBlur = 8;
    c.shadowColor = gold ? "#ffd050" : "#94caff";
    ring(c, 152, 3, metal);
    ring(c, 145, 1.3, metal);
    ring(c, 124, 1.4, metal);
    c.shadowBlur = 0;
    for (let j = 0; j < 96; j++) {
      c.rotate(TAU / 96);
      c.lineWidth = j % 8 ? 1 : 2.5;
      lines(c, [
        [0, -144],
        [0, j % 8 ? -137 : -128],
      ]);
      if (j % 8 === 4) dot(c, 0, -131, 2, metal);
    }
    c.lineWidth = 2.1;
    lines(
      c,
      Array.from({ length: 8 }, (_, j) => [
        123 * Math.sin((j * TAU * 3) / 8),
        -123 * Math.cos((j * TAU * 3) / 8),
      ]),
      true,
    );
    for (let a of [-0.49, 0.49]) {
      c.beginPath();
      c.ellipse(0, 0, 103, 38, a, 0, TAU);
      c.stroke();
      star(c, 89 * Math.cos(a), 89 * Math.sin(a) + 19, 9);
    }
    let core = c.createRadialGradient(-12, -16, 3, 0, 0, 63);
    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.29, gold ? "#ffda71" : "#a2e5ff");
    core.addColorStop(0.68, gold ? "#ab5d16" : "#5264d0");
    core.addColorStop(1, gold ? "#632a19" : "#171950");
    dot(c, 0, 0, 62, core);
    ring(c, 62, 2.4, metal);
    halo(c, 0, 0, 61, "#ffffffbd");
    c.shadowBlur = 20;
    c.shadowColor = "#fff";
    star(c, 0, 0, 49);
    star(c, 29, -30, 8);
    star(c, -32, 28, 6);
    for (let i = 0; i < 4; i++) {
      star(c, 0, -152, i % 2 ? 8 : 12);
      c.rotate(Math.PI / 2);
    }
    c.restore();
  }
  function emblem(c, m, hue, label) {
    const dark = "hsl(" + hue + " 54% 34%)",
      silver = gradient(c, -80, -125, 90, 135, [
        "#fff",
        "#dbf5ff",
        "#fff8d5",
        "#fff",
        "#f5d6ff",
      ]);
    c.save();
    ring(c, 166, 2, "#ffffff99");
    ring(c, 177, 1, "#ffffffaf");
    for (let i = 0; i < 64; i++) {
      c.rotate(TAU / 64);
      c.lineWidth = 1.7;
      lines(c, [
        [0, -166],
        [0, i % 4 ? -161 : -153],
      ]);
    }
    c.shadowColor = "#20145944";
    c.shadowOffsetY = 7;
    c.shadowBlur = 10;
    c.lineWidth = 13;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.fillStyle = silver;
    c.strokeStyle = silver;
    const paths = {
      bolt: "M17 -123 L-87 17 H-14 L-36 118 L95 -20 H20 Z",
      heart:
        "M0 105 C-55 59 -120 18 -110 -41 C-99 -113 -22 -109 0 -64 C27 -111 101 -110 111 -40 C121 16 63 54 0 105Z",
      moon: "M38 -108 A111 111 0 1 0 104 51 A103 103 0 0 1 38 -108Z",
      chat: "M-90 -86 H90 Q115 -86 115 -61 V49 Q115 71 89 71 H-15 L-78 115 L-64 71 H-90 Q-116 71 -116 47 V-61 Q-116 -86 -90 -86Z",
      pad: "M-72 -63 H72 C109 -63 145 74 107 86 Q79 103 50 47 H-50 Q-79 103 -107 86 C-145 74 -109 -63 -72 -63Z",
      cup: "M-91 -23 H61 V30 Q58 99 -15 99 Q-90 99 -91 30Z",
      gem: "M-115 -33 L-64 -93 H64 L115 -33 L0 107Z",
    };
    if (m === "orbit") dial(c, false);
    else if (paths[m]) c.fill(new Path2D(paths[m]));
    else if (m === "case") {
      box(c, -42, -94, 84, 48, 12, null, silver);
      box(c, -113, -61, 226, 149, 17, silver);
    } else if (m === "burst") {
      c.lineWidth = 9;
      lines(
        c,
        Array.from({ length: 22 }, (_, j) => [
          Math.cos((j * TAU) / 22) * (j % 2 ? 72 : 119),
          Math.sin((j * TAU) / 22) * (j % 2 ? 72 : 119),
        ]),
        true,
      );
      c.fill();
    } else {
      dot(c, 0, 0, 125, silver);
      ring(c, 114, 3, dark);
    }
    c.shadowColor = "transparent";
    c.strokeStyle = dark;
    c.fillStyle = dark;
    if (m === "chat") for (let x of [-58, 0, 58]) dot(c, x, -7, 13, dark);
    if (m === "moon") {
      star(c, 70, -43, 35);
      star(c, 100, -80, 12);
    }
    if (m === "case") {
      lines(c, [
        [-113, -15],
        [-32, 17],
        [32, 17],
        [113, -15],
      ]);
      box(c, -15, 3, 30, 35, 4, dark);
    }
    if (m === "pad") {
      lines(c, [
        [-75, -6],
        [-30, -6],
      ]);
      lines(c, [
        [-53, -28],
        [-53, 16],
      ]);
      dot(c, 49, 4, 10, dark);
      dot(c, 75, -17, 10, dark);
    }
    if (m === "cup") {
      c.strokeStyle = silver;
      lines(c, [
        [-118, 108],
        [94, 108],
      ]);
      c.beginPath();
      c.arc(68, 13, 36, -1.55, 1.57);
      c.stroke();
      for (let x of [-50, -9, 32]) {
        c.beginPath();
        c.moveTo(x, -45);
        c.bezierCurveTo(x - 23, -71, x + 22, -83, x, -105);
        c.stroke();
      }
    }
    if (m === "gem") {
      c.lineWidth = 5;
      lines(c, [
        [-113, -33],
        [113, -33],
      ]);
      lines(c, [
        [-64, -92],
        [-41, -33],
        [0, 102],
        [41, -33],
        [64, -92],
      ]);
      lines(c, [
        [-41, -33],
        [0, -92],
        [41, -33],
      ]);
    }
    if (m === "burst" || m === "badge") {
      c.font =
        "900 " +
        (label.length > 1 ? "77" : "143") +
        'px "Microsoft YaHei",sans-serif';
      c.fillText(m === "burst" ? "!" : label, 0, 2, 196);
    }
    c.restore();
  }
  function paint(key, label, count, tiers) {
    const cacheKey = JSON.stringify([key, label, count, tiers]);
    if (mem.has(cacheKey)) return mem.get(cacheKey);
    let seed = 337;
    for (let ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const hue =
        key === "base"
          ? 242
          : ((Number(key.slice(1)) || 1) * 137.508 +
              (key[0] === "p" ? 16 : 196)) %
            360,
      gold = key === "t11",
      base = key === "base";
    let cv = document.createElement("canvas");
    cv.width = 520;
    cv.height = 750;
    let c = cv.getContext("2d");
    c.textAlign = "center";
    c.textBaseline = "middle";
    const bg = base
      ? ["#333db8", "#503aca", "#3331a1", "#222365"]
      : gold
        ? ["#85451b", "#f3cd68", "#a75a18", "#442414"]
        : [
            "hsl(" + hue + " 76% 67%)",
            "hsl(" + (hue + 25) + " 73% 72%)",
            "hsl(" + (hue + 46) + " 58% 47%)",
          ];
    c.fillStyle = gradient(c, 35, 0, 490, 750, bg);
    c.fillRect(0, 0, 520, 750);
    halo(c, 44, 170, 310, base ? "#aa7affb5" : "#ffffff79");
    halo(c, 474, 505, 310, base ? "#54b9ffef" : "#91f9ff65");
    halo(c, 272, 308, 219, base ? "#47abff80" : "#fff8d978");
    for (let i = 0; i < 710; i++) {
      let x = rnd() * 520,
        y = rnd() * 750,
        r = 0.4 + rnd() ** 4 * 2.1;
      c.globalAlpha = 0.28 + rnd() * 0.7;
      dot(c, x, y, r, "#fff");
      if (i < 18) {
        halo(c, x, y, 24, "#ffffff90");
        star(c, x, y, 4 + rnd() * 10);
      }
    }
    c.globalAlpha = 1;
    c.save();
    c.translate(260, 308);
    if (base || gold) dial(c, gold);
    else
      emblem(
        c,
        key[0] === "t" ? motifs[+key.slice(1)] : "badge",
        hue,
        key[0] === "y" ? key.slice(1) : label.replace(/包$/, "").slice(-2),
      );
    c.restore();
    const title = label || "基础包",
      sz = Math.min(57, 395 / [...title].length);
    c.font = "900 " + sz + 'px "Microsoft YaHei",sans-serif';
    let w = Math.min(454, c.measureText(title).width + 54);
    c.lineWidth = 2;
    box(
      c,
      260 - w / 2,
      492,
      w,
      82,
      15,
      gold ? "#643608db" : "#121534ac",
      "#ffffffde",
    );
    c.fillStyle = "white";
    c.fillText(title, 260, 533, w - 18);
    const tr = (tiers || ranks).map((v) =>
        typeof v === "number" ? ranks[v] : v,
      ),
      widths = tr.map((t) => 18 + t.length * 14);
    let x = (520 - widths.reduce((a, b) => a + b, 0) - (tr.length - 1) * 9) / 2;
    c.font = "900 21px Arial";
    tr.forEach((t, i) => {
      let j = ranks.indexOf(t),
        w = widths[i],
        colors = [
          ["#cad2e1", "#fff", "#b4bfd1"],
          ["#205aaa", "#609aff", "#2b5ab7"],
          ["#63229d", "#ad72ee", "#7234c8"],
          ["#e0952e", "#fff18c", "#efab42"],
          ["#f65e96", "#fba734", "#33cb9e", "#6080fc", "#b74be2"],
        ][j] || ["#444", "#333"];
      box(c, x, 598, w, 30, 5, gradient(c, x, 0, x + w, 0, colors));
      c.fillStyle = j === 0 || j === 3 ? "#242236" : "#fff";
      c.fillText(t, x + w / 2, 614);
      x += w + 9;
    });
    c.font = '800 28px "Microsoft YaHei",sans-serif';
    let qty = count + "张",
      qw = c.measureText(qty).width + 30;
    box(c, 489 - qw, 98, qw, 43, 10, "#fffffff5");
    c.fillStyle = "#242046";
    c.fillText(qty, 489 - qw / 2, 119);
    c.font = "bold 13px Arial";
    c.fillStyle = "#fffe";
    c.fillText("C H A T    A R C H I V E      /      0 1", 260, 654);
    // Heat-sealed ridges and fine creases where the film meets the contents.
    for (let edge of [0, 1]) {
      c.save();
      if (edge) {
        c.translate(520, 750);
        c.rotate(Math.PI);
      }
      c.fillStyle = gradient(c, 0, 0, 0, 68, [
        "#080924de",
        "#1c176899",
        "#14122aac",
        "#1f1a7299",
        "#0c0d2fde",
      ]);
      c.fillRect(0, 0, 520, 67);
      for (let i = 0; i < 520; i += 7) {
        c.fillStyle = gradient(c, i, 0, i + 7, 0, [
          "#10134280",
          "#fff3",
          "#fff0",
          "#070d3d75",
        ]);
        c.fillRect(i, 0, 7, 66);
      }
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 37; i++) {
          let x = i * 14 + (j % 2) * 7,
            y = j * 10;
          c.fillStyle = "#0909367a";
          c.beginPath();
          c.ellipse(x, y, 4.7, 7, 0.12, 0, TAU);
          c.fill();
          c.fillStyle = "#bcc8ff99";
          c.beginPath();
          c.ellipse(x + 4, y + 2, 1.7, 3, 0.4, 0, TAU);
          c.fill();
        }
      c.fillStyle = "#fff9";
      c.fillRect(0, 65, 520, 2);
      c.fillStyle = "#080b3366";
      c.fillRect(0, 67, 520, 3);
      for (let j = 0; j < 42; j++) {
        let x = rnd() * 520,
          w = 3 + rnd() * 18,
          h = 8 + rnd() * 52;
        c.beginPath();
        c.moveTo(x, 68);
        c.lineTo(x + w, 68);
        c.lineTo(x + (260 - x) * 0.07, 68 + h);
        c.fillStyle = gradient(c, x, 68, x, 68 + h, [
          j % 2 ? "#fff2" : "#08072336",
          "#ffffff00",
        ]);
        c.fill();
      }
      c.restore();
    }
    c.fillStyle = gradient(c, 0, 0, 520, 0, [
      "#08082b77",
      "#ffffff24",
      "#fff0",
      "#fff0",
      "#fff0",
      "#17102b45",
    ]);
    c.fillRect(0, 0, 520, 750);
    for (let i = 0; i < 24000; i++) {
      c.fillStyle = i % 2 ? "#fff1" : "#0001";
      c.fillRect(rnd() * 520, rnd() * 750, 1 + rnd(), 1);
    }
    if (mem.size >= 9) mem.delete(mem.keys().next().value);
    mem.set(cacheKey, cv);
    return cv;
  }
  const jag = (x) =>
    87 +
    1.7 * Math.sin(x * 0.8) +
    1.3 * Math.cos(x * 0.33) +
    0.8 * Math.sin(x * 2);
  function edge(c, x0, x1, y) {
    for (let x = x0; x <= x1; x += 10) {
      c.lineTo(x, y);
      c.lineTo(x + 5, y + (y ? -8 : 8));
    }
  }
  function texture(src) {
    let cv = document.createElement("canvas");
    cv.width = 520;
    cv.height = 750;
    let c = cv.getContext("2d");
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    edge(c, 0, 510, 0);
    c.lineTo(520, 0);
    c.lineTo(520, 742);
    for (let x = 520; x > 0; x -= 10) {
      c.lineTo(x - 5, 750);
      c.lineTo(x - 10, 742);
    }
    c.closePath();
    c.clip();
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = "source-atop";
    for (let [x, w, col] of [
      [4, 23, "#03062c88"],
      [26, 13, "#ffffff35"],
      [467, 48, "#dddfff25"],
      [511, 30, "#100f3a77"],
    ]) {
      c.fillStyle = gradient(c, x - w, 0, x + w, 0, ["#fff0", col, "#fff0"]);
      c.fillRect(x - w, 0, w * 2, 750);
    }
    for (let y of [70, 677]) {
      c.save();
      c.translate(260, y);
      c.scale(1, 0.11);
      halo(c, 0, 0, 277, y === 70 ? "#ffffffde" : "#cfcfff5e");
      c.restore();
    }
    c.restore();
    return cv;
  }
  let ac;
  function crinkle(s, amount) {
    if (
      reduced.matches ||
      !(typeof s.sound === "function" ? s.sound() : s.sound)
    )
      return;
    try {
      ac ??= new AudioContext();
      if (ac.state === "suspended") ac.resume();
      let n = Math.ceil(ac.sampleRate * 0.09),
        buf = ac.createBuffer(1, n, ac.sampleRate),
        d = buf.getChannelData(0);
      for (let i = 0; i < n; i++)
        d[i] =
          (Math.random() * 2 - 1) *
          (0.12 + 0.88 * Math.sin(i * 0.007) ** 10) *
          (1 - i / n) ** 2;
      let src = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      src.buffer = buf;
      f.type = "highpass";
      f.frequency.value = 950;
      g.gain.value = 0.16 + 0.21 * amount;
      src.connect(f).connect(g).connect(ac.destination);
      src.start();
    } catch {}
  }
  function render(s, now) {
    const { c, src, progress: p, dir, finish: f, tier } = s,
      glow = glows[tier] || glows[0],
      t = reduced.matches ? 0 : now / 1000;
    const tip = p * 520,
      drift = Math.sin(t * 0.92),
      tilt = dir * (s.x || 0),
      v = clamp(f * 1.85),
      drop = smooth((f - 0.17) / 0.83);
    s.cv.style.transform =
      "perspective(1300px) rotateZ(" +
      (4.7 + drift * 1.25 + s.x * 3 - dir * p * 2) +
      "deg) rotateY(" +
      (-5 + drift * 5 + s.x * 14) +
      "deg) rotateX(" +
      (2 - s.y * 10) +
      "deg) translateY(" +
      Math.sin(t * 1.35) * 3 +
      "px)";
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, s.cv.width, s.cv.height);
    c.translate(260, 375);
    const foil = s.foil,
      g = s.g;
    g.clearRect(0, 0, 520, 750);
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = "source-atop";
    let x = 390 + drift * 59 + tilt * 114;
    g.fillStyle = gradient(g, x - 135, 0, x + 93, 17, [
      "#fff0",
      "#c3d8ff10",
      "#fff4",
      "#fff8",
      "#dceeff3a",
      "#fff0",
    ]);
    g.fillRect(0, 0, 520, 750);
    for (let j = 0; j < 10; j++) {
      let px = 22 + j * 52,
        py = 73 + Math.sin(j * 1.6 + t) * 2;
      g.save();
      g.translate(px, py);
      g.scale(1, 0.57);
      halo(g, 0, 0, 32, "#ffffffd9");
      halo(g, 0, 0, 14, "#ffffffe8");
      g.restore();
    }
    g.save();
    g.strokeStyle = "#cbc4ff88";
    g.shadowColor = "#f8faff";
    g.shadowBlur = 10;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(17, 78);
    g.quadraticCurveTo(13, 134, 70, 134);
    g.quadraticCurveTo(254, 122, 385, 134);
    g.quadraticCurveTo(414, 135, 423, 141);
    g.stroke();
    g.restore();
    for (let y of [73, 675]) {
      g.save();
      g.translate(260, y);
      g.scale(1, 0.17);
      halo(g, (x - 335) * 0.6, 0, 258, y === 73 ? "#ffffffb8" : "#cac4ff67");
      g.restore();
    }
    g.globalCompositeOperation = "source-over";
    if (dir < 0) {
      c.translate(520, 0);
      c.scale(-1, 1);
    }
    const draw = (x, y, w, h, dx, dy, dw, dh) => {
      if (dir > 0) c.drawImage(foil, x, y, w, h, dx, dy, dw, dh);
      else {
        c.save();
        c.translate(dx + dw, dy);
        c.scale(-1, 1);
        c.drawImage(foil, 520 - x - w, y, w, h, 0, 0, dw, dh);
        c.restore();
      }
    };
    if (p <= 0) {
      draw(0, 0, 520, 750, 0, 0, 520, 750);
      return;
    }
    c.save();
    c.translate(0, drop * 180);
    c.globalAlpha = 1 - drop;
    c.beginPath();
    c.moveTo(0, jag(0));
    for (let x = 0; x <= 520; x += 2) c.lineTo(x, jag(x));
    c.lineTo(520, 750);
    c.lineTo(0, 750);
    c.closePath();
    c.clip();
    draw(0, 0, 520, 750, 0, 0, 520, 750);
    c.fillStyle = gradient(c, 0, 87, 0, 143, [glow + "bc", glow + "00"]);
    c.fillRect(0, 87, tip, 58);
    c.restore();
    // The loose end curls upward; each narrow slice stays anchored to the moving tear front.
    c.save();
    c.globalAlpha = 1 - v;
    c.translate(-v * 175, -v * 180);
    c.rotate(-v * 0.27);
    for (let x = 0; x < 520; x += 2) {
      let u = clamp((tip - x) / 410),
        rise = u * u * 131 + u * 20,
        dx = x + u * u * 27,
        dy = -rise + Math.sin(u * 6) * 8;
      let h = jag(x) + 1;
      draw(x, 0, 2, h, dx, dy, 2.7, h * (1 - 0.16 * u));
      if (u > 0) {
        c.fillStyle =
          "rgba(238,240,255," + (0.12 + 0.42 * Math.sin(u * 8) ** 4) + ")";
        c.fillRect(dx, dy + 6, 2.35, h * (1 - 0.16 * u) - 6);
      }
    }
    c.restore();
    c.save();
    c.globalAlpha = 1 - drop;
    c.translate(0, drop * 180);
    c.beginPath();
    c.moveTo(0, jag(0));
    for (let x = 0; x <= tip; x += 2) c.lineTo(x, jag(x));
    c.shadowColor = glow;
    c.shadowBlur = 22;
    c.strokeStyle = glow;
    c.lineWidth = 8;
    c.stroke();
    c.lineWidth = 2.7;
    c.strokeStyle = "#fff";
    c.stroke();
    c.restore();
    if (p < 1) {
      halo(c, tip, 88, 64, glow);
      star(c, tip, 88, 23);
    }
    if (f > 0) {
      let amp = Math.sin(Math.PI * f);
      c.save();
      c.globalAlpha = amp;
      c.translate(260, 95);
      halo(c, 0, 0, 265 + tier * 36, glow);
      c.scale(1, 0.34);
      halo(c, 0, 0, 330, "#fff");
      c.restore();
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      let a = s.bits[i],
        age = (now - a.b) / 640;
      if (age >= 1) {
        s.bits.splice(i, 1);
        continue;
      }
      c.globalAlpha = clamp(1 - age);
      star(
        c,
        a.x + a.vx * age,
        88 + a.vy * age + 220 * age * age,
        a.r * (1 - age),
        a.col,
      );
    }
    c.globalAlpha = 1;
  }
  function advance(s, p) {
    let old = s.progress;
    s.progress = clamp(p);
    if (p <= old || reduced.matches) return;
    let now = performance.now();
    if (now - s.lastNoise > 43) {
      crinkle(s, Math.min(1, (p - old) * 7));
      s.lastNoise = now;
    }
    for (let i = 0; i < Math.min(14, (p - old) * 100); i++)
      s.bits.push({
        b: now,
        x: (old + Math.random() * (p - old)) * 520,
        vx: Math.random() * 230 - 115,
        vy: -50 - Math.random() * 235,
        r: 3 + Math.random() * 9,
        col:
          Math.random() < 0.4
            ? "#fff"
            : glows[s.tier === 4 ? Math.floor(Math.random() * 5) : s.tier],
      });
  }
  function frame(s, now) {
    if (!s.button.isConnected || live.get(s.button) !== s) {
      s.resolve?.();
      return;
    }
    if (s.opening) {
      let elapsed = now - s.start;
      advance(s, s.from + (1 - s.from) * smooth(elapsed / s.length));
      s.finish = clamp((elapsed - s.length) / 410);
      if (s.finish >= 1) {
        s.cv.style.opacity = 0;
        s.resolve();
        return;
      }
    } else if (!s.grip && s.progress > 0) {
      s.progress *= 0.76;
      if (s.progress < 0.003) s.progress = 0;
    }
    s.x += (s.tx - s.x) * 0.12;
    s.y += (s.ty - s.y) * 0.12;
    if (
      !s.last ||
      s.opening ||
      s.grip ||
      s.progress ||
      (!reduced.matches && now - s.last >= 50)
    ) {
      render(s, now);
      s.last = now;
    }
    if (reduced.matches && !s.grip && !s.progress) {
      s.raf = 0;
      return;
    }
    s.raf = requestAnimationFrame((t) => frame(s, t));
  }
  function mount(
    button,
    {
      key = "base",
      label = "基础包",
      count = 1,
      onOpen,
      tiers,
      sound = false,
    } = {},
  ) {
    if (!button) return;
    const old = live.get(button);
    if (old) {
      old.abort.abort();
      cancelAnimationFrame(old.raf);
      old.resolve?.();
    }
    let cv = document.createElement("canvas"),
      foil = document.createElement("canvas");
    cv.width = 1040;
    cv.height = 1500;
    cv.setAttribute("aria-hidden", "true");
    foil.width = 520;
    foil.height = 750;
    const s = {
      button,
      cv,
      c: cv.getContext("2d"),
      foil,
      g: foil.getContext("2d"),
      src: texture(paint(key, label, count, tiers)),
      progress: 0,
      dir: 1,
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      finish: 0,
      tier: 0,
      bits: [],
      sound,
      lastNoise: -1e6,
      abort: new AbortController(),
    };
    live.set(button, s);
    button.classList.add("pfx");
    button.replaceChildren(cv);
    button.setAttribute("aria-label", "撕开" + label + "，可横向拖动或点击");
    const listen = (name, fn) =>
      button.addEventListener(name, fn, { signal: s.abort.signal });
    const request = () => {
      if (!s.opening) onOpen?.();
    };
    listen("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!e.detail || !s.block) request();
      s.block = false;
    });
    listen("pointerdown", (e) => {
      if (s.opening || e.button !== 0 || !e.isPrimary) return;
      e.stopPropagation();
      s.block = false;
      if (!s.raf) s.raf = requestAnimationFrame((t) => frame(s, t));
      s.grip = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        travel: Math.max(80, Math.min(button.offsetWidth * 0.68, 175)),
      };
      button.setPointerCapture(e.pointerId);
      button.classList.add("grip");
    });
    listen("pointermove", (e) => {
      if (s.opening) return;
      e.stopPropagation();
      let g = s.grip;
      if (!reduced.matches) {
        let r = button.getBoundingClientRect();
        s.tx = clamp((e.clientX - r.left) / r.width) * 2 - 1;
        s.ty = clamp((e.clientY - r.top) / r.height) * 2 - 1;
      }
      if (g?.id !== e.pointerId) return;
      let dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      if (Math.hypot(dx, dy) > 8) s.block = true;
      if (!g.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 0.6) {
        g.active = true;
        s.dir = Math.sign(dx);
      }
      if (g.active) {
        advance(s, (dx * s.dir) / g.travel);
        if (s.progress >= 1) {
          s.grip = null;
          button.classList.remove("grip");
          request();
        }
      }
    });
    function release(e) {
      e.stopPropagation();
      let g = s.grip;
      if (g?.id !== e.pointerId) return;
      s.grip = null;
      s.tx = s.ty = 0;
      button.classList.remove("grip");
      if (e.type === "pointerup" && g.active && s.progress >= 0.46) request();
      else if (e.type !== "pointerup") s.block = true;
    }
    for (let event of ["pointerup", "pointercancel", "lostpointercapture"])
      listen(event, release);
    listen("pointerleave", () => {
      s.tx = s.ty = 0;
    });
    render(s, 0);
    if (reduced.matches && !s.grip && !s.progress) {
      s.raf = 0;
      return;
    }
    s.raf = requestAnimationFrame((t) => frame(s, t));
  }
  function tear(button, tier = 0) {
    const s = live.get(button);
    if (!s) return Promise.resolve();
    if (s.opening) return s.promise;
    s.opening = true;
    s.grip = null;
    s.tx = s.ty = 0;
    s.tier = Math.max(0, Math.min(4, Number(tier) || 0));
    s.start = performance.now();
    s.from = s.progress;
    s.length = Math.max(54, 325 * (1 - s.from));
    if (reduced.matches) {
      cancelAnimationFrame(s.raf);
      s.cv.style.opacity = 0;
      return (s.promise = Promise.resolve());
    }
    s.promise = new Promise((resolve) => {
      let done = false;
      s.resolve = () => {
        if (done) return;
        done = true;
        clearTimeout(s.timeout);
        cancelAnimationFrame(s.raf);
        resolve();
      };
      s.timeout = setTimeout(s.resolve, 1000);
    });
    return s.promise;
  }
  function thumb(key, label, count = 1, tiers) {
    let cv = texture(paint(key, label, count, tiers));
    cv.className = "pfx-thumb";
    cv.setAttribute("aria-hidden", "true");
    return cv;
  }
  window.PackFX = { mount, tear, thumb };
})();
