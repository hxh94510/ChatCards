/* Card reveal. Its listeners and animations belong to one rendered result only. */
(() => {
  "use strict";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const names = ["N", "R", "SR", "SSR", "UR"];
  const colors = [
    ["#849bbf", "#d5e7fa", "#ffffff"],
    ["#3989ff", "#80deff", "#fafcff"],
    ["#a958ff", "#deabff", "#8095ff", "#fff8ff"],
    ["#f49522", "#ffd054", "#ffffbd", "#fff7ed", "#ffac69"],
    ["#ff6aaf", "#ffd267", "#65ead0", "#58baff", "#aa8bff", "#ffb8e6"],
  ];
  let release = () => {};
  let serial = 0;
  const el = (cls, parent) => {
    const node = document.createElement("div");
    node.className = cls;
    if (parent) parent.append(node);
    return node;
  };
  const decor = (cls, parent) => {
    const node = el(cls, parent);
    node.setAttribute("aria-hidden", "true");
    return node;
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const rand = (a, b) => a + Math.random() * (b - a);
  const tau = 2 * Math.PI;
  const ease = "cubic-bezier(.18,.72,.18,1)";
  const star = '<path d="M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9Z"/>';
  function reverse(t) {
    const id = "rfMetal" + ++serial;
    const palette =
      t === 4
        ? colors[4]
        : ["#fff", colors[t][1], "#fff", colors[t][0], "#fff"];
    const loops = Array.from(
      { length: 24 },
      (_, i) =>
        '<ellipse rx="61" ry="103" transform="rotate(' + i * 7.5 + ')"/>',
    ).join("");
    return (
      '<svg viewBox="0 0 280 398" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' +
      id +
      '" x1="0" y1="0" x2="1" y2="1">' +
      palette
        .map(
          (c, j) =>
            '<stop offset="' +
            j / (palette.length - 1) +
            '" stop-color="' +
            c +
            '"/>',
        )
        .join("") +
      '</linearGradient></defs><g fill="none" stroke="url(#' +
      id +
      ')"><rect x="10" y="10" width="260" height="378" rx="13" stroke-width="2"/><rect x="15" y="15" width="250" height="368" rx="9" stroke-width=".8"/><path d="M24 60L140 24 256 60V338L140 374 24 338Z M24 88L140 44 256 88M24 310L140 354 256 310" opacity=".55"/><g transform="translate(140 199)"><g opacity=".38" stroke-width=".65">' +
      loops +
      '</g><circle r="107" stroke-dasharray="1 5" stroke-width="2"/><circle r="77"/><path d="M0 -153L116 0 0 153 -116 0Z" opacity=".75"/><circle r="58" fill="#111436" stroke-width="2"/><circle r="53" stroke-dasharray="1 3"/></g></g><g fill="url(#' +
      id +
      ')">' +
      [
        [29, 30],
        [251, 30],
        [29, 368],
        [251, 368],
        [140, 52],
        [140, 346],
        [35, 199],
        [245, 199],
      ]
        .map(
          ([x, y]) =>
            '<g transform="translate(' + x + " " + y + ')">' + star + "</g>",
        )
        .join("") +
      '<g transform="translate(105 177) skewX(-10)"><path d="M7 0H31V22Q31 39 9 47L6 40Q19 33 19 23H7ZM43 0H67V22Q67 39 45 47L42 40Q55 33 55 23H43Z"/></g><text x="142" y="85" text-anchor="middle" font-size="8" letter-spacing="3" font-family="Arial">CHAT ARCHIVE</text><text x="142" y="321" text-anchor="middle" font-size="9" letter-spacing="4" font-family="sans-serif">十万分之一</text></g></svg>'
    );
  }

  // Time-based canvas particles share one animation loop. All coordinates are
  // viewport-relative so the burst stays aligned if the page scrolls mid-flip.
  function field() {
    let canvas,
      ctx,
      frame = 0,
      events = [],
      w = 0,
      h = 0;
    function resize() {
      if (w === innerWidth && h === innerHeight) return;
      w = innerWidth;
      h = innerHeight;
      let d = Math.min(1.5, devicePixelRatio || 1);
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      events = [];
      canvas?.remove();
      canvas = null;
      w = h = 0;
    }
    function emit(anchor, t, kind, mini = false) {
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.className = "rv-field";
        canvas.setAttribute("aria-hidden", "true");
        document.body.append(canvas);
        ctx = canvas.getContext("2d");
        if (!ctx) {
          stop();
          return;
        }
      }
      let n =
        kind === "charge"
          ? 12 + t * 5
          : mini
            ? 4 + t * 3
            : [6, 17, 35, 65, 108][t];
      let parts = Array.from({ length: n }, (_, i) => ({
        a: rand(0, tau),
        dist: rand(0.44, 1.57),
        sz: rand(1.3, t >= 3 ? 6.2 : 4.1),
        delay: rand(0, 0.2),
        life: rand(0.42, 1),
        spin: rand(-9, 9),
        c: colors[t][i % colors[t].length],
        shape:
          t >= 3 && !mini && i % 4 === 0
            ? "petal"
            : i % 3 === 0
              ? "star"
              : i % 5 === 0
                ? "shard"
                : "dot",
      }));
      events.push({
        anchor,
        t,
        kind,
        mini,
        parts,
        start: performance.now(),
        duration:
          kind === "charge"
            ? [0, 0, 400, 750, 1250][t]
            : mini
              ? 650
              : [480, 760, 1150, 1650, 2050][t],
      });
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      resize();
      ctx.clearRect(0, 0, w, h);
      events = events.filter(
        (e) => e.anchor.isConnected && now - e.start < e.duration,
      );
      for (let e of events) {
        let r = e.anchor.getBoundingClientRect(),
          x = r.left + r.width / 2,
          y = r.top + r.height / 2,
          s = r.width,
          p = clamp((now - e.start) / e.duration, 0, 1),
          charge = e.kind === "charge";
        if (r.bottom < 0 || r.top > h) continue;
        if (!charge && e.t && !e.mini && p < 0.62) {
          let k = p / 0.62;
          for (let j = 0; j < Math.min(3, e.t); j++) {
            let z = clamp(k - j * 0.09, 0, 1);
            if (!z) continue;
            ctx.globalAlpha = 0.65 * (1 - z);
            ctx.strokeStyle = colors[e.t][j];
            ctx.lineWidth = 1.8 * (1 - z) + 0.2;
            ctx.beginPath();
            ctx.arc(x, y, s * (0.43 + 1.07 * (1 - (1 - z) ** 2)), 0, tau);
            ctx.stroke();
          }
        }
        for (let a of e.parts) {
          let u = (p - a.delay) / (a.life * (1 - a.delay));
          if (u <= 0 || u >= 1) continue;
          let travel = charge ? (1 - u) ** 1.6 : 1 - (1 - u) ** 3,
            angle = a.a + (charge ? u * 0.8 : 0),
            d = s * (0.26 + a.dist * travel),
            petal = a.shape === "petal" && !charge;
          let px = x + Math.cos(angle) * d,
            py = y + Math.sin(angle) * d * (e.mini ? 0.68 : 1);
          if (petal) {
            px = x + Math.cos(a.a) * s * a.dist + Math.sin(u * 6 + a.a) * 33;
            py = y - s * (1.25 + a.delay * 2) + u * s * 2.85;
          }
          let size = a.sz * (e.mini ? 0.57 : 1) * (1 - 0.38 * u);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(a.a + u * a.spin);
          ctx.globalAlpha = Math.min(1, u * 10, (1 - u) * 2.4);
          ctx.fillStyle = a.c;
          ctx.beginPath();
          if (petal) {
            ctx.scale(Math.sin(u * 9 + a.a), 1);
            ctx.moveTo(0, -size * 1.8);
            ctx.bezierCurveTo(size * 2, -size, size, size, 0, size * 1.8);
            ctx.bezierCurveTo(-size * 1.4, size, -size, -size, 0, -size * 1.8);
          } else if (a.shape === "star") {
            for (let j = 0; j < 8; j++) {
              let b = (j * tau) / 8,
                v = size * (j % 2 ? 0.32 : 1.65);
              ctx.lineTo(Math.cos(b) * v, Math.sin(b) * v);
            }
          } else if (a.shape === "shard") {
            ctx.moveTo(-size, -size);
            ctx.lineTo(size, -size * 1.6);
            ctx.lineTo(0, size * 1.7);
          } else ctx.arc(0, 0, size * 0.55, 0, tau);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      if (events.length) frame = requestAnimationFrame(tick);
      else stop();
    }
    return { emit, stop };
  }

  function mount(
    container,
    {
      tier = 0,
      index = 0,
      total = 1,
      onNext,
      summary = false,
      animate = true,
    } = {},
  ) {
    release();
    if (!container) return;
    const cards = [...container.querySelectorAll(".card")];
    if (!cards.length) return;
    const controller = new AbortController(),
      signal = controller.signal,
      fx = field();
    const wrappers = [],
      extras = [],
      animations = new Set(),
      timers = new Set();
    let disabled = motion.matches,
      playing = !!animate && !disabled,
      leaving = false,
      denyClickUntil = 0;
    const listen = (n, e, f, opts = {}) =>
      n.addEventListener(e, f, { ...opts, signal });
    const later = (delay, fn) => {
      let t = setTimeout(() => {
        timers.delete(t);
        if (!signal.aborted && container.isConnected) fn();
      }, delay);
      timers.add(t);
    };
    const run = (node, frames, duration, delay = 0, easing = ease) => {
      const a = node.animate(frames, {
        duration,
        delay,
        easing,
        fill: "backwards",
      });
      animations.add(a);
      a.onfinish = () => animations.delete(a);
      return a;
    };
    function finish() {
      playing = false;
      timers.forEach(clearTimeout);
      timers.clear();
      animations.forEach((a) => a.cancel());
      animations.clear();
      fx.stop();
      extras.forEach((n) => n.remove());
      container.classList.remove("rv-playing");
      for (const { holder } of wrappers) holder.classList.remove("rv-dealing");
    }
    release = () => {
      controller.abort();
      finish();
      for (const { holder, card, glare } of wrappers) {
        glare.remove();
        card.classList.remove("rv-front");
        if (holder.parentNode) holder.replaceWith(card);
      }
      container.querySelectorAll(".rv-progress").forEach((n) => n.remove());
      container.classList.remove("rv-summary", "rv-single");
    };
    listen(motion, "change", () => {
      disabled = motion.matches;
      if (disabled) finish();
    });
    container.classList.add(summary ? "rv-summary" : "rv-single");
    if (playing) container.classList.add("rv-playing");
    if (!summary && total > 1) {
      const dots = decor("rv-progress");
      for (let j = 0; j < Math.min(total, 30); j++)
        dots.append(el(j <= index ? "rv-lit" : ""));
      cards[0].before(dots);
    }
    function impact(t, j, holder) {
      fx.emit(holder, t, "burst", summary);
      container.dispatchEvent(
        new CustomEvent("revealimpact", {
          bubbles: true,
          detail: { tier: t, index: j, summary },
        }),
      );
    }
    cards.forEach((card, j) => {
      const t = summary
        ? Number(card.className.match(/(?:^|\s)r([0-4])(?:\s|$)/)?.[1] || 0)
        : clamp(+tier || 0, 0, 4);
      const holder = el("rv-holder rv-t" + t);
      holder.style.setProperty("--rv-accent", colors[t][0]);
      card.before(holder);
      if (!summary) {
        for (let d = Math.min(3, total - index - 1); d > 0; d--) {
          let tail = decor("rv-tail", holder);
          tail.style.setProperty("--rv-depth", d);
        }
      }
      let drag = el("rv-drag", holder),
        tilt = el("rv-tilt", drag),
        turn = el("rv-turn", tilt);
      card.classList.remove("reveal");
      card.classList.add("rv-front");
      turn.append(card);
      let glare = decor("rv-glare", card),
        back = decor("rv-back", turn);
      back.innerHTML = reverse(t);
      wrappers.push({ holder, card, glare });
      let start = null;
      const resetTilt = () => {
        tilt.style.transform = "";
        glare.style.opacity = "";
      };
      function tiltAt(e) {
        if (disabled || leaving) return;
        let r = holder.getBoundingClientRect(),
          x = clamp((e.clientX - r.left) / r.width, 0, 1),
          y = clamp((e.clientY - r.top) / r.height, 0, 1);
        tilt.style.transform =
          "rotateX(" +
          (0.5 - y) * 14 +
          "deg) rotateY(" +
          (x - 0.5) * 18 +
          "deg)";
        glare.style.setProperty("--gx", x * 100 + "%");
        glare.style.setProperty("--gy", y * 100 + "%");
        glare.style.opacity = t >= 2 ? ".82" : ".52";
      }
      listen(holder, "pointerleave", () => {
        if (!start) resetTilt();
      });
      listen(holder, "pointerdown", (e) => {
        if (!e.isPrimary || e.button !== 0 || leaving) return;
        if (!summary && onNext)
          start = {
            x: e.clientX,
            y: e.clientY,
            id: e.pointerId,
            time: performance.now(),
            moved: false,
          };
        tiltAt(e);
      });
      listen(holder, "pointermove", (e) => {
        if (!e.isPrimary) return;
        if (!start || start.id !== e.pointerId) {
          if (e.pointerType === "mouse") tiltAt(e);
          return;
        }
        let dx = e.clientX - start.x,
          dy = e.clientY - start.y;
        if (
          !start.moved &&
          Math.abs(dx) > 9 &&
          Math.abs(dx) > Math.abs(dy) * 1.1
        ) {
          start.moved = true;
          card.setPointerCapture(e.pointerId);
          if (playing) finish();
          drag.style.transition = "none";
          resetTilt();
        }
        if (start.moved && !disabled)
          drag.style.transform =
            "translate3d(" +
            dx +
            "px," +
            dy * 0.22 +
            "px,0) rotate(" +
            clamp(dx * 0.075, -13, 13) +
            "deg)";
        else tiltAt(e);
      });
      const end = (e) => {
        if (!start || start.id !== e.pointerId) {
          if (e.pointerType !== "mouse") resetTilt();
          return;
        }
        const st = start;
        start = null;
        resetTilt();
        drag.style.transition = "";
        drag.style.transform = "";
        if (!st.moved) return;
        denyClickUntil = performance.now() + 400;
        let dx = e.clientX - st.x,
          dt = Math.max(16, performance.now() - st.time);
        if (
          e.type !== "pointerup" ||
          !(
            Math.abs(dx) > Math.min(80, holder.offsetWidth * 0.25) ||
            (Math.abs(dx) > 28 && Math.abs(dx) / dt > 0.55)
          )
        )
          return;
        leaving = true;
        const next = () => {
          if (!signal.aborted && container.isConnected) onNext();
        };
        if (disabled) {
          queueMicrotask(next);
          return;
        }
        let dir = Math.sign(dx);
        drag.style.transition = "transform .21s ease-in,opacity .21s";
        drag.style.transform =
          "translate3d(" +
          dir * Math.max(420, innerWidth) +
          "px,-25px,0) rotate(" +
          dir * 24 +
          "deg)";
        drag.style.opacity = "0";
        later(220, next);
      };
      listen(holder, "pointerup", end);
      listen(holder, "pointercancel", end);
      listen(holder, "lostpointercapture", end);
      listen(
        holder,
        "click",
        (e) => {
          if (performance.now() < denyClickUntil || leaving) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
          }
          if (playing) finish();
        },
        { capture: true },
      );
      if (!playing) return;
      holder.classList.add("rv-dealing");
      const delay = summary ? j * 73 : 0,
        wait = summary ? 180 : [0, 70, 285, 760, 1220][t],
        flip = summary ? 360 : [360, 450, 615, 790, 940][t],
        land = delay + wait + Math.round(flip * 0.62);
      const fly = summary ? 180 : Math.max(170, wait * 0.65);
      run(
        holder,
        [
          {
            opacity: 0,
            transform: summary
              ? "translate3d(0,-48px,0) scale(.74) rotate(-8deg)"
              : "translate3d(0,42px,0) scale(.85) rotate(-5deg)",
          },
          { opacity: 1, transform: "none" },
        ],
        fly,
        delay,
      );
      run(
        turn,
        [
          { transform: "rotateY(-180deg) scale(1)", offset: 0 },
          { transform: "rotateY(-156deg) scale(.96)", offset: 0.23 },
          { transform: "rotateY(-84deg) scale(1.06)", offset: 0.47 },
          { transform: "rotateY(7deg) scale(1.025)", offset: 0.78 },
          { transform: "rotateY(0deg) scale(1)", offset: 1 },
        ],
        flip,
        delay + wait,
        "cubic-bezier(.38,.05,.19,1)",
      );
      if (t >= 2 && !summary) {
        let halo = decor("rv-halo", holder);
        extras.push(halo);
        run(
          halo,
          [
            { opacity: 0, transform: "scale(.66) rotate(-18deg)" },
            { opacity: 0.95, offset: 0.45 },
            { opacity: 0, transform: "scale(1.31) rotate(24deg)" },
          ],
          land + 850,
        );
        fx.emit(holder, t, "charge");
        let dim = decor("rv-curtain", holder);
        extras.push(dim);
        run(
          dim,
          [
            { opacity: 0 },
            { opacity: [0, 0, 0.19, 0.43, 0.58][t], offset: 0.28 },
            { opacity: 0 },
          ],
          land + 430,
        );
      }
      if (t >= 3 && !summary) {
        let title = decor("rv-rank", holder);
        title.textContent = names[t];
        extras.push(title);
        run(
          title,
          [
            { opacity: 0, transform: "translate(-50%,-50%) scale(1.6)" },
            {
              opacity: 1,
              transform: "translate(-50%,-50%) scale(1)",
              offset: 0.26,
            },
            {
              opacity: 1,
              transform: "translate(-50%,-50%) scale(1.06)",
              offset: 0.58,
            },
            { opacity: 0, transform: "translate(-50%,-50%) scale(.68)" },
          ],
          wait + 80,
          35,
        );
      }
      if (t === 4 && !summary) {
        let veil = decor("rv-veil", card);
        extras.push(veil);
        run(
          veil,
          [
            { clipPath: "inset(0% 0 0 0)", opacity: 0.97 },
            { clipPath: "inset(100% 0 0 0)", opacity: 0.25 },
          ],
          660,
          land - 100,
        );
      }
      const sweep = decor("rv-sweep", card);
      extras.push(sweep);
      run(
        sweep,
        [
          { transform: "translateX(-120%) skewX(-24deg)" },
          { transform: "translateX(350%) skewX(-24deg)" },
        ],
        summary ? 400 : 650,
        land,
      );
      later(land, () => {
        holder.classList.remove("rv-dealing");
        impact(t, summary ? j : index, holder);
      });
      if (j === cards.length - 1)
        later(Math.max(land + 250, delay + wait + flip), () => {
          playing = false;
          container.classList.remove("rv-playing");
        });
    });
    listen(
      container,
      "click",
      () => {
        if (playing) finish();
      },
      { capture: true },
    );
    listen(document, "visibilitychange", () => {
      if (document.hidden && !leaving) finish();
    });
    listen(window, "keydown", (e) => {
      if (e.key === "Escape" && playing) finish();
    });
  }
  window.RevealFX = {
    mount,
    clear() {
      release();
      release = () => {};
    },
  };
})();
