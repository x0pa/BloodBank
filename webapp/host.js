// Desktop-style Blood Bank web app backed by Blood WebAssembly exports.
const $ = (id) => document.getElementById(id);

const COLORS = [
  { name: "Red", hex: "#f53a4b" },
  { name: "Orange", hex: "#ff9d55" },
  { name: "Yellow", hex: "#f2cb57" },
  { name: "Green", hex: "#66c39a" },
  { name: "Blue", hex: "#6b9fe9" },
  { name: "Purple", hex: "#b08ae7" },
];

const STORAGE_MARKS = "bloodbank.samples.v1";
const STORAGE_TAGS = "bloodbank.tags.v1";
const KINDS = ["", "Image"];
const SORTS = ["Name", "Rating", "Type"];

let bank = null;
let library = [];
let visible = [];
let selected = "";
let viewMode = "all"; // "all" | "fav" | "samples"
let minStars = 0;
let filterColor = 0;
let filterKind = 0;
let sortIndex = 0;
let query = "";
let zoomed = false;

const marks = new Map();
const tagsMap = new Map();
const metaMap = new Map();

function saveState() {
  try {
    localStorage.setItem(STORAGE_MARKS, JSON.stringify([...marks]));
    localStorage.setItem(STORAGE_TAGS, JSON.stringify([...tagsMap]));
  } catch {}
}

function getKind(name) {
  const ext = name.split(".").pop().toLowerCase();
  return ["jpg", "jpeg", "png", "webp", "gif"].includes(ext) ? "Image" : "Asset";
}

function getCode(name) {
  return marks.get(name) || 0;
}

function getTags(name) {
  return tagsMap.get(name) || [];
}

function buildStars(container, value, onClick, isFilter) {
  container.replaceChildren(
    ...[1, 2, 3, 4, 5].map((n) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "star-btn" + (n <= value ? " on" : "");
      btn.textContent = "★";
      btn.setAttribute("aria-label", isFilter ? `Minimum ${n} ${n === 1 ? "star" : "stars"}` : `Set ${n} ${n === 1 ? "star" : "stars"}`);
      btn.onclick = () => onClick(n);
      return btn;
    })
  );
}

function buildColors(container, activeIndex, onClick, isFilter) {
  container.replaceChildren(
    ...COLORS.map((c, i) => {
      const idx = i + 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "drop-btn" + (activeIndex === idx ? " active" : "");
      btn.title = c.name;
      btn.setAttribute("aria-label", isFilter ? `Filter by ${c.name}` : `Set label to ${c.name}`);
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = c.hex;
      btn.append(dot);
      btn.onclick = () => onClick(idx);
      return btn;
    })
  );
}

function edit(name, action, value) {
  marks.set(name, bank.bank_edit(getCode(name), action, value));
  saveState();
  renderAll();
}

function computeVisible() {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const onlyFav = viewMode === "fav";
  const wantKind = KINDS[filterKind];
  let list = library.filter((name) => {
    const code = getCode(name);
    if (!bank.bank_matches(code, minStars, onlyFav, filterColor)) return false;
    if (wantKind && getKind(name) !== wantKind) return false;
    if (terms.length) {
      const hay = `${name} ${getKind(name)} ${getTags(name).join(" ")}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  if (sortIndex === 0) list.sort((a, b) => a.localeCompare(b));
  if (sortIndex === 1) list.sort((a, b) => (getCode(b) & 7) - (getCode(a) & 7) || a.localeCompare(b));
  if (sortIndex === 2) list.sort((a, b) => getKind(a).localeCompare(getKind(b)) || a.localeCompare(b));
  return list;
}

function renderSidebar() {
  const favCount = library.filter((n) => (getCode(n) & 8) !== 0).length;
  $("nav-all-count").textContent = String(library.length);
  $("nav-fav-count").textContent = String(favCount);
  $("nav-all").classList.toggle("active", viewMode === "all");
  $("nav-fav").classList.toggle("active", viewMode === "fav");
  $("nav-samples").classList.toggle("active", viewMode === "samples");

  buildStars($("filter-stars"), minStars, (n) => {
    minStars = minStars === n ? 0 : n;
    renderAll();
  }, true);

  buildColors($("filter-colors"), filterColor, (idx) => {
    filterColor = filterColor === idx ? 0 : idx;
    renderAll();
  }, true);

  const kindLabel = KINDS[filterKind] || "All types";
  $("filter-kind").textContent = kindLabel;
  $("filter-kind").classList.toggle("active", filterKind !== 0);
}

function renderGrid() {
  visible = computeVisible();
  if (visible.length && !visible.includes(selected)) selected = visible[0];
  if (!visible.length) selected = "";

  $("view-title").textContent = viewMode === "fav" ? "Favorites" : viewMode === "samples" ? "Studio Samples" : "All assets";
  $("count").textContent = visible.length === 1 ? "1 asset" : visible.length ? `${visible.length} assets` : "No matching assets";
  $("sort-btn").textContent = `Sort by ${SORTS[sortIndex]}`;

  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No matching assets";
    $("library").replaceChildren(empty);
    return;
  }

  $("library").replaceChildren(
    ...visible.map((name) => {
      const code = getCode(name);
      const stars = code & 7;
      const fav = (code & 8) !== 0;
      const colorIdx = code >> 4;

      const card = document.createElement("div");
      card.className = "card" + (name === selected ? " selected" : "");
      card.setAttribute("role", "option");
      card.setAttribute("aria-selected", String(name === selected));

      const media = document.createElement("div");
      media.className = "card-media";
      const img = new Image();
      img.src = "samples/" + encodeURIComponent(name);
      img.alt = name;
      img.loading = "lazy";
      img.onload = () => {
        if (!metaMap.has(name)) {
          metaMap.set(name, { w: img.naturalWidth, h: img.naturalHeight });
          if (name === selected) renderInspector();
        }
      };
      media.append(img);

      const title = document.createElement("div");
      title.className = "card-name";
      title.textContent = name;

      const badges = document.createElement("div");
      badges.className = "card-badges";
      if (stars > 0) {
        const s = document.createElement("span");
        s.className = "card-stars";
        s.textContent = "★".repeat(stars);
        badges.append(s);
      }
      if (colorIdx > 0 && COLORS[colorIdx - 1]) {
        const dot = document.createElement("span");
        dot.className = "dot sm";
        dot.style.background = COLORS[colorIdx - 1].hex;
        dot.title = COLORS[colorIdx - 1].name;
        badges.append(dot);
      }
      if (fav) {
        const h = document.createElement("span");
        h.className = "card-heart";
        h.textContent = "♥";
        badges.append(h);
      }

      card.append(media, title, badges);
      card.onclick = () => {
        selected = name;
        renderGrid();
        renderInspector();
        if (window.matchMedia("(max-width: 720px)").matches) {
          const inspectorEl = $("inspector");
          const sidebarEl = document.querySelector(".sidebar");
          const backdropEl = $("sheet-backdrop");
          if (sidebarEl) sidebarEl.classList.remove("mobile-open");
          if ($("m-filters")) $("m-filters").classList.remove("active");
          inspectorEl.classList.add("mobile-open");
          backdropEl.hidden = false;
          if ($("m-inspect")) $("m-inspect").classList.add("active");
        }
      };
      card.ondblclick = () => {
        selected = name;
        openPreview();
      };
      return card;
    })
  );
}

function renderInspector() {
  if (!selected) {
    $("inspector-empty").hidden = false;
    $("inspector-content").hidden = true;
    return;
  }
  $("inspector-empty").hidden = true;
  $("inspector-content").hidden = false;

  const code = getCode(selected);
  const stars = code & 7;
  const fav = (code & 8) !== 0;
  const colorIdx = code >> 4;
  const dims = metaMap.get(selected);

  $("insp-img").src = "samples/" + encodeURIComponent(selected);
  $("insp-img").alt = selected;
  $("insp-name").textContent = selected;
  $("insp-fav").classList.toggle("active", fav);
  $("insp-details").textContent = dims
    ? `${getKind(selected)} · ${dims.w} × ${dims.h} px`
    : getKind(selected);

  buildStars($("insp-stars"), stars, (n) => edit(selected, 1, n), false);
  buildColors($("insp-colors"), colorIdx, (idx) => edit(selected, 3, idx), false);

  const tags = getTags(selected);
  $("insp-tags").replaceChildren(
    ...tags.map((t) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "tag-chip";
      chip.textContent = `${t}  ×`;
      chip.onclick = () => {
        tagsMap.set(selected, getTags(selected).filter((x) => x !== t));
        saveState();
        renderAll();
      };
      return chip;
    })
  );
}

function paintPreview() {
  if (!selected || !visible.length) return;
  const pos = visible.indexOf(selected);
  $("preview-pos").textContent = `${pos + 1} / ${visible.length}`;
  $("name").textContent = selected;
  $("photo").src = "samples/" + encodeURIComponent(selected);
  $("photo").alt = selected;
  $("photo").classList.toggle("zoomed", zoomed);
  $("zoom-btn").textContent = zoomed ? "Fit" : "Zoom";

  $("filmstrip").replaceChildren(
    ...visible.map((name) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "strip-thumb" + (name === selected ? " selected" : "");
      const img = new Image();
      img.src = "samples/" + encodeURIComponent(name);
      img.alt = name;
      btn.append(img);
      btn.onclick = () => {
        selected = name;
        zoomed = false;
        paintPreview();
        renderGrid();
        renderInspector();
      };
      return btn;
    })
  );
}

function openPreview() {
  if (!selected) return;
  zoomed = false;
  paintPreview();
  if (!$("preview").open) $("preview").showModal();
}

function step(previous) {
  if (!visible.length) return;
  const idx = visible.indexOf(selected);
  selected = visible[bank.bank_step(idx < 0 ? 0 : idx, visible.length, previous)];
  zoomed = false;
  renderGrid();
  renderInspector();
  if ($("preview").open) paintPreview();
}

function renderAll() {
  renderSidebar();
  renderGrid();
  renderInspector();
}

async function start() {
  const [modRes, listRes] = await Promise.all([fetch("bank.wasm"), fetch("samples.json")]);
  if (!modRes.ok || !listRes.ok) throw new Error("Missing demo files");
  bank = (await WebAssembly.instantiate(await modRes.arrayBuffer())).instance.exports;
  library = await listRes.json();

  try {
    for (const [k, v] of JSON.parse(localStorage.getItem(STORAGE_MARKS) || "[]")) marks.set(k, v);
    for (const [k, v] of JSON.parse(localStorage.getItem(STORAGE_TAGS) || "[]")) tagsMap.set(k, v);
  } catch {}

  if (library.length) selected = library[0];

  // Header & sidebar bindings
  $("search").oninput = (e) => { query = e.target.value; renderAll(); };
  $("toggle-panels").onclick = () => $("workspace").classList.toggle("no-panels");
  $("nav-all").onclick = () => { viewMode = "all"; renderAll(); };
  $("nav-fav").onclick = () => { viewMode = "fav"; renderAll(); };
  $("nav-samples").onclick = () => { viewMode = "samples"; renderAll(); };
  $("filter-kind").onclick = () => { filterKind = (filterKind + 1) % KINDS.length; renderAll(); };
  $("clear-filters").onclick = () => { minStars = 0; filterColor = 0; filterKind = 0; query = ""; $("search").value = ""; renderAll(); };
  $("sort-btn").onclick = () => { sortIndex = (sortIndex + 1) % SORTS.length; renderGrid(); };
  $("tile-size").oninput = (e) => document.documentElement.style.setProperty("--tile", `${e.target.value}px`);

  // Inspector bindings
  $("insp-open").onclick = openPreview;
  $("insp-fav").onclick = () => selected && edit(selected, 2, 0);
  $("insp-clear-rating").onclick = () => {
    if (!selected) return;
    const cur = getCode(selected) & 7;
    if (cur > 0) edit(selected, 1, cur);
  };
  $("tag-form").onsubmit = (e) => {
    e.preventDefault();
    const word = $("tag-input").value.trim();
    if (!selected || !word) return;
    const cur = getTags(selected);
    if (!cur.includes(word)) {
      tagsMap.set(selected, [...cur, word]);
      saveState();
      renderAll();
    }
    $("tag-input").value = "";
  };

  // Preview bindings
  $("prev").onclick = () => step(true);
  $("next").onclick = () => step(false);
  $("close").onclick = () => $("preview").close();
  $("zoom-btn").onclick = () => { zoomed = !zoomed; paintPreview(); };
  $("photo").onclick = () => { zoomed = !zoomed; paintPreview(); };

  // Mobile bottom-nav & bottom-sheet drawers
  const sidebarEl = document.querySelector(".sidebar");
  const inspectorEl = $("inspector");
  const backdropEl = $("sheet-backdrop");
  const closeSheets = () => {
    sidebarEl.classList.remove("mobile-open");
    inspectorEl.classList.remove("mobile-open");
    backdropEl.hidden = true;
    $("m-filters").classList.remove("active");
    $("m-inspect").classList.remove("active");
  };
  const openSheet = (el, tab) => {
    const alreadyOpen = el.classList.contains("mobile-open");
    closeSheets();
    if (!alreadyOpen) {
      el.classList.add("mobile-open");
      backdropEl.hidden = false;
      tab.classList.add("active");
    }
  };
  backdropEl.onclick = closeSheets;
  if ($("close-inspector")) $("close-inspector").onclick = closeSheets;
  if ($("m-all")) $("m-all").onclick = () => {
    viewMode = "all";
    closeSheets();
    $("m-all").classList.add("active");
    $("m-fav").classList.remove("active");
    renderAll();
  };
  if ($("m-fav")) $("m-fav").onclick = () => {
    viewMode = "fav";
    closeSheets();
    $("m-fav").classList.add("active");
    $("m-all").classList.remove("active");
    renderAll();
  };
  if ($("m-filters")) $("m-filters").onclick = () => openSheet(sidebarEl, $("m-filters"));
  if ($("m-inspect")) $("m-inspect").onclick = () => openSheet(inspectorEl, $("m-inspect"));

  // Keyboard shortcuts matching desktop app
  document.addEventListener("keydown", (e) => {
    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(false); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(true); }
    else if (e.key === " " && !$("preview").open && selected) { e.preventDefault(); openPreview(); }
    else if (e.key === "Tab") { e.preventDefault(); $("workspace").classList.toggle("no-panels"); }
    else if (e.key >= "1" && e.key <= "5" && selected) { edit(selected, 1, Number(e.key)); }
    else if (e.key === "0" && selected) {
      const cur = getCode(selected) & 7;
      if (cur > 0) edit(selected, 1, cur);
    }
    else if (e.key.toLowerCase() === "f" && selected) { edit(selected, 2, 0); }
  });

  renderAll();
}

start().catch(() => {
  $("count").textContent = "Could not load Studio Samples. Reload to try again.";
});
