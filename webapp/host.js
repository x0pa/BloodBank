// Browser adapter for the Blood WebAssembly exports.
const byId = id => document.getElementById(id);
const colors = ["Any", "Red", "Orange", "Yellow", "Green", "Blue", "Purple"];
const preview = byId("preview");
const storageKey = "bloodbank.samples.v1";
let library, visible, selected, bank;
const marks = new Map();
const controls = [];

function paint() {
  const code = marks.get(selected) || 0;
  byId("name").textContent = selected;
  byId("photo").src = "samples/" + encodeURIComponent(selected);
  byId("photo").alt = selected;
  for (const [button, test] of controls) button.setAttribute("aria-pressed", test(code));
  byId("label").value = code >> 4;
}

function render() {
  visible = library.filter(name => bank.bank_matches(marks.get(name) || 0,
    +byId("rating").value, byId("favorite").checked, +byId("color").value));
  byId("count").textContent = visible.length ? visible.length + " photos" : "No matching photos";
  byId("library").replaceChildren(...visible.map(name => {
    const code = marks.get(name) || 0;
    const card = document.createElement("button");
    const image = new Image();
    image.src = "samples/" + encodeURIComponent(name);
    image.alt = "";
    const caption = document.createElement("span");
    caption.textContent = name.replace(/\.[^.]+$/, "");
    const info = document.createElement("small");
    info.textContent = "★".repeat(code & 7) + (code & 8 ? "  ♥" : "") + (code >> 4 ? "  " + colors[code >> 4] : "");
    caption.append(info);
    card.append(image, caption);
    card.onclick = () => { selected = name; paint(); preview.showModal(); };
    return card;
  }));
}

function edit(action, value) {
  marks.set(selected, bank.bank_edit(marks.get(selected) || 0, action, value));
  try { localStorage.setItem(storageKey, JSON.stringify([...marks])); } catch {}
  paint();
}

function move(previous) {
  selected = visible[bank.bank_step(visible.indexOf(selected), visible.length, previous)];
  paint();
}

async function start() {
  const [module, manifest] = await Promise.all([fetch("bank.wasm"), fetch("samples.json")]);
  if (!module.ok || !manifest.ok) throw new Error("Missing demo files");
  bank = (await WebAssembly.instantiate(await module.arrayBuffer())).instance.exports;
  library = await manifest.json();
  try { for (const [key, value] of JSON.parse(localStorage.getItem(storageKey) || "[]")) marks.set(key, value); } catch {}
  const label = document.createElement("select");
  label.id = "label";
  label.setAttribute("aria-label", "Color label");
  colors.forEach((name, index) => {
    byId("color").add(new Option(name, index));
    label.add(new Option(index ? name : "No label", index));
  });
  label.onchange = () => edit(3, +label.value);
  function button(text, title, action, value, test) {
    const el = document.createElement("button");
    el.textContent = text;
    el.setAttribute("aria-label", title);
    el.onclick = () => edit(action, value);
    controls.push([el, test]);
    byId("edits").append(el);
  }
  for (let i = 1; i <= 5; i++) button("★", i + " stars", 1, i, code => (code & 7) >= i);
  button("♥", "Favorite", 2, 0, code => !!(code & 8));
  byId("edits").append(label);
  byId("next").onclick = () => move(false);
  byId("prev").onclick = () => move(true);
  byId("close").onclick = () => preview.close();
  preview.onclose = render;
  preview.onkeydown = event => {
    if (event.target === label) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") move(event.key === "ArrowLeft");
  };
  for (const id of ["rating", "color", "favorite"]) byId(id).onchange = render;
  render();
}
start().catch(() => { byId("count").textContent = "Could not load Studio Samples. Reload to try again."; });
