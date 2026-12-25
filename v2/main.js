/* The scenes of /download/. The page scrolls by itself; one loop eases after it and sets transforms and opacities,
   so a notched wheel looks as even as a trackpad. The loop sleeps when nothing moves. */
(() => {
  "use strict";
  const doc = document.documentElement, move = doc.classList.contains("move");
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const place = (el, opacity, x = 0, y = 0, rest = "") => {
    el.style.opacity = opacity.toFixed(3);
    el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) ${rest}`;
  };
  let W = innerWidth, H = innerHeight;

  /* The loop ------------------------------------------------------------------------------------------------- */
  const scenes = [];
  let y = scrollY, before = 0, awake = false;
  const frame = (now) => {
    const late = Math.min(now - before, 50);
    before = now;
    const gap = scrollY - y;
    y = Math.abs(gap) < .4 ? scrollY : y + gap * (1 - Math.exp(-late / 85));
    let busy = y !== scrollY;
    for (const s of scenes) {
      const near = y > s.top - H * 1.2 && y < s.top + s.height + H * .2;
      if (near || s.near) busy = s.draw(clamp((y - s.top) / Math.max(s.height - H, 1)), now, near) || busy;
      s.near = near;
    }
    if (busy && !document.hidden) requestAnimationFrame(frame); else awake = false;
  };
  const wake = () => { if (!awake) { awake = true; before = performance.now(); requestAnimationFrame(frame); } };
  const measure = () => {
    W = innerWidth;
    for (const s of scenes) {
      // The height the scene is pinned at: on iPhone it stays put while Safari's bar comes and goes.
      H = $(".stage", s.el).offsetHeight || innerHeight;
      s.top = s.el.getBoundingClientRect().top + scrollY;
      s.height = s.el.offsetHeight;
      s.size?.();
      s.near = true;
    }
    wake();
  };

  /* The globe: the land as dots, the flights as lines ---------------------------------------------------------- */
  const globe = async (el) => {
    const canvas = $("canvas", el), ctx = canvas.getContext("2d"), halo = $(".halo", el), hero = $(".hero", el), count = $(".count", el);
    const number = $(".number", el), year = $(".year", el), line = $(".line i", el), one = $(".one", el), two = $(".then", el);
    const [bytes, trips] = await Promise.all([
      fetch("../v2/globe.bin").then((r) => r.arrayBuffer()), fetch("../v2/globe.json").then((r) => r.json())]);

    const rad = Math.PI / 180, view = new DataView(bytes), dots = bytes.byteLength / 5;
    const spot = (lon, lat) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
    const land = new Float32Array(dots * 3), since = new Uint8Array(dots);
    for (let i = 0; i < dots; i++) {
      land.set(spot(view.getInt16(i * 5, true) / 100, view.getInt16(i * 5 + 2, true) / 100), i * 3);
      since[i] = view.getUint8(i * 5 + 4); // the order its country was first visited in, 0 = never
    }
    const routes = trips.routes.map(([aLon, aLat, bLon, bLat, when]) => {
      const a = spot(aLon, aLat), b = spot(bLon, bLat), angle = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
      const steps = Math.max(Math.ceil(angle / .06), 6), path = new Float32Array((steps + 1) * 3);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps, k = Math.sin((1 - u) * angle) / Math.sin(angle), l = Math.sin(u * angle) / Math.sin(angle);
        const up = 1 + Math.sin(Math.PI * u) * angle * .13; // the longer the flight, the higher
        path.set([0, 1, 2].map((n) => (a[n] * k + b[n] * l) * up), i * 3);
      }
      return { path, steps, when };
    });

    // Colours by place on the screen, teal to violet; the brightest is for what has just lit up.
    const HUES = 14, hue = (t, a) => `rgba(${mix(71, 178, t) | 0},${mix(230, 104, t) | 0},${mix(222, 255, t) | 0},${a})`;
    const inks = Array.from({ length: HUES }, (_, i) => hue(i / (HUES - 1), 1)), rows = Array.from({ length: HUES + 2 }, () => []);
    const all = trips.count + 6; // six more, for the last landings to settle
    let shown = -1, idle = 0, last = 0, ratio = 1, wash = null, washed = "", above = 0, below = 0;
    const paint = (cx, cy, radius, turn, lean, lit) => {
      const s = Math.sin(turn), c = Math.cos(turn), S = Math.sin(lean), C = Math.cos(lean), dot = radius * .0118;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const row of rows) row.length = 0;
      for (let i = 0; i < dots; i++) {
        const X = land[i * 3], Y = land[i * 3 + 1], Z = land[i * 3 + 2], z1 = X * s + Z * c, z = Y * S + z1 * C;
        if (z < .06) continue;
        const x = X * c - Z * s, y = Y * C - z1 * S, age = lit - since[i];
        const row = !since[i] || age <= 0 ? HUES : age < 1.6 ? HUES + 1 : Math.min(clamp((x + .8) / 1.6) * HUES | 0, HUES - 1);
        rows[row].push(cx + x * radius, cy - y * radius);
      }
      ctx.lineCap = "round";
      rows.forEach((row, i) => {
        if (!row.length) return;
        ctx.strokeStyle = i < HUES ? inks[i] : i === HUES ? "rgba(158,178,242,.26)" : "#fff";
        ctx.lineWidth = i > HUES ? dot * 1.9 : dot;
        ctx.beginPath();
        for (let k = 0; k < row.length; k += 2) { ctx.moveTo(row[k], row[k + 1]); ctx.lineTo(row[k] + .01, row[k + 1]); }
        ctx.stroke();
      });
      const key = `${cx | 0} ${radius | 0}`;
      if (key !== washed) { // one gradient across the globe for every line
        washed = key; wash = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
        wash.addColorStop(0, hue(0, 1)); wash.addColorStop(1, hue(1, 1));
      }
      ctx.strokeStyle = wash; ctx.lineCap = "butt"; ctx.lineJoin = "round";
      const heads = [];
      for (const live of [false, true]) {
        ctx.globalAlpha = live ? .95 : .3; ctx.lineWidth = live ? Math.max(radius * .005, 1.3) : Math.max(radius * .0024, .7);
        ctx.beginPath();
        for (const r of routes) {
          const ahead = (lit - r.when) * .7;
          if (ahead <= 0 || (ahead < 1.5) !== live) continue;
          const upto = Math.min(ahead, 1) * r.steps;
          let pen = false;
          for (let i = 0; i <= Math.ceil(upto); i++) {
            const part = i > upto ? i - upto : 0, j = i * 3, h = part ? j - 3 : j; // the last piece stops where the plane is
            const X = mix(r.path[j], r.path[h], part), Y = mix(r.path[j + 1], r.path[h + 1], part), Z = mix(r.path[j + 2], r.path[h + 2], part);
            const z1 = X * s + Z * c, z = Y * S + z1 * C, x = X * c - Z * s, y = Y * C - z1 * S, seen = z > 0 || x * x + y * y > 1;
            if (seen) { if (pen) ctx.lineTo(cx + x * radius, cy - y * radius); else ctx.moveTo(cx + x * radius, cy - y * radius); }
            pen = seen;
            if (live && seen && ahead < 1 && i === Math.ceil(upto)) heads.push(cx + x * radius, cy - y * radius);
          }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (heads.length) {
        ctx.fillStyle = "#fff"; ctx.beginPath();
        for (let i = 0; i < heads.length; i += 2) { ctx.moveTo(heads[i] + dot, heads[i + 1]); ctx.arc(heads[i], heads[i + 1], dot, 0, 7); }
        ctx.fill();
      }
    };

    return {
      el,
      size() {
        ratio = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
        washed = "";
        // On a phone the globe takes the room left between the number above and the words below.
        above = count.offsetTop + count.offsetHeight; below = two.offsetTop;
      },
      draw(p, now, near) {
        const wide = W >= 820, tall = canvas.clientHeight || H, across = canvas.clientWidth || W;
        // At rest the whole life is lit; the first turns of the wheel take it back to the start, then it plays.
        const lit = p < .16 ? all * (1 - ease((p - .025) / .135)) : all * clamp((p - .2) / .6);
        const rise = ease(p / .17);
        const radius = mix(wide ? Math.min(across * .4, tall * .82) : across * .82, wide ? Math.min(across * .21, tall * .38) : Math.min(across * .39, (below - above) / 2 - 16), rise);
        const cx = across / 2, cy = mix(tall * (wide ? .69 : .62) + radius, wide ? tall * .52 : (above + below) / 2, rise);
        if (move && near && p < .02) idle += Math.min(now - last, 50) * .00005;
        last = now;
        halo.style.visibility = "visible";
        halo.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${(radius / 388).toFixed(4)})`;
        // From Europe to Asia while it goes back, then slowly west to the Americas.
        const turn = mix(.2 + idle, .95, ease(p / .2)) - 1.75 * ease((p - .2) / .68);
        paint(cx, cy, radius, turn, mix(-.08, .4, rise), lit);
        if (!move) return false;
        const gone = ease(p / .085);
        place(hero, 1 - gone, 0, -gone * 70);
        hero.style.pointerEvents = gone > .5 ? "none" : "";
        count.style.opacity = ease((p - .07) / .06).toFixed(3);
        place(one, ease((p - .22) / .05) * (1 - ease((p - .52) / .05)), 0, 24 * (1 - ease((p - .22) / .05)));
        place(two, ease((p - .6) / .06), 0, 24 * (1 - ease((p - .6) / .06)));
        const n = Math.min(Math.floor(lit), trips.count);
        if (n !== shown) {
          shown = n;
          number.textContent = n;
          year.textContent = (trips.years.find(([c]) => n <= c) || trips.years.at(-1))[1];
          line.style.transform = `scaleX(${n / trips.count})`;
        }
        return near && p < .02;
      },
    };
  };

  /* Pictures that turn with the wheel: a sheet of frames, loaded shortly before it is needed ------------------- */
  const sheet = (canvas) => {
    const { sheet: name, count, cols } = canvas.dataset, ctx = canvas.getContext("2d");
    let image = null, asked = false, wanted = 0, drawn = -1;
    const paint = () => {
      if (!image || wanted === drawn) return;
      drawn = wanted;
      const w = canvas.width, h = canvas.height;
      ctx.drawImage(image, (drawn % cols) * w, Math.floor(drawn / cols) * h, w, h, 0, 0, w, h);
    };
    return {
      load() {
        if (asked) return;
        asked = true;
        fetch(`../v2/${doc.lang}-${name}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((b) => { image = b; paint(); }).catch(() => { asked = false; });
      },
      turn(p) { wanted = Math.round(clamp(p) * (count - 1)); paint(); },
    };
  };

  /* Where the browser has 3D graphics the medal and the passport are models (models.js); without them, or if anything
     goes wrong, they are the pictures above. */
  const solid = move && !location.search.includes("flat") && (() => {
    try {
      const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      return !!gl && "DecompressionStream" in window;
    } catch { return false; }
  })();
  const objects = [];
  const object = (figure) => {
    const canvas = $("canvas", figure), flat = sheet(canvas);
    let model = null, asked = false, at = 0;
    const it = {
      load() {
        if (asked) return;
        asked = true;
        if (!solid) { flat.load(); return; }
        import("./models.js").then((m) => m[canvas.dataset.sheet](figure, doc.lang)).then((made) => {
          model = made;
          model.turn(at);
          model.whenLost(() => { model = null; flat.load(); flat.turn(at); });
        }).catch(() => { $(".solid", figure)?.remove(); flat.load(); });
      },
      size() { model?.size(); model?.turn(at); },
      turn(p) { at = p; (model ?? flat).turn(p); },
    };
    objects.push(it);
    return it;
  };

  /* Steps: words change, the phone stays and its screen changes ------------------------------------------------- */
  const steps = (el) => {
    const cover = el.dataset.stack === "cover";
    const items = $$("li", el).map((li) => ({
      copy: $(".copy", li), figure: $("figure", li), screen: $(".screen img", li), names: $$(".styles span", li),
      photos: $$(".photos img", li), pages: $$(".diary img", li), object: $("canvas", li) && object($("figure", li)),
    }));
    el.style.setProperty("--n", items.length);
    return {
      el,
      size() { items.forEach((s) => s.object?.size()); },
      draw(p) {
        const t = p * items.length;
        items.forEach((s, i) => {
          s.object?.load();
          const come = i ? ease((t - i + .2) / .4) : 1, go = i < items.length - 1 ? ease((t - i - .8) / .4) : 0;
          const wordsIn = i ? ease((t - i + .02) / .2) : 1, wordsOut = i < items.length - 1 ? ease((t - i - .78) / .2) : 0;
          place(s.copy, wordsIn * (1 - wordsOut), 0, 46 * (1 - wordsIn) - 46 * wordsOut);
          if (cover) {
            // The phones lie exactly on one another: only the new screen seems to arrive.
            s.figure.style.opacity = come.toFixed(3);
            s.screen.style.transform = `translate3d(0,${((1 - come) * 9).toFixed(2)}%,0)`;
          } else {
            place(s.figure, come * (1 - go), 0, 90 * (1 - come) - 90 * go, `scale(${(1 - .08 * (1 - come) - .08 * go).toFixed(4)})`);
          }
          const inside = clamp((t - i + (i ? .08 : 0)) / .84);
          s.object?.turn(inside);
          // The diary, as in the app: each country lands on the ones before, which make a pile behind it.
          const landed = s.pages.map((_, j) => j ? ease((inside * s.pages.length - j + .25) / .75) : 1);
          s.pages.forEach((img, j) => {
            const deep = landed.slice(j + 1).reduce((a, b) => a + b, 0);
            img.style.opacity = clamp(3.2 - deep).toFixed(3);
            img.style.transform = `translate3d(0,${((1 - landed[j]) * H - deep * 15).toFixed(2)}px,0) scale(${(1 - deep * .055).toFixed(4)})`;
          });
          s.photos.forEach((img, j) => { if (j) img.style.opacity = ease((inside * s.photos.length - j) / .35).toFixed(3); });
          s.names.forEach((n, j) => { n.style.opacity = Math.min(Math.floor(inside * s.names.length), s.names.length - 1) === j ? 1 : .3; });
        });
        return false;
      },
    };
  };

  /* Rewind: a deck that deals itself into a row and slides by --------------------------------------------------- */
  const rewind = (el) => {
    const box = $(".cards", el), cards = $$("img", box);
    let step = 0;
    return {
      el,
      size() {
        box.style.setProperty("--h", `${Math.min(box.clientHeight * .92, H * .6, W * 1.34)}px`);
        step = cards[0].offsetWidth * 1.1;
      },
      draw(p) {
        const deal = ease(p / .22), along = clamp((p - .12) / .82) * (cards.length - 1);
        cards.forEach((card, i) => {
          const x = (i * deal - along) * step, off = Math.abs(x) / W;
          card.style.zIndex = cards.length - i;
          card.style.transform = `translate3d(${x.toFixed(2)}px,${(Math.min(off, 1) * 26 * deal).toFixed(2)}px,0) rotate(${mix((i - 1) * 3.4, x / W * 7, deal).toFixed(3)}deg) scale(${(1 - Math.min(off, 1) * .1).toFixed(4)})`;
        });
        return false;
      },
    };
  };

  if (move) {
    $$(".steps").forEach((el) => scenes.push(steps(el)));
    scenes.push(rewind($(".rewind")));
  } else {
    $$("canvas[data-sheet]").forEach((c) => { const s = sheet(c); s.turn(1); s.load(); });
  }
  globe($(".world")).then((s) => { scenes.push(s); measure(); }).catch(() => {});
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", measure);
  // The first screen is in: get the other pictures ready, so that none is decoded in the middle of a scroll.
  addEventListener("load", () => { measure(); $$("img[loading]").forEach((img) => { img.loading = "eager"; img.decode().catch(() => {}); });
    if (solid) setTimeout(() => objects.forEach((o) => o.load()), 1200);
  });
  document.addEventListener("visibilitychange", wake);
  measure();
})();
