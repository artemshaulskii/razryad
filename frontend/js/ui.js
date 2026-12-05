/**
 * Модуль пользовательского интерфейса (DOM):
 * - наполняет разделы данными из каталога
 * - синхронизирует неоновую тему CSS с активным вкусом
 * - управляет конфигуратором коробки и отправкой заказа в FastAPI
 */

import { submitOrder } from './config.js';

const STAR_SVG =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5L12.6 6.8L18.5 7.6L14.2 11.7L15.2 17.5L10 14.8L4.8 17.5L5.8 11.7L1.5 7.6L7.4 6.8L10 1.5Z" fill="currentColor"/></svg>';

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyFlavorTheme(flavor) {
  if (!flavor) return;
  const root = document.documentElement.style;
  root.setProperty('--accent', flavor.neon);
  root.setProperty('--accent-secondary', flavor.secondary);
  root.setProperty('--accent-glow', hexToRgba(flavor.neon, 0.26));
  root.setProperty('--border-accent', hexToRgba(flavor.neon, 0.45));

  const hud = document.getElementById('hudFlavorCode');
  if (hud) {
    hud.textContent = `${flavor.code} // ${flavor.stamp}`;
  }
}

function formatRub(amount) {
  return `${amount.toLocaleString('ru-RU')} ₽`;
}

export function initUI(catalog, callbacks = {}) {
  const { brand, flavors, reviews, boxes, free_shipping_from: freeFrom, shipping_cost: shipCost } = catalog;
  const { onFlavorSelect, onFlavorScrollJump, onOrderCelebrate } = callbacks;

  // 1. Бренд, девиз и история
  document.getElementById('navBrandName').textContent = brand.name;
  document.getElementById('heroBrandTitle').textContent = brand.name;
  document.getElementById('heroMotto').textContent = `— ${brand.motto}`;
  document.getElementById('heroLead').textContent = brand.hero_lead;
  document.querySelector('#heroKicker span:last-child').textContent = brand.hero_kicker;

  document.getElementById('storyEyebrow').textContent = brand.story.eyebrow;
  document.getElementById('storyHeadline').textContent = brand.story.headline;
  document.getElementById('storyMottoText').textContent = `— «${brand.motto}»`;

  document.getElementById('storyParagraphs').innerHTML = brand.story.paragraphs
    .map((p) => `<p>${p}</p>`)
    .join('');

  document.getElementById('storyMetrics').innerHTML = brand.story.metrics
    .map(
      (m) => `
      <div class="metric-box">
        <span class="metric-box__num">${m.value}</span>
        <span class="metric-box__unit">${m.unit}</span>
        <span class="metric-box__label">${m.label}</span>
      </div>`
    )
    .join('');

  // 2. Секция вкусов
  const tabsEl = document.getElementById('flavorTabs');
  const cardHost = document.getElementById('flavorCardHost');
  const counterEl = document.getElementById('flavorCounter');
  const giantIdxEl = document.getElementById('flavorGiantIndex');

  tabsEl.innerHTML = flavors
    .map(
      (f, idx) => `
      <button type="button" class="flavor-tab" role="tab" data-idx="${idx}" aria-selected="${idx === 0}">
        <span class="flavor-tab__idx">[${f.index_label}]</span>
        <span>${f.name}</span>
      </button>`
    )
    .join('');

  let currentShownFlavor = -1;

  function renderActiveFlavorPanel(index) {
    const clamped = Math.max(0, Math.min(flavors.length - 1, index));
    if (clamped === currentShownFlavor) return;
    currentShownFlavor = clamped;

    const f = flavors[clamped];
    const totalStr = String(flavors.length).padStart(2, '0');
    counterEl.textContent = `${f.index_label} / ${totalStr}`;
    giantIdxEl.textContent = f.index_label;

    tabsEl.querySelectorAll('.flavor-tab').forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === clamped));
    });

    cardHost.innerHTML = `
      <article class="flavor-panel zine-panel" data-flavor-id="${f.id}">
        <div class="flavor-panel__strip">
          <span class="flavor-panel__code">${f.code} // ${f.stamp}</span>
          <span class="flavor-panel__temp">T° +2...+5 °C</span>
        </div>
        <h3 class="flavor-panel__title">${f.name}</h3>
        <p class="flavor-panel__tagline">${f.tagline}</p>
        <p class="flavor-panel__desc">${f.description}</p>
        <ul class="flavor-notes">
          ${f.notes.map((note) => `<li>${note}</li>`).join('')}
        </ul>
        <div class="flavor-specs-bar">
          <span><strong>${f.kcal}</strong> ККАЛ</span>
          <span><strong>${f.caffeine_mg} МГ</strong> КОФЕИН</span>
          <span><strong>${f.co2_gl} Г/Л</strong> CO₂</span>
          <span><strong>${brand.volume_ml}</strong> МЛ</span>
        </div>
      </article>
    `;
  }

  renderActiveFlavorPanel(0);

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.flavor-tab');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    renderActiveFlavorPanel(idx);
    applyFlavorTheme(flavors[idx]);
    if (onFlavorSelect) onFlavorSelect(idx);
    if (onFlavorScrollJump) onFlavorScrollJump(idx);
  });

  // 3. Отзывы
  const reviewsEl = document.getElementById('reviewsList');
  reviewsEl.innerHTML = reviews
    .map(
      (r, idx) => `
      <article class="review-card zine-panel ${idx === 0 ? 'review-card--featured' : ''}">
        <div>
          <div class="review-card__top">
            <div class="stars-row" aria-label="Оценка ${r.rating} из 5">
              ${STAR_SVG.repeat(r.rating)}
            </div>
            <span class="review-card__flavor">[ ${r.flavor_name} ]</span>
          </div>
          <blockquote>«${r.quote}»</blockquote>
        </div>
        <div class="review-card__author">
          <strong>${r.author} // ${r.city}</strong>
          <span>${r.role}</span>
        </div>
      </article>`
    )
    .join('');

  // 4. Конфигуратор коробки и оформление заказа
  const state = {
    flavorChoice: flavors[0]?.id || 'mix',
    boxIndex: Math.min(1, boxes.length - 1),
    boxesCount: 1,
  };

  const buyFlavorEl = document.getElementById('buyFlavorSelector');
  const buyFlavorNoteEl = document.getElementById('buyFlavorNote');
  const buyBoxEl = document.getElementById('buyBoxSelector');

  const flavorChoices = [
    ...flavors.map((f, idx) => ({ id: f.id, name: f.name, color: f.neon, note: `${f.tagline} (${f.notes.join(', ')})`, idx })),
    {
      id: 'mix',
      name: 'Ассорти 4 вкуса',
      color: '#ffffff',
      note: 'Поровну каждого вкуса в одной коробке — лучший способ попробовать всю линейку.',
      idx: 0,
    },
  ];

  buyFlavorEl.innerHTML = flavorChoices
    .map(
      (choice) => `
      <button type="button" class="flavor-choice" role="radio" data-id="${choice.id}" data-idx="${choice.idx}" aria-checked="false">
        <span class="flavor-tab__dot" style="background:${choice.color}"></span>
        <span>${choice.name}</span>
      </button>`
    )
    .join('');

  buyBoxEl.innerHTML = boxes
    .map(
      (box, i) => `
      <button type="button" class="box-option" role="radio" data-box-idx="${i}" aria-checked="false">
        <div>
          <span class="box-option__title">
            <span>${box.title}</span>
            ${box.badge ? `<span class="box-option__badge">${box.badge}</span>` : ''}
          </span>
          <span class="box-option__sub">${box.subtitle}</span>
        </div>
        <div class="box-option__price">
          <strong>${formatRub(box.price)}</strong>
          ${box.old_price ? `<s>${formatRub(box.old_price)}</s>` : ''}
        </div>
      </button>`
    )
    .join('');

  function syncShopUI() {
    const activeChoice = flavorChoices.find((c) => c.id === state.flavorChoice) || flavorChoices[0];
    const activeBox = boxes[state.boxIndex] || boxes[0];

    buyFlavorEl.querySelectorAll('.flavor-choice').forEach((el) => {
      el.setAttribute('aria-checked', String(el.dataset.id === state.flavorChoice));
    });
    buyFlavorNoteEl.textContent = activeChoice.note;

    buyBoxEl.querySelectorAll('.box-option').forEach((el, idx) => {
      el.setAttribute('aria-checked', String(idx === state.boxIndex));
    });

    const subtotal = activeBox.price * state.boxesCount;
    const shipping = subtotal >= freeFrom ? 0 : shipCost;
    const total = subtotal + shipping;
    const totalCans = activeBox.cans * state.boxesCount;

    document.getElementById('qtyValue').textContent = String(state.boxesCount);
    document.getElementById('summaryBoxLabel').textContent = `${activeBox.title} × ${state.boxesCount}`;
    document.getElementById('summarySubtotal').textContent = formatRub(subtotal);
    document.getElementById('summaryShipping').textContent = shipping === 0 ? 'Бесплатно' : formatRub(shipping);
    document.getElementById('summaryTotal').textContent = formatRub(total);
    document.getElementById('pedestalCaption').textContent = `${totalCans} банок · ${activeChoice.name}`;
    document.getElementById('headerCartBadge').textContent = `${totalCans} шт`;
    document.getElementById('shippingHint').textContent =
      shipping === 0
        ? 'Бесплатная курьерская доставка активирована!'
        : `Бесплатная доставка от ${formatRub(freeFrom)}. Отгружаем за 24 часа.`;
  }

  buyFlavorEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.flavor-choice');
    if (!btn) return;
    state.flavorChoice = btn.dataset.id;
    const idx = Number(btn.dataset.idx);
    syncShopUI();
    applyFlavorTheme(flavors[idx]);
    if (onFlavorSelect) onFlavorSelect(idx, true);
  });

  buyBoxEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.box-option');
    if (!btn) return;
    state.boxIndex = Number(btn.dataset.boxIdx);
    syncShopUI();
  });

  document.getElementById('qtyMinus').addEventListener('click', () => {
    state.boxesCount = Math.max(1, state.boxesCount - 1);
    syncShopUI();
  });

  document.getElementById('qtyPlus').addEventListener('click', () => {
    state.boxesCount = Math.min(20, state.boxesCount + 1);
    syncShopUI();
  });

  const orderForm = document.getElementById('orderForm');
  const orderResult = document.getElementById('orderResult');
  const submitBtn = document.getElementById('submitOrderBtn');

  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const activeBox = boxes[state.boxIndex];
    submitBtn.disabled = true;
    submitBtn.querySelector('span').textContent = 'Отправляем...';

    try {
      const created = await submitOrder({
        box_id: activeBox.id,
        flavor_id: state.flavorChoice,
        boxes_count: state.boxesCount,
        customer_name: document.getElementById('orderName').value,
        customer_contact: document.getElementById('orderContact').value,
        delivery_city: document.getElementById('orderCity').value,
      });
      orderResult.hidden = false;
      orderResult.innerHTML = `
        <strong>${created.message}</strong><br/>
        Сумма к оплате при получении: <b>${formatRub(created.total)}</b>.
      `;
      if (onOrderCelebrate) onOrderCelebrate();
    } catch (err) {
      orderResult.hidden = false;
      orderResult.textContent = `Ошибка: ${err.message}`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.querySelector('span').textContent = 'Оформить коробку';
    }
  });

  syncShopUI();
  applyFlavorTheme(flavors[0]);

  return {
    setFlavorsSectionIndex(idx) {
      renderActiveFlavorPanel(idx);
    },
    getSelectedShopFlavorIndex() {
      const found = flavorChoices.find((c) => c.id === state.flavorChoice);
      return found ? found.idx : 0;
    },
  };
}
