// ============================================================
//  Frilbin FunPay: логика страницы
// ============================================================

// Ваш Telegram: используется во всех кнопках «Купить» и «Написать».
const TG_USER = "Frilbin";

// Ссылка на Telegram. Если передан text, сообщение покупателя
// подставится в чат сразу (например, название плагина).
const tgLink = (text) =>
  "https://t.me/" + TG_USER + (text ? "?text=" + encodeURIComponent(text) : "");

// ------------------------------------------------------------
//  Иконки (SVG)
// ------------------------------------------------------------
const ICONS = {
  stars: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  smm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
  tickets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>',
  dump: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
  points: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/></svg>',
  robux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7.2" y="7.2" width="9.6" height="9.6" rx="1.6" transform="rotate(14 12 12)"/></svg>',
  tg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'
};

const icon = (name) => ICONS[name] || ICONS.stars;

// ------------------------------------------------------------
//  Каталог
// ------------------------------------------------------------
const grid = document.getElementById("pluginGrid");

function cardHTML(p) {
  const badge = p.badge
    ? `<span class="card-badge ${p.badgeColor || ""}">${p.badge}</span>`
    : "";
  const tags = (p.tags || [])
    .map((t) => `<li>${t}</li>`)
    .join("");
  return `
    <article class="card" data-id="${p.id}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${p.name}, подробнее">
      <div class="card-top">
        <span class="card-icon">${icon(p.icon)}</span>
        ${badge}
      </div>
      <h3>${p.name}</h3>
      <p class="card-tagline">${p.tagline}</p>
      ${tags ? `<ul class="card-tags">${tags}</ul>` : ""}
      <div class="card-foot">
        <span class="price">${p.price} ₽</span>
        <span class="btn-soft">Подробнее</span>
      </div>
    </article>`;
}

grid.innerHTML = PLUGINS.map(cardHTML).join("");

// ------------------------------------------------------------
//  Модальное окно с описанием
// ------------------------------------------------------------
const backdrop   = document.getElementById("modalBackdrop");
const modalIcon  = document.getElementById("modalIcon");
const modalTitle = document.getElementById("modalTitle");
const modalTag   = document.getElementById("modalTagline");
const modalPrice = document.getElementById("modalPrice");
const descWrap   = document.getElementById("descWrap");
const descEl     = document.getElementById("modalDesc");
const descToggle = document.getElementById("descToggle");
const buyBtn     = document.getElementById("modalBuy");
const askBtn     = document.getElementById("modalAsk");
const closeBtn   = document.getElementById("modalClose");

let lastFocused = null;

// Текст описания -> HTML: абзацы разделяются пустой строкой,
// строки с "- " собираются в список (даже если перед ними
// идёт строка-заголовок вроде «Что умеет:»),
// строки с "## " становятся заголовками раздела.
function renderDescription(text, container) {
  container.innerHTML = "";
  for (const block of text.trim().split(/\n\s*\n/)) {
    const lines = block.split("\n").map((s) => s.trim()).filter(Boolean);
    let list = null;
    for (const line of lines) {
      if (line.startsWith("## ")) {
        list = null;
        const h = document.createElement("p");
        h.className = "desc-h";
        h.textContent = line.slice(3);
        container.appendChild(h);
      } else if (line.startsWith("- ")) {
        if (!list) {
          list = document.createElement("ul");
          container.appendChild(list);
        }
        const li = document.createElement("li");
        li.textContent = line.slice(2);
        list.appendChild(li);
      } else {
        list = null;
        const p = document.createElement("p");
        p.textContent = line;
        container.appendChild(p);
      }
    }
  }
}

// «Читать полностью»: показываем кнопку, только если текст
// реально не влезает в свёрнутый блок.
function initClamp() {
  descWrap.classList.add("clamped");
  descToggle.hidden = true;
  descToggle.textContent = "Читать полностью";
  descToggle.setAttribute("aria-expanded", "false");
  requestAnimationFrame(() => {
    const overflowing = descEl.scrollHeight - descEl.clientHeight > 4;
    if (!overflowing) descWrap.classList.remove("clamped");
    else descToggle.hidden = false;
  });
}

descToggle.addEventListener("click", () => {
  const collapsed = descWrap.classList.contains("clamped");
  descWrap.classList.toggle("clamped", !collapsed);
  descToggle.textContent = collapsed ? "Свернуть" : "Читать полностью";
  descToggle.setAttribute("aria-expanded", String(collapsed));
});

function openModal(plugin, triggerEl) {
  lastFocused = triggerEl || document.activeElement;

  modalIcon.innerHTML = icon(plugin.icon);
  modalTitle.textContent = plugin.name;
  modalTag.textContent = plugin.tagline;
  modalPrice.textContent = plugin.price + " ₽";
  renderDescription(plugin.description, descEl);

  buyBtn.textContent = `Купить за ${plugin.price} ₽`;
  buyBtn.href = tgLink(
    `Здравствуйте! Хочу купить плагин ${plugin.name} (${plugin.price} ₽).`
  );
  askBtn.href = tgLink(`Здравствуйте! Вопрос по плагину ${plugin.name}.`);

  initClamp();

  backdrop.hidden = false;
  requestAnimationFrame(() => backdrop.classList.add("show"));
  document.body.classList.add("no-scroll");
  closeBtn.focus();
}

function closeModal() {
  backdrop.classList.remove("show");
  document.body.classList.remove("no-scroll");
  setTimeout(() => { backdrop.hidden = true; }, 190);
  if (lastFocused && lastFocused.focus) lastFocused.focus();
}

grid.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const plugin = PLUGINS.find((p) => p.id === card.dataset.id);
  if (plugin) openModal(plugin, card);
});

grid.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest(".card");
  if (!card) return;
  e.preventDefault();
  const plugin = PLUGINS.find((p) => p.id === card.dataset.id);
  if (plugin) openModal(plugin, card);
});

closeBtn.addEventListener("click", closeModal);
backdrop.addEventListener("click", (e) => {
  if (e.target === backdrop) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !backdrop.hidden) closeModal();
});

// ------------------------------------------------------------
//  Переключение темы (по умолчанию светлая)
// ------------------------------------------------------------
const themeToggle = document.getElementById("themeToggle");
const THEME_KEY = "as-theme";

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  // В тёмной теме показываем «солнце»: намёк, что есть светлая.
  themeToggle.innerHTML = theme === "dark" ? ICONS.sun : ICONS.moon;
  themeToggle.title = theme === "dark"
    ? "Включить светлую тему"
    : "Включить тёмную тему";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему"
  );
}

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  applyTheme(next);
});

applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
