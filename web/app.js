"use strict";
const $ = (id) => document.getElementById(id);
const screens = [
  {
    file: "library",
    title: "Library",
    note: "Browse your folders and collections, then inspect a photo’s details without leaving the grid.",
  },
  {
    file: "review",
    title: "Review",
    note: "Select up to four photographs to compare their composition and color side by side.",
  },
  {
    file: "metadata",
    title: "Metadata",
    note: "Edit the selected image’s caption and credits, then save them to the catalog or a new XMP sidecar.",
  },
  {
    file: "workflow",
    title: "Export",
    note: "Choose a file format, size limit, and naming pattern for your selected images.",
  },
  {
    file: "sheet",
    title: "Contact sheets",
    note: "Create a printable A4 PDF with twelve images per page and a caption under each frame.",
  },
];
const tabs = [...document.querySelectorAll(".tabs button")];
const tour = $("tour");
const viewer = tour.querySelector(".tour-view");
let current = 0;
function showScreen(index, inTour) {
  const screen = screens[index];
  const image = $(inTour ? "tourImage" : "galleryImage");
  image.src = "assets/" + screen.file + ".webp";
  image.alt = "Blood Room " + screen.title + " view";
  $(inTour ? "tourNote" : "galleryNote").textContent = screen.note;
  if (inTour) {
    current = index;
    $("tourTitle").textContent = screen.title;
    viewer.classList.remove("zoom");
    viewer.scrollTo(0, 0);
  } else {
    $("gallery").dataset.tour = index;
    tabs.forEach((tab, i) =>
      tab.setAttribute("aria-pressed", String(i === index)),
    );
  }
}
tabs.forEach((tab, i) => (tab.onclick = () => showScreen(i, false)));
showScreen(0, false);
document.querySelectorAll("[data-tour]").forEach((button) => {
  button.onclick = () => {
    showScreen(Number(button.dataset.tour), true);
    tour.showModal();
  };
});
function step(direction) {
  showScreen((current + direction + screens.length) % screens.length, true);
}
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
tour.onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    step(e.key === "ArrowLeft" ? -1 : 1);
  }
};
viewer.onclick = () => viewer.classList.toggle("zoom");
document
  .querySelectorAll("[data-start]")
  .forEach((button) => (button.onclick = () => $("setup").showModal()));
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      dialog.close();
  };
});
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icons[el.dataset.icon]));
const links = [...$("nav").querySelectorAll("a")];
function setMenu(open) {
  $("menu").setAttribute("aria-expanded", String(open));
  $("nav").classList.toggle("open", open);
}
$("menu").onclick = () => setMenu(!$("nav").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("#menu")) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});
function highlightSection() {
  const active = links
    .filter(
      (link) =>
        document.querySelector(link.hash).getBoundingClientRect().top <=
        innerHeight * 0.33,
    )
    .pop();
  links.forEach((link) => link.classList.toggle("active", link === active));
}
window.addEventListener("scroll", highlightSection, { passive: true });
highlightSection();
