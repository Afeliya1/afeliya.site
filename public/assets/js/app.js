/* ============================================================
   Afeliya — скрипт сайта. Vanilla JS, без зависимений и CDN.
   Избранное / сравнение / конструктор / форма (WhatsApp+mailto)
   / ассистент (локальная база знаний) / тема / анимации.
   ============================================================ */
'use strict';

/* ---------- Цены: единственный источник для конструктора,
   ассистента, избранного и сравнения ---------- */
const PRICING = {
  items: [
    { id: "vizitka", name: "Сайт-визитка", variant: "2–3 дня", price: 9900 },
    { id: "landing", name: "Лендинг", variant: "3–5 дней", price: 19900 },
    { id: "corporate", name: "Корпоративный сайт", variant: "5–7 дней", price: 29900 },
    { id: "catalog", name: "Каталог", variant: "7–10 дней", price: 34900 },
    { id: "shop", name: "Интернет-магазин", variant: "10–14 дней", price: 49900 },
    { id: "bot", name: "Telegram-бот для заявок", variant: "2–4 дня", price: 9900 },
    { id: "channel", name: "Оформление Telegram-канала", variant: "1–2 дня", price: 4900 },
    { id: "miniapp", name: "Telegram Mini App", variant: "7–12 дней", price: 29900 },
    { id: "pwa", name: "PWA-приложение", variant: "10–14 дней", price: 34900 },
    { id: "rustore", name: "Android в RuStore", variant: "14–21 день", price: 49900 }
  ],
  addons: [
    { id: "quiz", name: "Квиз или калькулятор", price: 4900 },
    { id: "logo", name: "Логотип", price: 4900 },
    { id: "texts", name: "Тексты, за страницу", price: 1500 },
    { id: "support", name: "Поддержка, месяц", price: 3900 },
    { id: "channel_mgmt", name: "Ведение канала, 4 поста", price: 4900, variant: "по подписке" },
    { id: "channel_mgmt_8", name: "Ведение канала, 8 постов", price: 7900, variant: "по подписке" }
  ],
  custom: null
};

/* ---------- Заглушка для внешнего LLM (на будущее).
   Сейчас ассистент работает только на локальной базе знаний
   из разделов «Проверенные факты» и PRICING. Ключи в фронтенд
   не помещаются: только на сервере. ---------- */
const AI_API_CONFIG = {
  enabled: false,
  endpoint: null,   // например "https://api.ваш-хостинг/v1/chat"
  apiKey: null,     // секрет живёт только на сервере
  model: null,
  systemPrompt: null
};

const CONTACTS = {
  phoneDisplay: "+7 992 012-11-19",
  phoneTel: "tel:+79920121119",
  wa: "https://wa.me/79920121119",
  tg: "https://t.me/by_Afeliya",
  email: "totallyspice22@gmail.com"
};

/* «/мес» у подписочных позиций */
const SUFFIX = { support: " /мес", channel_mgmt: " /мес", channel_mgmt_8: " /мес" };

/* Что входит и для чего (данные оферты, без выдумок) */
const COMPARE_META = {
  vizitka: { why: "Показать, что вы есть, и принять заявку", inc: "1 страница до 5 блоков, форма, адаптив, SEO-база" },
  landing: { why: "Продвигать одно предложение и собирать заявки", inc: "1 страница до 8 блоков, форма, анимации, SEO-база" },
  corporate: { why: "Системный сайт компании с разделами", inc: "До 5 страниц, WordPress, SSL, бэкапы, SEO" },
  catalog: { why: "Показать ассортимент и собрать заявки", inc: "До 30 позиций, фильтры, CMS, SEO" },
  shop: { why: "Продавать онлайн, заказы — в мессенджер", inc: "Каталог, корзина, оформление, SSL, бэкапы" },
  bot: { why: "Принимать заявки прямо в Telegram", inc: "Сценарий 3–5 шагов, уведомления, связь с сайтом" },
  channel: { why: "Аккуратный канал с понятной структурой", inc: "Аватар, обложка, описание, закреп, 3 шаблона" },
  channel_mgmt: { why: "Регулярное наполнение без вашего участия", inc: "8 постов/мес, оформление, ответы; 4 поста — от 4 900 ₽" },
  miniapp: { why: "Маленький сервис внутри Telegram", inc: "До 5 экранов, каталог/корзина/запись, без магазинов" },
  pwa: { why: "Сервис «как приложение» без магазинов", inc: "Установка на Android и компьютер, офлайн, без магазинов" },
  rustore: { why: "Android-приложение в RuStore", inc: "APK/AAB, публикация с вашей учётной записью" }
};

/* Алиасы для парсерa ассистента (чтобы «визитка» и «сайт-визитка» работали) */
const ALIAS = {
  "сайт-визитка": "vizitka", "визитка": "vizitka",
  "лендинг": "landing", "лендинга": "landing", "лендингов": "landing",
  "корпоративный сайт": "corporate", "корпоративный": "corporate", "корпоратив": "corporate",
  "каталог": "catalog", "каталога": "catalog",
  "интернет-магазин": "shop", "магазина": "shop", "магазин": "shop",
  "telegram-бот": "bot", "бота": "bot", "бот": "bot", "боты": "bot",
  "оформление telegram-канала": "channel", "канала": "channel", "канал": "channel",
  "мини-приложение": "miniapp", "mini app": "miniapp", "miniapp": "miniapp",
  "pwa": "pwa",
  "android в rustore": "rustore", "rustore": "rustore", "android": "rustore"
};
const ADDON_ALIAS = {
  quiz: ["квиз", "калькулятор"],
  logo: ["логотип"],
  texts: ["тексты", "текст"],
  support: ["поддержк"],
  channel_mgmt: ["ведение канала", "ведение"]
};

/* ---------- Утилиты ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CAN_HOVER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const fmt = (n) => n.toLocaleString("ru-RU");
const on = (el, ev, fn, opts) => { if (el) el.addEventListener(ev, fn, opts); };

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  },
  del(key) {
    try { localStorage.removeItem(key); } catch (e) { /* noop */ }
  }
};

const findItem = (id) =>
  PRICING.items.find((i) => i.id === id) || PRICING.addons.find((a) => a.id === id) || null;
const priceLabel = (id) => {
  const it = findItem(id);
  return it ? "от " + fmt(it.price) + " ₽" + (SUFFIX[id] || "") : "";
};
const waLink = (text) => CONTACTS.wa + "?text=" + encodeURIComponent(text);
function openWA(text) {
  // noopener в третьем аргументе возвращает null даже при успешном открытии,
  // поэтому открываем окно и сразу отвязываем его от текущей страницы.
  const w = window.open(waLink(text), "_blank");
  if (w) {
    try { w.opener = null; } catch (e) { /* cross-origin — уже безопасно */ }
  }
  return Boolean(w);
}
function mailtoLink(subject, body) {
  return "mailto:" + CONTACTS.email +
    "?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(body);
}

/* ---------- Тосты ---------- */
function toast(msg, ms = 5000) {
  const box = $("#toasts");
  if (!box) return;
  while (box.children.length > 2) box.firstElementChild.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  box.appendChild(t);
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("is-in")));
  setTimeout(() => {
    t.classList.remove("is-in");
    setTimeout(() => t.remove(), 450);
  }, ms);
}

/* ---------- Тема ---------- */
(function initTheme() {
  const root = document.documentElement;
  const btn = $("#themeToggle");
  const meta = $('meta[name="theme-color"]');
  const apply = (theme) => {
    root.setAttribute("data-theme", theme);
    store.set("afeliya_theme_v2", theme);
    if (meta) meta.setAttribute("content", theme === "dark" ? "#05070d" : "#f3f7fc");
  };
  const saved = store.get("afeliya_theme_v2", null);
  apply(saved === "light" ? "light" : "dark");
  on(btn, "click", () => {
    apply(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });
})();

/* ---------- Тень шапки при прокрутке ---------- */
(function initHeaderScroll() {
  const header = $(".site-header");
  if (!header) return;
  let tick = false;
  const run = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
    tick = false;
  };
  on(window, "scroll", () => {
    if (!tick) { tick = true; requestAnimationFrame(run); }
  }, { passive: true });
  run();
})();

/* ---------- Мобильное меню ---------- */
(function initMobileMenu() {
  const burger = $("#burger");
  const menu = $("#mobileMenu");
  const closeBtn = $("#mobileClose");
  if (!burger || !menu) return;
  let closeTimer = null;
  let openRaf = 0;

  const pageParts = [$("header"), $("main"), $("footer")].filter(Boolean);
  const setPageInert = (value) => {
    pageParts.forEach((el) => { el.inert = value; });
  };
  const focusables = () => $$("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])", menu)
    .filter((el) => el.offsetParent !== null);

  const open = () => {
    clearTimeout(closeTimer);
    menu.hidden = false;
    menu.inert = false;
    cancelAnimationFrame(openRaf);
    openRaf = requestAnimationFrame(() => {
      menu.classList.add("is-open");
      requestAnimationFrame(() => {
        const first = closeBtn || $(".mobile-nav a", menu);
        if (first) first.focus();
      });
    });
    document.body.classList.add("no-scroll");
    setPageInert(true);
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Закрыть меню");
  };
  const close = (focusBack = true) => {
    cancelAnimationFrame(openRaf);
    clearTimeout(closeTimer);
    menu.classList.remove("is-open");
    menu.inert = true;
    document.body.classList.remove("no-scroll");
    setPageInert(false);
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
    closeTimer = setTimeout(() => { menu.hidden = true; }, 300);
    if (focusBack) burger.focus();
  };

  on(burger, "click", () => {
    if (menu.hidden) open(); else close();
  });
  on(closeBtn, "click", () => close());
  $$(".mobile-nav a, .mobile-menu .btn", menu).forEach((a) =>
    on(a, "click", () => close(false))
  );
  on(window, "keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) close();
    if (e.key !== "Tab" || menu.hidden) return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
})();

/* ---------- Scroll-reveal с каскадом ---------- */
(function initReveal() {
  const els = $$(".reveal");
  if (!els.length) return;
  if (REDUCED || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  /* Каскад: задержка по порядку внутри группы data-stagger */
  const groups = $$("[data-stagger]").map((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.hasAttribute("data-stagger"));
    const i = sibs.indexOf(el);
    el.style.setProperty("--d", (i * 90) + "ms");
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  els.forEach((el) => io.observe(el));
})();

/* ---------- Счётчики в «Процессе» ---------- */
(function initCounters() {
  const nums = $$("[data-count]");
  if (!nums.length) return;
  const run = (el) => {
    const target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (REDUCED) { el.textContent = String(target); return; }
    const t0 = performance.now();
    const dur = 850;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!("IntersectionObserver" in window)) { nums.forEach(run); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
    });
  }, { threshold: 0.5 });
  nums.forEach((el) => io.observe(el));
})();

/* ---------- Параллакс блобов ---------- */
(function initBlobs() {
  const blobs = $(".bg-blobs");
  if (!blobs || REDUCED) return;
  let tick = false;
  on(window, "scroll", () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => {
      blobs.style.transform = "translate3d(0," + (window.scrollY * -0.035).toFixed(1) + "px,0)";
      tick = false;
    });
  }, { passive: true });
})();

/* ---------- 3D-tilt карточек (только устройства с hover) ---------- */
(function initTilt() {
  if (!CAN_HOVER || REDUCED) return;
  $$(".tilt").forEach((card) => {
    let raf = 0;
    on(card, "mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        card.style.transform =
          "perspective(900px) rotateX(" + (py * -5).toFixed(2) + "deg) rotateY(" + (px * 7).toFixed(2) + "deg) translateY(-4px)";
        raf = 0;
      });
    });
    on(card, "mouseleave", () => { card.style.transform = ""; });
  });
})();

/* ---------- Видео: грузим и играем только когда видно ---------- */
(function initMedia() {
  const videos = $$("video[data-autoplay]");
  if (!videos.length) return;
  const conn = navigator.connection || {};
  if (REDUCED || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")) return;

  const play = (v) => {
    if (!v.dataset.loaded) {
      v.preload = "auto";
      v.load();
      v.dataset.loaded = "1";
    }
    v.muted = true;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };

  if (!("IntersectionObserver" in window)) {
    videos.forEach(play);
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) play(entry.target);
      else entry.target.pause();
    });
  }, { threshold: 0.25 });
  videos.forEach((v) => io.observe(v));

  on(document, "visibilitychange", () => {
    if (document.hidden) videos.forEach((v) => v.pause());
  });
})();

/* ---------- Избранное ---------- */
(function initFavorites() {
  const favs = new Set(store.get("afeliya_favs", []));
  const pill = $("#favsPill");
  const panel = $("#favsPanel");
  const list = $("#favsList");
  const empty = $("#favsEmpty");
  const send = $("#favsSend");
  if (!pill || !panel) return;

  const save = () => store.set("afeliya_favs", Array.from(favs));

  const render = () => {
    $("#favsCount").textContent = String(favs.size);
    $$(".fav-btn").forEach((btn) => {
      const active = favs.has(btn.getAttribute("data-fav"));
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    list.innerHTML = ""; // nosec: очистка списка, данных нет
    favs.forEach((id) => {
      const it = findItem(id);
      if (!it) return;
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.className = "f-name";
      const strong = document.createElement("strong");
      strong.textContent = it.name;
      const small = document.createElement("small");
      small.textContent = "от " + fmt(it.price) + " ₽" + (SUFFIX[id] || "") + " · " + (it.variant || "по договору");
      name.appendChild(strong);
      name.appendChild(small);
      const del = document.createElement("button");
      del.className = "f-del";
      del.type = "button";
      del.setAttribute("aria-label", "Убрать " + it.name + " из избранного");
      del.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'; // nosec: статическая SVG-иконка
      on(del, "click", () => { favs.delete(id); save(); render(); });
      li.appendChild(name);
      li.appendChild(del);
      list.appendChild(li);
    });
    empty.hidden = favs.size > 0;
    send.disabled = favs.size === 0;
    pill.hidden = favs.size === 0;
  };

  $$(".fav-btn").forEach((btn) =>
    on(btn, "click", () => {
      const id = btn.getAttribute("data-fav");
      const it = findItem(id);
      if (!it) return;
      if (favs.has(id)) {
        favs.delete(id);
        toast(it.name + " — убрано из избранного");
      } else {
        favs.add(id);
        toast(it.name + " — в избранном");
      }
      save();
      render();
    })
  );

  const togglePanel = (open) => {
    const willOpen = open === undefined ? panel.hidden : open;
    panel.hidden = !willOpen;
    pill.setAttribute("aria-expanded", String(willOpen));
  };
  on(pill, "click", () => togglePanel());
  on($("#favsClose"), "click", () => togglePanel(false));
  on(window, "keydown", (e) => { if (e.key === "Escape" && !panel.hidden) togglePanel(false); });

  on(send, "click", () => {
    const lines = Array.from(favs).map((id) => {
      const it = findItem(id);
      return it ? "— " + it.name + " — от " + fmt(it.price) + " ₽" + (SUFFIX[id] || "") : "";
    }).filter(Boolean);
    if (!lines.length) return;
    const msg = "Здравствуйте! Смотрю на такой набор:\n" + lines.join("\n") + "\nПришлите, пожалуйста, точную смету.";
    if (openWA(msg)) toast("Заявка подготовлена — отправьте её в WhatsApp или почту");
    else { window.location.href = mailtoLink("Заявка с сайта Afeliya", msg); toast("WhatsApp не открылся — открылась почта"); }
  });

  render();
})();

/* ---------- Сравнение (до 3) + модалка ---------- */
(function initCompare() {
  const cmp = new Set(store.get("afeliya_compare", []));
  const boxes = $$("input[data-cmp]");
  const pill = $("#cmpPill");
  const modal = $("#cmpModal");
  const table = $("#cmpTable");
  const closeBtn = $("#cmpClose");
  if (!pill || !modal) return;
  let lastFocus = null;

  const save = () => store.set("afeliya_compare", Array.from(cmp));

  const render = () => {
    const count = $("#cmpCount");
    if (count) count.textContent = String(cmp.size);
    pill.hidden = cmp.size < 1;
  };

  boxes.forEach((box) => {
    const id = box.getAttribute("data-cmp");
    box.checked = cmp.has(id);
    on(box, "change", () => {
      if (box.checked) {
        if (cmp.size >= 3) {
          box.checked = false;
          toast("Сравнить можно до 3 позиций");
          return;
        }
        cmp.add(id);
      } else {
        cmp.delete(id);
      }
      save();
      render();
    });
  });

  const open = () => {
    if (cmp.size < 1) { toast("Отметьте «Сравнить» у карточек"); return; }
    lastFocus = document.activeElement;
    const items = Array.from(cmp).map(findItem).filter(Boolean);
    const head = '<tr><th scope="col">Критерий</th>' +
      items.map((it) => '<th scope="col">' + it.name + "</th>").join("") + "</tr>";
    const row = (label, fn) => "<tr><th scope=\"row\">" + label + "</th>" +
      items.map((it) => "<td>" + fn(it) + "</td>").join("") + "</tr>";
    table.innerHTML = // nosec: только статические PRICING/COMPARE_META, ввода пользователя нет
      head +
      row("Цена", (it) => "от " + fmt(it.price) + " ₽" + (SUFFIX[it.id] || "")) +
      row("Срок", (it) => it.variant) +
      row("Для чего", (it) => (COMPARE_META[it.id] || {}).why || "—") +
      row("Что входит", (it) => (COMPARE_META[it.id] || {}).inc || "—");
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    if (closeBtn) closeBtn.focus();
  };
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  };

  on(pill, "click", open);
  on(closeBtn, "click", close);
  on(modal, "click", (e) => { if (e.target === modal) close(); });
  on(window, "keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });
  render();
})();

/* ---------- Конструктор стоимости ---------- */
(function initWizard() {
  const root = $("#wizard");
  if (!root) return;

  const TYPE_ITEMS = {
    site: ["vizitka", "landing", "corporate", "catalog", "shop"],
    bot: ["bot"],
    channel: ["channel"],
    app: ["miniapp", "pwa", "rustore"]
  };
  const SITE_IDS = TYPE_ITEMS.site;

  const state = { step: 1, type: null, item: null, addons: new Set(), textsPages: 1, notes: "" };

  /* Восстановить черновик */
  const draft = store.get("afeliya_draft", null);
  if (draft) {
    if (draft.type && TYPE_ITEMS[draft.type]) state.type = draft.type;
    if (draft.item && findItem(draft.item) && state.type && TYPE_ITEMS[state.type].includes(draft.item)) state.item = draft.item;
    if (Array.isArray(draft.addons)) draft.addons.forEach((a) => { if (findItem(a)) state.addons.add(a); });
    if (state.addons.has("channel_mgmt") && state.addons.has("channel_mgmt_8")) state.addons.delete("channel_mgmt");
    if (Number.isFinite(draft.textsPages)) state.textsPages = Math.min(20, Math.max(1, draft.textsPages));
    if (typeof draft.notes === "string") state.notes = draft.notes.slice(0, 600);
    if (state.item) setTimeout(() => toast("Черновик конструктора восстановлен"), 800);
  }

  const progress = $("#wizProgress");
  const steps = $$(".wiz-step", root);
  const panels = $$(".wiz-panel", root);
  const backBtn = $("#wizBack");
  const nextBtn = $("#wizNext");
  const sendBtn = $("#wizSend");
  const totalEl = $("#wizTotal");
  const itemsBox = $("#wizItems");
  const notesEl = $("#wizNotes");
  const qtyRow = $("#wizTextsQty");
  const qtyOut = $("#wizTextsQtyOut");

  let saveTimer = 0;
  const saveDraft = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      store.set("afeliya_draft", {
        type: state.type,
        item: state.item,
        addons: Array.from(state.addons),
        textsPages: state.textsPages,
        notes: state.notes
      });
    }, 400);
  };

  const total = () => {
    if (!state.item) return null;
    let sum = findItem(state.item).price;
    let monthly = 0;
    state.addons.forEach((id) => {
      const a = PRICING.addons.find((x) => x.id === id);
      if (!a) return;
      if (id === "texts") sum += a.price * state.textsPages;
      else if (SUFFIX[id]) monthly += a.price;
      else sum += a.price;
    });
    return { sum, monthly };
  };

  const updateTotal = () => {
    const t = total();
    if (!t) {
      totalEl.textContent = "выберите позицию";
      sendBtn.disabled = true;
      return;
    }
    totalEl.textContent = "от " + fmt(t.sum) + " ₽" + (t.monthly ? " + " + fmt(t.monthly) + " ₽/мес" : "");
    sendBtn.disabled = false;
  };

  const updateNav = () => {
    backBtn.disabled = state.step === 1;
    nextBtn.textContent = state.step === 4 ? "Отправить заявку" : "Далее";
    if (state.step < 2) nextBtn.disabled = !state.type;
    else if (state.step === 2) nextBtn.disabled = !state.item;
    else nextBtn.disabled = false;
  };

  const goStep = (n) => {
    state.step = Math.min(4, Math.max(1, n));
    progress.style.width = (state.step / 4) * 100 + "%";
    steps.forEach((s) => {
      const i = parseInt(s.getAttribute("data-step"), 10);
      s.classList.toggle("is-active", i === state.step);
      s.classList.toggle("is-done", i < state.step);
    });
    panels.forEach((p) => {
      p.hidden = parseInt(p.getAttribute("data-panel"), 10) !== state.step;
    });
    updateNav();
    updateTotal();
  };

  const renderItems = () => {
    itemsBox.innerHTML = ""; // nosec: очистка списка, данных нет
    if (!state.type) return;
    TYPE_ITEMS[state.type].forEach((id) => {
      const it = findItem(id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "item-opt" + (state.item === id ? " is-selected" : "");
      btn.setAttribute("aria-pressed", String(state.item === id));
      const left = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = it.name;
      const small = document.createElement("small");
      small.textContent = it.variant;
      left.appendChild(strong);
      left.appendChild(small);
      const price = document.createElement("span");
      price.className = "item-price";
      price.textContent = "от " + fmt(it.price) + " ₽" + (SUFFIX[id] || "");
      btn.appendChild(left);
      btn.appendChild(price);
      on(btn, "click", () => {
        state.item = id;
        $$(".item-opt", itemsBox).forEach((b) => {
          const sel = b === btn;
          b.classList.toggle("is-selected", sel);
          b.setAttribute("aria-pressed", String(sel));
        });
        updateNav();
        updateTotal();
        saveDraft();
        goStep(3);
      });
      itemsBox.appendChild(btn);
    });
  };

  $$(".type-opt", root).forEach((btn) => {
    on(btn, "click", () => {
      const type = btn.getAttribute("data-type");
      state.type = type;
      if (state.item && !TYPE_ITEMS[type].includes(state.item)) state.item = null;
      $$(".type-opt", root).forEach((b) => {
        const sel = b === btn;
        b.classList.toggle("is-selected", sel);
        b.setAttribute("aria-pressed", String(sel));
      });
      renderItems();
      saveDraft();
      goStep(2);
    });
  });

  const MGMT_IDS = ["channel_mgmt", "channel_mgmt_8"];
  $$("input[data-addon]", root).forEach((box) => {
    const id = box.getAttribute("data-addon");
    box.checked = state.addons.has(id);
    if (id === "texts") {
      qtyRow.hidden = !box.checked;
      qtyOut.textContent = String(state.textsPages);
    }
    on(box, "change", () => {
      if (box.checked && MGMT_IDS.includes(id)) {
        MGMT_IDS.forEach((other) => {
          if (other === id) return;
          state.addons.delete(other);
          const otherBox = $('input[data-addon="' + other + '"]', root);
          if (otherBox) otherBox.checked = false;
        });
      }
      if (box.checked) state.addons.add(id); else state.addons.delete(id);
      if (id === "texts") qtyRow.hidden = !box.checked;
      saveDraft();
      updateTotal();
    });
  });

  $$(".qty-btn", root).forEach((btn) =>
    on(btn, "click", () => {
      state.textsPages = Math.min(20, Math.max(1, state.textsPages + parseInt(btn.getAttribute("data-qty"), 10)));
      qtyOut.textContent = String(state.textsPages);
      saveDraft();
      updateTotal();
    })
  );

  on(notesEl, "input", () => {
    state.notes = notesEl.value.slice(0, 600);
    saveDraft();
  });
  notesEl.value = state.notes;

  on(backBtn, "click", () => goStep(state.step - 1));
  on(nextBtn, "click", () => {
    if (state.step < 4) goStep(state.step + 1);
    else sendOrder();
  });

  const sendOrder = () => {
    if (!state.item) {
      toast("Сначала выберите позицию");
      goStep(2);
      return;
    }
    const t = total();
    const lines = ["— " + findItem(state.item).name + " — от " + fmt(findItem(state.item).price) + " ₽"];
    state.addons.forEach((id) => {
      const a = PRICING.addons.find((x) => x.id === id);
      if (!a) return;
      if (id === "texts") lines.push("— " + a.name + " × " + state.textsPages + " — от " + fmt(a.price * state.textsPages) + " ₽");
      else lines.push("— " + a.name + " — от " + fmt(a.price) + " ₽" + (SUFFIX[id] || ""));
    });
    let msg = "Здравствуйте! Собрал(а) заказ в конструкторе:\n" + lines.join("\n") +
      "\nИтого: от " + fmt(t.sum) + " ₽" + (t.monthly ? " + " + fmt(t.monthly) + " ₽/мес" : "") +
      "\nЭто ориентир — пришлите точную смету.";
    if (state.notes.trim()) msg += "\nПожелания: " + state.notes.trim();
    if (openWA(msg)) toast("Заявка подготовлена — отправьте её в WhatsApp или почту");
    else {
      window.location.href = mailtoLink("Заявка с сайта Afeliya", msg);
      toast("WhatsApp не открылся — открылась почта");
    }
    store.del("afeliya_draft");
  };
  on(sendBtn, "click", sendOrder);

  /* «Хочу такой же» из Работ */
  $$("[data-preselect]").forEach((btn) =>
    on(btn, "click", () => {
      const type = btn.getAttribute("data-preselect");
      if (!TYPE_ITEMS[type]) return;
      state.type = type;
      $$(".type-opt", root).forEach((b) => {
        const sel = b.getAttribute("data-type") === type;
        b.classList.toggle("is-selected", sel);
        b.setAttribute("aria-pressed", String(sel));
      });
      renderItems();
      saveDraft();
      goStep(state.item ? 3 : 2);
      root.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
    })
  );

  /* Стартовый рендер */
  if (state.type) {
    $$(".type-opt", root).forEach((b) => {
      const sel = b.getAttribute("data-type") === state.type;
      b.classList.toggle("is-selected", sel);
      b.setAttribute("aria-pressed", String(sel));
    });
    renderItems();
  }
  if (state.item) {
    const box = $('input[data-addon="texts"]', root);
    if (box) {
      box.checked = state.addons.has("texts");
      qtyRow.hidden = !box.checked;
      qtyOut.textContent = String(state.textsPages);
    }
    goStep(4); /* возвращаемся на последний осмысленный шаг */
  } else {
    goStep(state.type ? 2 : 1);
  }
  updateTotal();
})();

/* ---------- Форма заявки (без бэкенда: WhatsApp + mailto) ---------- */
(function initLeadForm() {
  const form = $("#leadForm");
  if (!form) return;
  const nameEl = $("#fName");
  const contactEl = $("#fContact");
  const serviceEl = $("#fService");
  const msgEl = $("#fMessage");
  const consentEl = $("#fConsent");
  const submitBtn = $("#leadSubmit");
  let sending = false;

  /* Маска телефона +7 (___) ___-__-__; если набирают email — маски не трогаем */
  on(contactEl, "input", () => {
    if (contactEl.value.includes("@")) return;
    let d = contactEl.value.replace(/\D/g, "");
    if (d.startsWith("8")) d = "7" + d.slice(1);
    if (d && !d.startsWith("7")) d = "7" + d;
    d = d.slice(0, 11);
    let out = "";
    if (d) {
      out = "+7";
      if (d.length > 1) out += " " + d.slice(1, 4);
      if (d.length > 4) out += " " + d.slice(4, 7);
      if (d.length > 7) out += "-" + d.slice(7, 9);
      if (d.length > 9) out += "-" + d.slice(9, 11);
    }
    contactEl.value = out;
  });

  const setErr = (input, errEl, msg) => {
    errEl.textContent = msg || "";
    if (msg) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  };
  on(nameEl, "input", () => setErr(nameEl, $("#errName"), ""));
  on(contactEl, "input", () => setErr(contactEl, $("#errContact"), ""));
  on(consentEl, "change", () => setErr(consentEl, $("#errConsent"), ""));

  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  on(form, "submit", (e) => {
    e.preventDefault();
    if (sending) return; /* анти-дубль */

    const name = nameEl.value.trim();
    const contact = contactEl.value.trim();
    const isPhone = !contact.includes("@");
    let ok = true;
    if (name.length < 2) { setErr(nameEl, $("#errName"), "Напишите, как к вам обращаться"); ok = false; }
    if (!contact) { setErr(contactEl, $("#errContact"), "Укажите телефон в формате +7 или email"); ok = false; }
    else if (isPhone && contact.replace(/\D/g, "").length !== 11) {
      setErr(contactEl, $("#errContact"), "Телефон должен быть в формате +7 900 000-00-00");
      ok = false;
    } else if (!isPhone && !validEmail(contact)) {
      setErr(contactEl, $("#errContact"), "Похоже, email с опечаткой — проверьте");
      ok = false;
    }
    if (!consentEl.checked) { setErr(consentEl, $("#errConsent"), "Нужно согласие на обработку данных"); ok = false; }
    if (!ok) {
      const firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      return;
    }

    sending = true;
    submitBtn.disabled = true;
    const original = submitBtn.textContent;
    submitBtn.textContent = "Готовлю сообщение…";

    const parts = [
      "Здравствуйте! Заявка с сайта Afeliya.",
      "Имя: " + name,
      "Контакт: " + contact
    ];
    if (serviceEl.value) parts.push("Что нужно: " + serviceEl.value);
    if (msgEl.value.trim()) parts.push("Пожелания: " + msgEl.value.trim());
    const msg = parts.join("\n");

    setTimeout(() => {
      let viaWa = false;
      try { viaWa = openWA(msg); } catch (err) { viaWa = false; }
      if (viaWa) {
        toast("Заявка подготовлена — отправьте её в WhatsApp или почту");
      } else {
        window.location.href = mailtoLink("Заявка с сайта Afeliya", msg);
        toast("WhatsApp не открылся — открылась почта");
      }
      /* Данные не сохраняем: сбрасываем форму */
      form.reset();
      [nameEl, contactEl, consentEl].forEach((el) => el.removeAttribute("aria-invalid"));
      ["#errName", "#errContact", "#errConsent"].forEach((s) => { $(s).textContent = ""; });
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = original;
        sending = false;
      }, 1500);
    }, 450);
  });
})();

/* ---------- Ассистент Afeliya (локальная база знаний, без API) ---------- */
(function initAssistant() {
  const fab = $("#aiFab");
  const chat = $("#aiChat");
  const log = $("#aiLog");
  const form = $("#aiForm");
  const input = $("#aiInput");
  if (!fab || !chat) return;

  const TG = '<a href="' + CONTACTS.tg + '" target="_blank" rel="noopener">Telegram</a>';
  const WA = '<a href="' + CONTACTS.wa + '" target="_blank" rel="noopener">WhatsApp</a>';

  const priceListAnswer = () =>
    "По ценам (стартовые, точная — в договоре):<p>" +
    "Сайты: визитка от 9 900 ₽ · лендинг от 19 900 ₽ · корпоративный от 29 900 ₽ · каталог от 34 900 ₽ · магазин от 49 900 ₽.<br>" +
    "Telegram: бот от 9 900 ₽ · оформление канала от 4 900 ₽ · ведение от 4 900 ₽/мес за 4 поста или от 7 900 ₽/мес за 8.<br>" +
    "Приложения: Mini App от 29 900 ₽ · PWA от 34 900 ₽ · Android в RuStore от 49 900 ₽.</p>" +
    "Посчитать свой набор можно в <a href=\"#constructor\">конструкторе</a>";

  const parseSet = (t) => {
    const names = [];
    let sum = 0;
    let hasSite = false;
    let hasBot = false;
    const wantsMgmt = /ведение/.test(t);
    const wantsDesign = /оформлен/.test(t);
    PRICING.items.forEach((it) => {
      if (it.id === "channel" && wantsMgmt && !wantsDesign) return;
      const nameLower = it.name.toLowerCase();
      const matched =
        t.includes(nameLower) ||
        Object.keys(ALIAS).some((alias) => ALIAS[alias] === it.id && t.includes(alias));
      if (matched) {
        sum += it.price;
        names.push(it.name + " от " + fmt(it.price) + " ₽");
        if (SITE_IDS.includes(it.id)) hasSite = true;
        if (it.id === "bot") hasBot = true;
      }
    });
    PRICING.addons.forEach((a) => {
      if (a.id === "channel_mgmt") {
        if (!wantsMgmt) return;
        const eight = /8\s*пост/.test(t);
        const price = eight ? 7900 : 4900;
        sum += price;
        names.push("Ведение канала, " + (eight ? "8" : "4") + " поста — от " + fmt(price) + " ₽/мес");
        return;
      }
      if ((ADDON_ALIAS[a.id] || []).some((w) => t.includes(w))) {
        sum += a.price;
        names.push(a.name + " от " + fmt(a.price) + " ₽");
      }
    });
    let disc = 0;
    if (hasSite && hasBot) {
      disc = Math.round(sum * 0.1);
      sum -= disc;
    }
    return { names, sum, disc, count: names.length, hasSite, hasBot };
  };
  const SITE_IDS = ["vizitka", "landing", "corporate", "catalog", "shop"];

  const KB = [
    { re: /^(привет|здравствуй|добрый|хай|салют)/i,
      a: () => "Привет! Я ассистент Afeliya — отвечаю по своим данным: услуги, цены, сроки, процесс. Спросите про цену, что выбрать, как заказать — или нажмите чип ниже." },
    { re: /(что (мне )?выбрать|какой (мне )?сайт|не знаю, что|помоги выбрать|выбор)/i,
      a: () => "Коротко по целям:<p>Просто «нужен нормальный сайт» — визитка, от 9 900 ₽.<br>" +
        "Сбор заявок, реклама, одна услуга — лендинг, от 19 900 ₽.<br>" +
        "Компания с разделами и своим контентом — корпоративный, от 29 900 ₽.<br>" +
        "Много услуг или товаров — каталог от 34 900 ₽, продажи онлайн — магазин от 49 900 ₽.</p>" +
        "Сомневаетесь — напишите, чем занимаетесь: подскажу. <a href=\"#constructor\">Конструктор</a> посчитает итог." },
    { re: /(свой вариант|своё|другое|не стандарт|индивидуальн|нестандарт)/i,
      a: () => "Да, свой вариант — можно. Пришлите, что за проект и что должен уметь: посчитаю отдельно, это один короткий бриф. Пожелания можно оставить и прямо в <a href=\"#constructor\">конструкторе</a> (шаг «Пожелания»)." },
    { re: /(как заказать|заказать|начать|оплат|платеж|предоплат)/i,
      a: () => "Порядок простой:<p>1. Пишете в мессенджер — отвечаю в течение дня.<br>" +
        "2. Короткий бриф: фиксируем объём, цену и срок.<br>" +
        "3. Договор и предоплата 50%.<br>" +
        "4. Работа с показом промежуточных результатов.<br>" +
        "5. Сдача, акт и ещё 50%. 30 дней гарантии после.</p>" +
        "Быстрее всего: " + TG + " или " + WA + "." },
    { re: /(сроки|сколько (времени|дней|дня)|долго|когда (будет|готово|запуск)|запуск)/i,
      a: () => "Сроки стартовые, от предоплаты: визитка 2–3 дня · лендинг 3–5 · корпоративный 5–7 · каталог 7–10 · магазин 10–14 дней. Бот 2–4 дня. Если согласования тянутся — срок сдвигается честно и заранее." },
    { re: /(гаранти|правки|возврат|деньги назад)/i,
      a: () => "Гарантии: точная цена и объём в договоре, 2 круга правок, 30 дней на ошибки — переделываю бесплатно. Если работа не начата — предоплата возвращается; после начала — по фактически выполненным этапам. Подробности — в <a href=\"offer.html\">оферте</a>." },
    { re: /(домен|хостинг)/i,
      a: () => "Домен и хостинг оформляем на вас — вы собственник, я настраиваю. SSL, бэкапы и защита форм — в каждой позиции. Стоимость — по чеку регистратора, без наценки." },
    { re: /(скидк|льгот|удешев|дешевле)/i,
      a: () => "Есть: при заказе сайта и Telegram-бота вместе — скидка 10%. Больше постоянных скидок нет: цены стартовые, без «старых цен» и наценок." },
    { re: /(app store|айтюнс|apple|айфон|ios)/i,
      a: () => "Нативное iOS-приложение (App Store) не делаю. Для iPhone — Telegram Mini App (от 29 900 ₽): работает внутри Telegram, устанавливать ничего не нужно." },
    { re: /(android|рустор|rustore|google play)/i,
      a: () => "Android — через RuStore: от 49 900 ₽, 14–21 день. Публикация с вашей учётной записью разработчика. Google Play не обещаем: это отдельный проект со своей сметой." },
    { re: /(бот|telegram|мессенджер)/i,
      a: () => "Telegram-бот для заявок — от 9 900 ₽, 2–4 дня: сценарий из 3–5 шагов, уведомления вам в личный Telegram, можно привязать форму сайта. Оформление канала — от 4 900 ₽. Ведение — от 4 900 ₽/мес за 4 поста или от 7 900 ₽/мес за 8, без накруток." },
    { re: /(контакт|написать|связат|телефон|почта|mail)/i,
      a: () => "Пишите: " + TG + " · " + WA + " · " +
        '<a href="mailto:' + CONTACTS.email + '">' + CONTACTS.email + "</a>. Отвечаю в течение дня." },
    { re: /(152|пдн|персональн|данные|cookie|cookie)/i,
      a: () => "С данными всё спокойно: форма без сервера — текст уйдёт только в моё сообщение. Политика, согласие и оферта — на отдельных страницах: <a href=\"privacy.html\">политика</a>, <a href=\"consent.html\">согласие</a>, <a href=\"offer.html\">оферта</a>." },
    { re: /(кто вы|кто ты|о вас|афелия|afeliya|студия)/i,
      a: () => "Afeliya — веб-разработчик и маркетолог. Делаю сайты, Telegram-боты и простые приложения под ключ: от структуры и текстов до запуска. Работаю онлайн, по договору; точная цена и срок фиксируются в договоре." },
    { re: /(wordpress|сам(а)? править|редактир|админка)/i,
      a: () => "Корпоративные сайты и каталоги делаю на WordPress — тексты, фото и цены меняете сами. Простую статику обновляю через поддержку, от 3 900 ₽/мес. К сдаче всегда идёт инструкция." },
    { re: /(top|топ|seo|поиск|выдач)/i,
      a: () => "Конкретные позиции в выдаче не гарантируются — они зависят от конкуренции и бюджета. Я делаю техническую базу: скорость, разметку, SEO-настройки, Метрику — чтобы продвижение вообще работало." }
  ];

  const answer = (text) => {
    const t = text.toLowerCase();
    /* «ценный» интент: только если речь о цене/расчёте, а не «сколько времени» */
    const priceIntent =
      /(цена|стоимост|прайс|тариф|смета|стоит|стоил|дорого|подорож)/.test(t) ||
      /сколько стоит/.test(t);
    if (priceIntent) {
      const parsed = parseSet(t);
      const wantsSite = /(сайт|сайты|сайтом|лендинг|визитк|каталог|магазин|корпоратив)/.test(t);
      if (parsed.count && !(wantsSite && !parsed.hasSite)) {
        const discLine = parsed.disc
          ? "<p>За связку «сайт + бот» −10%: " + fmt(parsed.disc) + " ₽. Стартовый ориентир: от " + fmt(parsed.sum) + " ₽.</p>"
          : "<p>Стартовый ориентир: от " + fmt(parsed.sum) + " ₽.</p>";
        return "Считаю по вашим данным: " + parsed.names.join(" + ") + discLine +
          "Точную смету пришлю после брифа. Посмотреть набор: <a href=\"#constructor\">конструктор</a>";
      }
      return priceListAnswer();
    }
    for (const entry of KB) {
      if (entry.re.test(t)) return entry.a();
    }
    return "Про эту тему у меня нет точных данных — не хочу выдумывать. Уточните напрямую: " +
      TG + " или " + WA + ". Отвечу в течение дня.";
  };

  const addMsg = (role, content, asHtml) => {
    const div = document.createElement("div");
    div.className = "msg msg-" + role;
    if (role === "user" || !asHtml) div.textContent = content;
    else div.innerHTML = content; /* nosec: только статические ответы KB/PRICING, вопрос пользователя идёт через textContent */
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  };

  let greeted = false;
  const greet = () => {
    if (greeted) return;
    greeted = true;
    addMsg("bot", "Привет! Я ассистент Afeliya. Спросите про цены, услуги или процесс — или начните с чипа ниже.");
  };

  const ask = (text) => {
    const q = text.trim();
    if (!q) return;
    addMsg("user", q);
    input.value = "";
    const reply = answer(q);
    if (REDUCED) { addMsg("bot", reply, true); return; }
    const typing = addMsg("bot", '<span class="msg-typing"><i></i><i></i><i></i></span>', true);
    setTimeout(() => {
      typing.remove();
      addMsg("bot", reply, true);
    }, 450);
  };

  let open = false;
  const setOpen = (v) => {
    open = v;
    chat.hidden = !v;
    fab.setAttribute("aria-expanded", String(v));
    fab.classList.toggle("is-open", v);
    if (v) { greet(); setTimeout(() => input.focus(), 60); }
  };

  on(fab, "click", () => setOpen(!open));
  on($("#aiClose"), "click", () => setOpen(false));
  on(window, "keydown", (e) => { if (e.key === "Escape" && open) setOpen(false); });
  on(form, "submit", (e) => {
    e.preventDefault();
    ask(input.value);
  });
  $$("#aiChips button").forEach((b) => on(b, "click", () => ask(b.getAttribute("data-q"))));
})();

/* ---------- Cookie-баннер (по умолчанию выключен: аналитики нет) ---------- */
(function initCookieBanner() {
  const banner = $("#cookieBanner");
  if (!banner || banner.getAttribute("data-enabled") !== "true") return;
  if (store.get("afeliya_cookie", null)) return;
  banner.hidden = false;
  const decide = (value) => {
    store.set("afeliya_cookie", value);
    banner.hidden = true;
    /* При переносе на домен здесь подключается js/analytics.js
       с {METRIKA_ID} — только при value === 'all'. См. README. */
  };
  on($("#cookieAccept"), "click", () => decide("all"));
  on($("#cookieDecline"), "click", () => decide("basic"));
})();

/* ---------- Блок отзывов: пустой список → честная плашка ---------- */
(function initReviews() {
  const list = $("#reviewsList");
  const empty = $("#reviewsEmpty");
  if (!list || !empty) return;
  const has = list.children.length > 0;
  list.hidden = !has;
  empty.hidden = has;
})();
