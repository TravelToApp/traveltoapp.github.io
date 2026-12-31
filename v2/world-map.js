// The interactive map of the visited-countries guides. The list of countries is in the page (pages.py writes it) and is
// the accessible way in: the drawing only mirrors its checkboxes. Shapes: world.json, from sito-build/world.py.
(() => {
  const root = document.getElementById("world"), it = document.documentElement.lang === "it";
  const boxes = [...root.querySelectorAll("input[name=country]")], byCode = new Map(boxes.map(b => [b.value, b]));
  const svg = root.querySelector("svg"), KEY = "travelto.visited", NS = "http://www.w3.org/2000/svg";
  const say = root.querySelector("[data-said]"), save = root.querySelector("[data-save]"), clear = root.querySelector("[data-clear]");
  const name = b => b.parentElement.textContent.trim();
  const share = n => new Intl.NumberFormat(it ? "it" : "en", { style: "percent", maximumFractionDigits: 1 }).format(n / boxes.length);
  const words = n => it ? (n === 1 ? "paese visitato" : "paesi visitati") : (n === 1 ? "country visited" : "countries visited");
  let world;

  // Private windows can refuse storage: the map still works, it just isn't remembered.
  try { for (const c of JSON.parse(localStorage.getItem(KEY)) || []) if (byCode.has(c)) byCode.get(c).checked = true; } catch {}

  function refresh() {
    const on = boxes.filter(b => b.checked);
    root.querySelector("[data-count]").textContent = on.length;
    root.querySelector("[data-words]").textContent = words(on.length);
    root.querySelector("[data-share]").textContent = share(on.length) + (it ? " del mondo" : " of the world");
    for (const d of root.querySelectorAll("details")) {
      const all = [...d.querySelectorAll("input")];
      d.querySelector("[data-part]").textContent = `${all.filter(b => b.checked).length}/${all.length}`;
    }
    for (const p of svg.querySelectorAll("[data-code]")) p.classList.toggle("on", byCode.get(p.dataset.code).checked);
    save.disabled = !world || !on.length; clear.hidden = !on.length;
    try { localStorage.setItem(KEY, JSON.stringify(on.map(b => b.value))); } catch {}
  }
  function changed(b) {
    refresh();
    say.textContent = name(b) + (b.checked ? (it ? ": aggiunto" : " added") : (it ? ": tolto" : " removed"));
  }
  boxes.forEach(b => b.addEventListener("change", () => changed(b)));
  clear.addEventListener("click", () => {
    if (clear.dataset.sure) { boxes.forEach(b => b.checked = false); refresh(); say.textContent = it ? "Mappa svuotata" : "Map cleared"; }
    clear.textContent = clear.dataset.sure ? clear.dataset.label : (it ? "Tocca di nuovo per svuotare" : "Tap again to clear");
    clear.dataset.sure = clear.dataset.sure ? "" : "1";
  });

  const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  root.querySelector("input[type=search]").addEventListener("input", e => {
    const q = plain(e.target.value.trim());
    boxes.forEach(b => b.parentElement.hidden = !plain(name(b)).includes(q));
    for (const d of root.querySelectorAll("details")) { d.hidden = !d.querySelector("label:not([hidden])"); d.open = !!q && !d.hidden; }
  });

  for (const b of root.querySelectorAll("[data-view]")) b.addEventListener("click", () => {
    if (!world) return;
    svg.setAttribute("viewBox", world.views[b.dataset.view].join(" "));
    root.querySelectorAll("[data-view]").forEach(o => o.setAttribute("aria-pressed", o === b));
  });

  // The picture: 1080×1350, the tall format of Instagram, also fine in a chat.
  async function picture() {
    const c = document.createElement("canvas"), g = c.getContext("2d"), on = boxes.filter(b => b.checked);
    c.width = 1080; c.height = 1350;
    const font = (size, weight) => `${weight} ${size}px "Inter Tight", -apple-system, "Segoe UI", sans-serif`;
    await Promise.all([700, 500].map(w => document.fonts.load(font(40, w)))).catch(() => {});
    const glow = (x0, x1) => { const f = g.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, "#47d9d9"); f.addColorStop(.48, "#6f9dff"); f.addColorStop(1, "#ad5cff"); return f; };
    g.fillStyle = "#04060d"; g.fillRect(0, 0, 1080, 1350);
    const sky = g.createRadialGradient(540, -120, 0, 540, -120, 900); sky.addColorStop(0, "rgba(110,110,255,.28)"); sky.addColorStop(1, "rgba(110,110,255,0)");
    g.fillStyle = sky; g.fillRect(0, 0, 1080, 1350);

    g.textAlign = "center"; g.fillStyle = glow(340, 740); g.font = font(230, 700); g.fillText(on.length, 540, 300);
    g.fillStyle = "#fff"; g.font = font(54, 700); g.fillText(words(on.length), 540, 385);
    g.fillStyle = "rgba(255,255,255,.64)"; g.font = font(38, 500); g.fillText(share(on.length) + (it ? " del mondo" : " of the world"), 540, 442);

    const [, , w] = world.views.world, k = 1020 / w;
    g.save(); g.translate(30, 500); g.scale(k, k);
    g.fillStyle = "rgba(255,255,255,.13)"; g.fill(new Path2D(world.neutral), "evenodd");
    const lit = glow(0, w);
    for (const [code, d] of Object.entries(world.paths)) {
      g.fillStyle = byCode.get(code).checked ? lit : "rgba(255,255,255,.13)";
      const p = new Path2D(d); g.fill(p, "evenodd");
      if (code !== "AQ") { g.strokeStyle = "#04060d"; g.lineWidth = 1; g.stroke(p); } // its outline is cut at 0°: a line would show
    }
    g.restore();

    const parts = [...root.querySelectorAll("details")].map(d => [d.dataset.name, d.querySelectorAll("input:checked").length]).filter(p => p[1]);
    const cols = Math.min(parts.length, 4);
    parts.forEach(([label, n], i) => {
      const row = Math.floor(i / 4), inRow = Math.min(cols, parts.length - row * 4), x = 540 + (i % 4 - (inRow - 1) / 2) * 245, y = 1090 + row * 92;
      g.fillStyle = "#fff"; g.font = font(38, 700); g.fillText(n, x, y);
      g.fillStyle = "rgba(255,255,255,.64)"; g.font = font(25, 500); g.fillText(label, x, y + 34);
    });
    g.fillStyle = glow(380, 700); g.font = font(36, 700); g.fillText("traveltoapp.app", 540, 1282);
    g.fillStyle = "rgba(255,255,255,.4)"; g.font = font(17, 500);
    g.fillText((it ? "Confini: " : "Borders: ") + "geoBoundaries, © OpenStreetMap contributors · traveltoapp.app/credits", 540, 1322);
    return new Promise(done => c.toBlob(done, "image/png"));
  }
  save.addEventListener("click", async () => {
    const file = new File([await picture()], it ? "paesi-visitati.png" : "visited-countries.png", { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say.textContent = it ? "Immagine salvata nei download" : "Image saved to your downloads";
  });

  refresh();
  fetch("/v2/world.json").then(r => { if (!r.ok) throw r.status; return r.json(); }).then(data => {
    world = data;
    const add = (d, code) => {
      const p = svg.appendChild(document.createElementNS(NS, "path")); p.setAttribute("d", d);
      if (code) { p.dataset.code = code; p.appendChild(document.createElementNS(NS, "title")).textContent = name(byCode.get(code)); }
    };
    add(world.neutral); // disputed areas: land, but of no country, as in the app
    for (const [code, d] of Object.entries(world.paths)) add(d, code);
    svg.addEventListener("click", e => {
      const b = byCode.get(e.target.closest("[data-code]")?.dataset.code);
      if (b) { b.checked = !b.checked; changed(b); }
    });
    refresh();
  }).catch(() => { say.textContent = it ? "La mappa non si è caricata: puoi usare l'elenco, o ricaricare la pagina." : "The map didn't load: use the list, or reload the page."; });
})();
