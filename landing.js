const nav = document.getElementById("nav");
const burger = document.getElementById("burger");
const drawer = document.getElementById("drawer");
const zones = [...document.querySelectorAll("[data-nav]")];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- меню: прозрачное с размытием, цвет по секции ---------- */
function updateNav() {
  let theme = "dark";
  for (const z of zones) {
    const r = z.getBoundingClientRect();
    if (r.top <= 36 && r.bottom > 36) { theme = z.dataset.nav; break; }
  }
  nav.classList.toggle("blur", window.scrollY > 10);
  nav.classList.toggle("on-light", theme === "light");
  nav.classList.toggle("menu-open", drawer.classList.contains("open"));
}

burger.addEventListener("click", () => { drawer.classList.toggle("open"); updateNav(); });
drawer.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { drawer.classList.remove("open"); updateNav(); }));

/* ---------- появление блоков при прокрутке ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.2 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

/* ---------- сообщение «скоро» на кнопках магазинов ---------- */
const toast = document.getElementById("toast");
let timer;
document.querySelectorAll("[data-soon]").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  toast.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove("show"), 2200);
}));

document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- «Как пользоваться»: шаги листаются ТОЛЬКО кликом ---------- */
const tour = document.getElementById("how");
const copies = tour.querySelectorAll(".copy-item");
const bgs = tour.querySelectorAll(".big .bg");
const screens = tour.querySelectorAll(".ps");
const dots = tour.querySelectorAll("#tDots button");
const N = copies.length;
let cur = 0;

function setTour(i) {
  cur = (i + N) % N;                       // по кругу
  copies.forEach((c, k) => c.classList.toggle("on", k === cur));
  bgs.forEach((b, k) => b.classList.toggle("on", k === Math.min(cur, bgs.length - 1)));
  screens.forEach((s, k) => s.classList.toggle("on", k === Math.min(cur, screens.length - 1)));
  dots.forEach((d, k) => {
    d.classList.toggle("on", k === cur);
    d.classList.toggle("done", k < cur);
  });
}
document.getElementById("tPrev").addEventListener("click", () => setTour(cur - 1));
document.getElementById("tNext").addEventListener("click", () => setTour(cur + 1));
dots.forEach((d, k) => d.addEventListener("click", () => setTour(k)));
setTour(0);

/* ---------- фото: раскрытие рамки + параллакс (картинка едет медленнее страницы) ---------- */
const photo = document.getElementById("photoBlock");
const photoImg = document.getElementById("photoImg");

function onPhoto() {
  const r = photo.getBoundingClientRect();
  const vh = window.innerHeight;
  if (r.bottom < -200 || r.top > vh + 200) return;

  // раскрытие: 0 — фото в рамке, 1 — на всю ширину
  let p = clamp((vh - r.top) / (vh * 0.8), 0, 1);
  p = 1 - Math.pow(1 - p, 3);

  // параллакс: смещение картинки внутри рамки, не больше запаса по краям
  const maxShift = r.height * 0.25 - 2;
  const py = clamp((r.top + r.height / 2 - vh / 2) * -0.22, -maxShift, maxShift);

  photo.style.setProperty("--p", p.toFixed(3));
  photoImg.style.setProperty("--py", py.toFixed(1) + "px");
  photoImg.style.setProperty("--sc", (1 + 0.16 * (1 - p)).toFixed(3));
}

/* ---------- большой логотип лежит под страницей и открывается при прокрутке ---------- */
const page = document.getElementById("page");
const footB = document.getElementById("footB");
const giant = document.getElementById("giant");
const letters = [...giant.children];

function sizeFooter() {
  const fh = footB.offsetHeight;
  const tooTall = fh > window.innerHeight * 0.85;
  document.body.classList.toggle("no-curtain", tooTall);
  page.style.setProperty("--fh", tooTall ? "0px" : fh + "px");
}

function onGiant() {
  let p = 1;
  if (!document.body.classList.contains("no-curtain")) {
    const fh = footB.offsetHeight;
    const revealed = window.innerHeight - page.getBoundingClientRect().bottom;
    p = clamp(revealed / fh, 0, 1);
  }
  letters.forEach((el, i) => {
    const t = clamp(p * 1.5 - i * 0.07, 0, 1);
    const e = 1 - Math.pow(1 - t, 3);
    el.style.setProperty("--ty", ((1 - e) * 55).toFixed(1) + "%");
  });
}

/* ---------- общий обработчик прокрутки ---------- */
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { updateNav(); onPhoto(); onGiant(); ticking = false; });
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => { sizeFooter(); onScroll(); });
if ("ResizeObserver" in window) new ResizeObserver(() => { sizeFooter(); onScroll(); }).observe(footB);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sizeFooter(); onScroll(); });

sizeFooter();
updateNav();
onPhoto();
onGiant();