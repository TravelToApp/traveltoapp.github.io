/* TravelTo — sito di presentazione.
   Niente librerie: scene fisse con position: sticky e avanzamento calcolato a ogni frame.
   Senza JS o con movimento ridotto la pagina resta completa e statica. */
(function () {
  "use strict";

  var doc = document.documentElement;
  var motion = doc.classList.contains("motion");
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); };
  var session = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };
  var isTyping = function (el) {
    el = el || document.activeElement;
    return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
  };

  /* 1. Lingua: inglese prima, italiano solo con ?lang=it (scelta dell'utente). ------------------- */
  var it = new URLSearchParams(location.search).get("lang") === "it";
  var lang = it ? "it" : "en";
  var T = {
    en: {
      title: "TravelTo – All your trips, on one map",
      cinemaOn: "Cinema mode · press C to exit", cinemaOff: "Cinema mode off",
      postcardOn: "Postcard ’79 · enter the code again to exit", postcardOff: "Back to the night sky",
      mailSubject: "TravelTo – ", mailIntro: "",
      cmds: {
        journey: "Go to · The journey", world: "Go to · Your world", about: "Go to · The app",
        gallery: "Go to · Screens", features: "Go to · Everything inside", iphone: "Go to · Made for iPhone & iPad",
        support: "Go to · Support", top: "Back to the top", lang: "Leggi in italiano", cinema: "Cinema mode",
        store: "Download on the App Store", privacy: "Privacy Policy"
      },
      shots: {
        map: "Your map", itinerary: "Itinerary", around: "Around me", expenses: "Trip expenses",
        "flight-search": "Flight search", country: "Country page", "live-activity": "Live Activity",
        flights: "Flights", diary: "Memory diary", "photo-places": "Cities from your photos", world: "Your progress",
        stats: "Stats", "rewind-year": "Rewind", passport: "Passport", friends: "Friends", cities: "Countries & cities",
        memories: "Photos & notes", "import-flights": "Automatic flights", "photo-scan": "Places from photos",
        widgets: "Widgets", assistant: "Travel assistant", "passport-book": "Passport booklet", medals: "3D medals",
        "group-trip": "Group trips", luggage: "Luggage"
      }
    },
    it: {
      title: "TravelTo – Tutti i tuoi viaggi, su una mappa",
      cinemaOn: "Modalità cinema · premi C per uscire", cinemaOff: "Modalità cinema spenta",
      postcardOn: "Cartolina ’79 · ripeti il codice per uscire", postcardOff: "Torna il cielo di notte",
      mailSubject: "TravelTo – ", mailIntro: "",
      cmds: {
        journey: "Vai a · Il viaggio", world: "Vai a · Il tuo mondo", about: "Vai a · L’app",
        gallery: "Vai a · Schermate", features: "Vai a · Tutte le funzioni", iphone: "Vai a · Fatta per iPhone e iPad",
        support: "Vai a · Assistenza", top: "Torna in cima", lang: "Read in English", cinema: "Modalità cinema",
        store: "Scarica su App Store", privacy: "Informativa sulla privacy"
      },
      shots: {
        map: "La tua mappa", itinerary: "Itinerario", around: "Intorno a me", expenses: "Spese di viaggio",
        "flight-search": "Cerca voli", country: "Scheda del paese", "live-activity": "Live Activity",
        flights: "Voli", diary: "Diario dei ricordi", "photo-places": "Città dalle tue foto", world: "Il tuo progresso",
        stats: "Statistiche", "rewind-year": "Rewind", passport: "Passaporto", friends: "Amici", cities: "Paesi e città",
        memories: "Foto e note", "import-flights": "Voli automatici", "photo-scan": "Luoghi dalle foto",
        widgets: "Widget", assistant: "Assistente di viaggio", "passport-book": "Passaporto da sfogliare", medals: "Medaglie 3D",
        "group-trip": "Viaggi di gruppo", luggage: "Valigia"
      }
    }
  }[lang];

  if (it) {
    doc.lang = "it";
    document.title = T.title;
    $$("[data-it]").forEach(function (el) {
      if (el.tagName === "IMG") el.alt = el.dataset.it; else el.textContent = el.dataset.it;
    });
    // Solo testi scritti da noi in questa pagina, mai contenuto esterno.
    $$("[data-it-html]").forEach(function (el) { el.innerHTML = el.dataset.itHtml; });
    $$("[data-it-aria]").forEach(function (el) { el.setAttribute("aria-label", el.dataset.itAria); });
    $$("[data-it-ph]").forEach(function (el) { el.placeholder = el.dataset.itPh; });
    $$("[data-it-href]").forEach(function (a) { a.href = a.dataset.itHref; });
    $$("[data-cursor-it]").forEach(function (el) { el.dataset.cursor = el.dataset.cursorIt; });
    $$(".badge img").forEach(function (img) {
      img.src = img.src.replace("/en-us", "/it-it");
      img.alt = "Scarica su App Store";
    });
    $$("img.shot").forEach(function (img) { img.src = img.getAttribute("src").replace(/^en-/, "it-"); });
    // I link alle sezioni restano sulla pagina italiana.
    $$('a[href="./"]').forEach(function (a) { if (a.id !== "lang-en") a.href = "?lang=it"; });
  }
  $(it ? "#lang-it" : "#lang-en").setAttribute("aria-current", "true");
  $$(".roll > span").forEach(function (s) { s.dataset.text = s.textContent; });
  // ?v= nelle immagini: va aumentato quando cambiano le catture, così browser e GitHub Pages non tengono le vecchie.
  var IMG_V = "?v=4";
  var shotSrc = function (key) { return lang + "-" + key + ".webp" + IMG_V; };

  /* 2. Contenuti ripetuti: striscia, marquee, anello e tavolo. ----------------------------------- */
  var GALLERY = ["map", "itinerary", "around", "expenses", "flight-search", "country", "live-activity", "flights",
    "diary", "photo-places", "world", "widgets", "stats", "rewind-year", "passport"];

  var strip = $(".strip-track");
  if (strip) {
    // Miniature leggere (t-*.webp): a 48 px il testo non si legge, quindi bastano quelle inglesi.
    var html = GALLERY.map(function (k) { return '<img src="t-' + k + '.webp' + IMG_V + '" alt="" width="48" height="104">'; }).join("");
    strip.innerHTML = html + html;
  }
  $$("[data-mq]").forEach(function (row) { row.innerHTML += row.innerHTML; });

  var ring = $(".ring");
  if (ring) {
    ring.innerHTML = GALLERY.map(function (k, i) {
      return '<button class="ring-card" type="button" style="--i:' + i + '" data-shot="' + k + '" aria-label="' + T.shots[k] + '">' +
        '<img src="' + shotSrc(k) + '" alt="" loading="lazy" width="720" height="1565"></button>';
    }).join("");
    ring.style.setProperty("--step", (360 / GALLERY.length) + "deg");
  }
  var table = $(".lighttable");
  var TABLE = ["country", "map", "expenses", "itinerary", "around", "passport", "rewind-year", "flight-search", "diary"];
  if (table) {
    table.innerHTML = TABLE.map(function (k) {
      return '<button class="table-card" type="button" data-shot="' + k + '" aria-label="' + T.shots[k] + '">' +
        '<img src="' + shotSrc(k) + '" alt="" loading="lazy" width="720" height="1565"></button>';
    }).join("");
  }

  /* 3. Loader: la parola si decifra e il contatore arriva a 100. -------------------------------- */
  (function loader() {
    var el = $(".loader");
    if (!doc.classList.contains("loading") || !el) return;
    session.set("tt-intro", "1");
    var word = $(".loader-word", el), count = $(".loader-count", el);
    var target = "TRAVELTO", glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789✈", t0 = performance.now(), dur = 950;
    (function frame(now) {
      var p = clamp((now - t0) / dur);
      count.textContent = String(Math.round(p * 100)).padStart(3, "0");
      var fixed = Math.floor(p * target.length);
      word.textContent = target.split("").map(function (c, i) {
        return i < fixed ? c : glyphs[(Math.random() * glyphs.length) | 0];
      }).join("");
      if (p < 1) return requestAnimationFrame(frame);
      word.textContent = target;
      setTimeout(function () {
        el.classList.add("out");
        doc.classList.remove("loading");
        setTimeout(function () { el.remove(); }, 1100);
      }, 180);
    })(t0);
  })();

  /* 4. Titoli adattati alla larghezza: ogni riga riempie il suo contenitore. --------------------- */
  function fitTitles() {
    $$(".fit-box").forEach(function (box) {
      var cs = getComputedStyle(box);
      var width = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var cap = parseFloat(box.dataset.cap) || Infinity;
      // Un tetto anche sull'altezza, perché l'hero stia in una schermata.
      if (box.dataset.capVh) cap = Math.min(cap, innerHeight * parseFloat(box.dataset.capVh));
      $$(".fit", box).forEach(function (line) {
        line.style.fontSize = "100px";
        var w = line.getBoundingClientRect().width;
        if (w > 0) line.style.fontSize = Math.min(cap, (100 * width / w) * .995) + "px";
      });
    });
  }
  fitTitles();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitTitles(); layout(); });

  /* 5. Ingressi: ogni elemento entra quando arriva sullo schermo. -------------------------------- */
  var revealables = $$("[data-reveal], .fit-box");
  if (motion && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("in"); });
  }

  /* 6. Contatori dei numeri. ------------------------------------------------------------------ */
  (function counters() {
    var els = $$("[data-count]");
    if (!motion || !("IntersectionObserver" in window)) return;
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, end = +el.dataset.count, suffix = el.dataset.suffix || "", t0 = performance.now();
        (function tick(now) {
          var p = clamp((now - t0) / 1400), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
          el.textContent = v + suffix;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: .6 });
    els.forEach(function (el) { el.textContent = "0" + (el.dataset.suffix || ""); co.observe(el); });
  })();

  /* 7. Scena del viaggio, scorrimento orizzontale, anello, citazione, footer: un solo ciclo. ----- */
  var progress = $(".progress"), nav = $(".nav");
  var J = {
    pin: $(".journey-pin"), stage: $(".journey-stage"), stages: $$(".stage"), cards: $$(".fcard"),
    phases: $$(".phase"), pill: $(".phases-pill"), num: $(".jindex-n span"), bar: $(".jindex-bar"), idx: -1
  };
  var W = { pin: $(".works-pin"), track: $(".works-track"), bar: $(".works-bar"), max: 0 };
  var G = { stage: $(".ring-stage"), ring: ring, drag: 0, vel: 0, base: 0, dragging: false };
  var Q = { el: $(".quote"), words: [] };
  var F = { el: $(".footer"), inner: $(".footer-inner") };
  var mqRows = $$(".mq-row");
  var lastY = scrollY, skew = 0;

  // La citazione si accende parola per parola.
  if (Q.el && motion) {
    $$(".quote .fit", Q.el).forEach(function (line) {
      var nodes = Array.prototype.slice.call(line.childNodes);
      line.textContent = "";
      nodes.forEach(function (n) {
        var wrap = n.nodeType === 3 ? null : n.cloneNode(false);
        (n.textContent.match(/\S+\s*/g) || []).forEach(function (w) {
          var s = document.createElement("span");
          s.className = "w";
          s.textContent = w;
          (wrap || line).appendChild(s);
        });
        if (wrap) line.appendChild(wrap);
      });
    });
    Q.words = $$(".w", Q.el);
  }

  function sceneProgress(el) {
    var r = el.getBoundingClientRect(), total = r.height - innerHeight;
    return total > 0 ? clamp(-r.top / total) : (r.top < 0 ? 1 : 0);
  }

  function setStage(i) {
    if (i === J.idx) return;
    J.idx = i;
    J.stage.dataset.stage = i;
    J.stages.forEach(function (s, k) {
      s.classList.toggle("is-on", k <= i);
      s.classList.toggle("is-cur", k === i);
      s.style.zIndex = k + 2;
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
    });
    if (J.num) J.num.textContent = String(i + 1).padStart(2, "0");
    var phase = i < 4 ? 0 : i < 7 ? 1 : 2;
    J.phases.forEach(function (b, k) { b.classList.toggle("is-on", k === phase); });
    var on = J.phases[phase];
    if (on && J.pill) {
      J.pill.style.width = on.offsetWidth + "px";
      J.pill.style.transform = "translateX(" + on.offsetLeft + "px)";
    }
  }

  function update() {
    var y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.setProperty("--p", max > 0 ? y / max : 0);

    // La navigazione sparisce scorrendo giù e torna scorrendo su.
    if (nav && !document.querySelector("dialog[open]")) nav.classList.toggle("is-hidden", y > lastY && y > 240);

    // Il marquee si inclina con la velocità di scorrimento.
    skew += (clamp((y - lastY) * .12, -8, 8) - skew) * .2;
    lastY = y;
    if (!motion) return;
    mqRows.forEach(function (r) { r.style.setProperty("--skew", skew.toFixed(2) + "deg"); });

    if (J.pin) {
      var p = sceneProgress(J.pin), n = J.stages.length, f = p * n;
      setStage(Math.min(n - 1, Math.floor(f)));
      if (J.bar) J.bar.style.setProperty("--jp", p.toFixed(3));
      J.cards.forEach(function (c) {
        var s = +c.dataset.s, d = +c.dataset.depth || 1;
        c.style.setProperty("--fy", ((s + .5 - f) * 70 * d).toFixed(1) + "px");
        c.classList.toggle("is-on", s === J.idx);
        c.classList.toggle("is-near", Math.abs(s - J.idx) === 1);
      });
    }

    if (W.pin && W.max > 0) {
      var wp = sceneProgress(W.pin);
      W.track.style.setProperty("--tx", (-wp * W.max).toFixed(1) + "px");
      if (W.bar) W.bar.style.setProperty("--wp", wp.toFixed(3));
    }

    if (G.stage) {
      var gr = G.stage.getBoundingClientRect();
      G.base = clamp((innerHeight - gr.top) / (innerHeight + gr.height)) * -200;
    }

    if (Q.words.length) {
      var qr = Q.el.getBoundingClientRect(), qp = clamp((innerHeight * .85 - qr.top) / (qr.height + innerHeight * .25));
      Q.words.forEach(function (w, k) { w.classList.toggle("on", k < qp * (Q.words.length + 1)); });
    }

    if (F.el) {
      var fr = F.el.getBoundingClientRect(), v = clamp((innerHeight - fr.top) / fr.height);
      F.inner.style.setProperty("--fy", ((1 - v) * -140).toFixed(1) + "px");
    }
  }

  // Misure che cambiano solo col ridimensionamento.
  function layout() {
    if (motion && W.track && W.pin) {
      W.max = Math.max(0, W.track.scrollWidth - innerWidth);
      W.pin.style.height = (W.max + innerHeight) + "px";
    }
    if (G.ring) {
      var cw = G.ring.offsetWidth || 180;
      var rz = (cw / 2) / Math.tan(Math.PI / GALLERY.length) + cw * .18;
      G.ring.style.setProperty("--rz", rz.toFixed(0) + "px");
    }
    J.idx = -1;
    update();
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }
  addEventListener("scroll", onScroll, { passive: true });
  var resizeTimer, lastW = innerWidth;
  addEventListener("resize", function () {
    // Su iPhone la barra di Safari che compare e sparisce cambia solo l'altezza: niente ricalcolo,
    // altrimenti la pagina cambierebbe altezza a metà scorrimento.
    if (!fine && innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { fitTitles(); layout(); }, 120);
  });
  layout();

  // Le fasi in basso portano alla loro parte della scena.
  J.phases.forEach(function (b) {
    b.addEventListener("click", function () {
      var r = J.pin.getBoundingClientRect(), total = r.height - innerHeight, n = J.stages.length;
      var to = scrollY + r.top + total * ((+b.dataset.to + .5) / n);
      scrollTo({ top: to, behavior: motion ? "smooth" : "auto" });
    });
  });

  /* 8. Anello 3D: gira con lo scorrimento, si trascina con inerzia. -------------------------------- */
  var moved = 0;
  if (G.stage) {
    var startX = 0, lastX = 0;
    G.stage.addEventListener("pointerdown", function (e) {
      G.dragging = true; moved = 0; startX = lastX = e.clientX; G.vel = 0;
      G.stage.classList.add("is-drag");
    });
    addEventListener("pointermove", function (e) {
      if (!G.dragging) return;
      var dx = e.clientX - lastX;
      lastX = e.clientX;
      moved = Math.max(moved, Math.abs(e.clientX - startX));
      G.drag += dx * .25;
      G.vel = dx * .25;
    });
    addEventListener("pointerup", function () {
      if (!G.dragging) return;
      G.dragging = false;
      G.stage.classList.remove("is-drag");
    });
    (function spin() {
      if (!G.dragging) { G.drag += G.vel; G.vel *= .94; }
      G.ring.style.setProperty("--ry", (G.base + G.drag).toFixed(2) + "deg");
      requestAnimationFrame(spin);
    })();
  }

  /* 9. Tavolo luminoso: le schermate si spostano e scivolano con inerzia. ------------------------ */
  function initTable() {
    if (!table || table.dataset.ready) return;
    table.dataset.ready = "1";
    var cards = $$(".table-card", table), W0 = table.clientWidth, H0 = table.clientHeight, top = 10;
    cards.forEach(function (c, i) {
      var cw = c.offsetWidth, ch = c.offsetHeight, cols = Math.min(5, Math.max(2, Math.round(W0 / 220)));
      var col = i % cols, row = Math.floor(i / cols);
      var st = {
        x: (col + .5) * (W0 / cols) - cw / 2 + Math.sin(i * 2.3) * 30,
        y: Math.min(H0 - ch * .6, 30 + row * (H0 * .32) + Math.cos(i * 1.7) * 26),
        r: Math.sin(i * 1.9) * 9, vx: 0, vy: 0, drag: false
      };
      c._st = st;
      var apply = function () {
        c.style.setProperty("--x", st.x.toFixed(1) + "px");
        c.style.setProperty("--y", st.y.toFixed(1) + "px");
        c.style.setProperty("--r", st.r.toFixed(2) + "deg");
      };
      apply();
      var lx, ly, sx, sy;
      c.addEventListener("pointerdown", function (e) {
        st.drag = true; st.vx = st.vy = 0; lx = sx = e.clientX; ly = sy = e.clientY; c._moved = 0;
        c.style.zIndex = ++top;
        c.classList.add("is-drag");
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener("pointermove", function (e) {
        if (!st.drag) return;
        st.vx = e.clientX - lx; st.vy = e.clientY - ly;
        st.x += st.vx; st.y += st.vy; lx = e.clientX; ly = e.clientY;
        c._moved = Math.max(c._moved, Math.hypot(e.clientX - sx, e.clientY - sy));
        apply();
      });
      var end = function () {
        if (!st.drag) return;
        st.drag = false;
        c.classList.remove("is-drag");
        (function glide() {
          if (st.drag) return;
          st.x = clamp(st.x + st.vx, -cw * .4, table.clientWidth - cw * .6);
          st.y = clamp(st.y + st.vy, -ch * .3, table.clientHeight - ch * .5);
          st.vx *= .92; st.vy *= .92;
          apply();
          if (Math.abs(st.vx) + Math.abs(st.vy) > .3) requestAnimationFrame(glide);
        })();
      };
      c.addEventListener("pointerup", end);
      c.addEventListener("pointercancel", end);
    });
  }

  // Schede Anello / Tavolo.
  var tabs = $$(".gallery-tabs [role=tab]");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on);
        $("#" + t.getAttribute("aria-controls")).hidden = !on;
      });
      if (tab.id === "tab-table") initTable();
      layout();
    });
  });

  /* 10. Lightbox a tutto schermo. -------------------------------------------------------------------- */
  var lb = $(".lightbox"), lbImg = $(".lb-img"), lbCap = $(".lb-cap"), lbList = [], lbAt = 0;
  var ALL = GALLERY.concat(["cities", "friends", "memories", "import-flights", "photo-scan", "assistant", "passport-book", "medals"]);
  function showShot(i) {
    lbAt = (i + lbList.length) % lbList.length;
    var k = lbList[lbAt];
    lbImg.src = shotSrc(k);
    lbImg.alt = T.shots[k] || "";
    lbCap.textContent = T.shots[k] || "";
    // Riavvia l'animazione d'ingresso a ogni cambio.
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
  }
  function openShot(key) {
    if (!lb || !key || typeof lb.showModal !== "function") return;
    lbList = ALL.indexOf(key) >= 0 ? ALL : ALL.concat([key]);
    showShot(lbList.indexOf(key));
    lb.showModal();
  }
  if (lb) {
    $(".lb-close").addEventListener("click", function () { lb.close(); });
    $(".lb-prev").addEventListener("click", function () { showShot(lbAt - 1); });
    $(".lb-next").addEventListener("click", function () { showShot(lbAt + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-inner")) lb.close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") showShot(lbAt - 1);
      if (e.key === "ArrowRight") showShot(lbAt + 1);
    });
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-shot]");
    if (!el || el.closest(".lightbox")) return;
    if (el.classList.contains("ring-card") && moved > 6) return;
    if (el.classList.contains("table-card") && el._moved > 6) return;
    openShot(el.dataset.shot);
  });

  /* 11. Righe delle funzioni: anteprima che segue il mouse. ------------------------------------------ */
  var preview = $(".row-preview");
  if (preview && fine) {
    $$(".row").forEach(function (row) {
      row.addEventListener("pointerenter", function () {
        preview.innerHTML = row.dataset.shot
          ? '<img src="' + shotSrc(row.dataset.shot) + '" alt="">'
          : '<div class="ph">' + row.dataset.ph + "</div>";
        preview.classList.add("on");
      });
      row.addEventListener("pointerleave", function () { preview.classList.remove("on"); });
      row.addEventListener("pointermove", function (e) {
        preview.style.setProperty("--px", (e.clientX + 28) + "px");
        preview.style.setProperty("--py", (e.clientY - 150) + "px");
      });
    });
  }

  /* 12. Hero: cielo con stelle e bokeh, luce che segue il cursore. ----------------------------------- */
  (function sky() {
    var hero = $(".hero"), canvas = $(".sky-canvas");
    if (!hero || !canvas || !motion) return;
    var ctx = canvas.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), w = 0, h = 0, run = true;
    var mx = .72, my = .32, tx = .72, ty = .32;
    var stars = [], blobs = [];
    function size() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = []; blobs = [];
      var n = Math.round(w * h / 9000);
      for (var i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.2 + .2, p: Math.random() * 6.3, s: .5 + Math.random() * 1.5 });
      for (var j = 0; j < 9; j++) blobs.push({ x: Math.random() * w, y: Math.random() * h, r: 30 + Math.random() * 90, c: j % 3, d: .2 + Math.random() * .8, p: Math.random() * 6.3 });
    }
    var COLORS = ["71,217,217", "140,102,255", "64,128,255"];
    function draw(t) {
      if (!run) return;
      mx += (tx - mx) * .06; my += (ty - my) * .06;
      hero.style.setProperty("--lx", (mx * 100).toFixed(2) + "%");
      hero.style.setProperty("--ly", (my * 100).toFixed(2) + "%");
      ctx.clearRect(0, 0, w, h);
      var px = (mx - .5), py = (my - .5);
      blobs.forEach(function (b) {
        var x = b.x + Math.sin(t / 4000 + b.p) * 30 - px * 60 * b.d, y = b.y + Math.cos(t / 5000 + b.p) * 24 - py * 40 * b.d;
        var g = ctx.createRadialGradient(x, y, 0, x, y, b.r);
        g.addColorStop(0, "rgba(" + COLORS[b.c] + ",.16)");
        g.addColorStop(1, "rgba(" + COLORS[b.c] + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.283); ctx.fill();
      });
      ctx.fillStyle = "#fff";
      stars.forEach(function (s) {
        ctx.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(t / 900 * s.s + s.p));
        ctx.beginPath(); ctx.arc(s.x - px * 10 * s.r, s.y - py * 10 * s.r, s.r, 0, 6.283); ctx.fill();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }
    size();
    addEventListener("resize", size);
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height;
    });
    // Fermo quando l'hero non si vede.
    new IntersectionObserver(function (es) {
      var vis = es[0].isIntersecting;
      if (vis && !run) { run = true; requestAnimationFrame(draw); }
      run = vis;
    }).observe(hero);
    requestAnimationFrame(draw);
  })();

  /* 13. Cursore personalizzato, pulsanti magnetici, inclinazione 3D. --------------------------------- */
  if (fine && motion) {
    doc.classList.add("has-cursor");
    var cur = $(".cursor"), ringEl = $(".cursor-ring"), dot = $(".cursor-dot"), label = $(".cursor-label");
    var trail = $$(".cursor-trail i").map(function (el) { return { el: el, x: 0, y: 0 }; });
    var cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      cx = e.clientX; cy = e.clientY;
      doc.style.setProperty("--mx", cx + "px");
      doc.style.setProperty("--my", cy + "px");
      var veil = $(".cinema-veil");
      if (veil) { veil.style.setProperty("--mx", cx + "px"); veil.style.setProperty("--my", cy + "px"); }
      var t = e.target.closest && e.target.closest("[data-cursor], a, button, summary, .chip");
      cur.classList.toggle("is-hover", !!(t && t.dataset.cursor));
      cur.classList.toggle("is-link", !!(t && !t.dataset.cursor));
      label.textContent = t && t.dataset.cursor ? t.dataset.cursor : "";
    }, { passive: true });
    addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse") return;
      cur.classList.add("is-down");
      var r = document.createElement("span");
      r.className = "ripple";
      r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
      document.body.appendChild(r);
      setTimeout(function () { r.remove(); }, 750);
    });
    addEventListener("pointerup", function () { cur.classList.remove("is-down"); });
    document.addEventListener("mouseleave", function () { cur.style.opacity = 0; });
    document.addEventListener("mouseenter", function () { cur.style.opacity = 1; });
    (function follow() {
      rx += (cx - rx) * .2; ry += (cy - ry) * .2;
      ringEl.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      dot.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
      var px = cx, py = cy;
      trail.forEach(function (p, i) {
        p.x += (px - p.x) * (.35 - i * .04); p.y += (py - p.y) * (.35 - i * .04);
        p.el.style.transform = "translate3d(" + p.x + "px," + p.y + "px,0) scale(" + (1 - i * .15) + ")";
        px = p.x; py = p.y;
      });
      requestAnimationFrame(follow);
    })();

    $$(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = "translate(" + (dx * .22).toFixed(1) + "px," + (dy * .32).toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });

    $$(".tilt").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add("is-tilting");
        el.style.setProperty("--rx", ((.5 - y) * 12).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((x - .5) * 14).toFixed(2) + "deg");
        el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* 14. Modulo di contatto: apre l'app di posta, niente server. ---------------------------------------- */
  var form = $("#contact-form");
  if (form) {
    var chips = $$("[data-topic]", form), msg = $("#message"), err = $("#form-error");
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        chips.forEach(function (o) { o.setAttribute("aria-pressed", o === c); });
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = msg.value.trim();
      err.hidden = !!text;
      if (!text) { msg.focus(); return; }
      var on = chips.filter(function (c) { return c.getAttribute("aria-pressed") === "true"; })[0] || chips[0];
      var topic = it ? on.dataset.topicIt : on.dataset.topic;
      location.href = "mailto:traveltoapp1@gmail.com?subject=" + encodeURIComponent(T.mailSubject + topic) +
        "&body=" + encodeURIComponent(text);
    });
  }

  /* 15. Avvisi, modalità cinema (C), cartolina '79 (Konami), palette comandi (⌘K). ------------------- */
  var toastEl = $(".toast"), toastTimer;
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }
  function toggleCinema() {
    var on = doc.classList.toggle("cinema");
    toast(on ? T.cinemaOn : T.cinemaOff);
  }
  var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"], kAt = 0;

  var pal = $(".palette"), palInput = $(".palette-input"), palList = $(".palette-list"), palSel = 0, palItems = [];
  var CMDS = [
    { id: "journey", go: "#journey" }, { id: "world", go: "#world" }, { id: "about", go: "#about" },
    { id: "gallery", go: "#gallery" }, { id: "features", go: "#features" }, { id: "iphone", go: "#iphone" },
    { id: "support", go: "#support" }, { id: "top", go: "#top" },
    { id: "cinema", key: "C", run: toggleCinema },
    { id: "lang", run: function () { location.href = it ? "./" : "?lang=it"; } },
    { id: "store", run: function () { location.href = "https://apps.apple.com/app/travelto/id6825086985"; } },
    { id: "privacy", run: function () { location.href = it ? "/privacy/" : "/privacy/en.html"; } }
  ];
  function renderPalette() {
    var q = palInput.value.trim().toLowerCase();
    palItems = CMDS.filter(function (c) { return T.cmds[c.id].toLowerCase().indexOf(q) >= 0; });
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    palList.innerHTML = palItems.map(function (c, i) {
      return '<li><button class="palette-item" type="button" role="option" data-i="' + i + '" aria-selected="' + (i === palSel) + '">' +
        "<span>" + T.cmds[c.id] + "</span>" + (c.key ? "<kbd>" + c.key + "</kbd>" : c.go ? "<kbd>↵</kbd>" : "") + "</button></li>";
    }).join("");
  }
  function runCmd(c) {
    if (!c) return;
    pal.close();
    if (c.go) {
      var t = $(c.go);
      if (t) t.scrollIntoView({ behavior: motion ? "smooth" : "auto" });
    } else c.run();
  }
  function openPalette() {
    if (!pal || typeof pal.showModal !== "function") return;
    palInput.value = ""; palSel = 0; renderPalette();
    pal.showModal();
    palInput.focus();
  }
  if (pal) {
    palInput.addEventListener("input", function () { palSel = 0; renderPalette(); });
    palInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); palSel = (palSel + 1) % Math.max(1, palItems.length); renderPalette(); }
      if (e.key === "ArrowUp") { e.preventDefault(); palSel = (palSel - 1 + palItems.length) % Math.max(1, palItems.length); renderPalette(); }
      if (e.key === "Enter") { e.preventDefault(); runCmd(palItems[palSel]); }
    });
    palList.addEventListener("click", function (e) {
      var b = e.target.closest(".palette-item");
      if (b) runCmd(palItems[+b.dataset.i]);
    });
    pal.addEventListener("click", function (e) { if (e.target === pal) pal.close(); });
  }
  $$("[data-palette]").forEach(function (b) { b.addEventListener("click", openPalette); });

  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); return; }
    if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "c" || e.key === "C") toggleCinema();
    var want = KONAMI[kAt];
    kAt = (e.key === want || e.key.toLowerCase() === want) ? kAt + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (kAt === KONAMI.length) {
      kAt = 0;
      var on = doc.classList.toggle("postcard");
      toast(on ? T.postcardOn : T.postcardOff);
      requestAnimationFrame(function () { fitTitles(); layout(); });
    }
  });

  // Segnale per lo script nell'head: le animazioni possono restare accese.
  doc.classList.add("ready");
})();
