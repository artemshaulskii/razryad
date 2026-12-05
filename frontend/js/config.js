/**
 * Единые клиентские настройки 3D-сцены и сетевой слой для работы с FastAPI.
 * Данные бренда/вкусов/коробок приходят из бэкенда (/api/catalog),
 * поэтому редактировать их достаточно только в app/catalog.py.
 */

export const SCENE_SETTINGS = {
  cameraFov: 36,
  cameraZ: 8.6,
  bloomStrength: 0.36,
  bloomRadius: 0.55,
  bloomThreshold: 0.72,
  dropletsHeroCount: 145,
  dropletsMicroCount: 620,
  slidingDropsCount: 6,
  sparksCount: 110,
  scrollSmoothing: 10.5,
  mouseTiltAmount: 0.16,
};

const FALLBACK_CATALOG = {
  brand: {
    name: 'РАЗРЯД',
    code: 'RAZRYAD',
    founded_year: 2024,
    city: 'Екатеринбург',
    motto: '330 мл чистого напряжения — включает с первого щелчка.',
    hero_kicker: 'Крафтовая сильногазированная сода · 0 г белого сахара',
    hero_lead:
      'Холодный алюминий в живых каплях росы, натуральные соки прямого отжима, экстракт зелёного кофе и экстремальная карбонизация 6,4 г/л.',
    volume_ml: 330,
    story: {
      eyebrow: '01 — История и характер',
      headline: 'Собрана в бывшей электролаборатории, чтобы будить без приторного сиропа',
      paragraphs: [
        '«РАЗРЯД» появился в 2024 году в кирпичном цеху старой испытательной подстанции в Екатеринбурге.',
        'Ледяной сатуратор при +2 °C удерживает 6,4 г/л CO₂ в сочетании с кислыми соками и зелёным кофе.',
      ],
      metrics: [
        { value: '6,4', unit: 'г/л CO₂', label: 'экстремальная карбонизация' },
        { value: '45', unit: 'мг', label: 'природного кофеина' },
        { value: '0', unit: 'г', label: 'белого сахара' },
        { value: '14', unit: '%', label: 'прямого сока и трав' },
      ],
    },
  },
  flavors: [
    {
      id: 'electro-lime',
      code: '220V-01',
      index_label: '01',
      name: 'Электролайм',
      stamp: 'ELECTRO · LIME',
      tagline: 'Ледяной цитрусовый импульс с перечной мятой',
      description: 'Хрустящий сок мексиканского лайма, тайский лемонграсс и холодный настой мяты.',
      notes: ['Сок лайма', 'Лемонграсс', 'Ледяная мята', 'Зелёный кофе'],
      kcal: 24,
      caffeine_mg: 45,
      co2_gl: 6.4,
      neon: '#b8ff2c',
      secondary: '#18e299',
      can_base: '#0b1510',
      bg_glow: '#153822',
    },
  ],
  reviews: [],
  boxes: [
    {
      id: 'box-12',
      cans: 12,
      title: 'Рабочий блок · 12 банок',
      subtitle: 'Оптимальный запас · по 121 ₽ за банку',
      price: 1450,
      old_price: 1580,
      badge: 'Хит продаж · −8%',
    },
  ],
  free_shipping_from: 2000,
  shipping_cost: 290,
};

export async function loadCatalog() {
  try {
    const res = await fetch('/api/catalog', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Не удалось загрузить /api/catalog, используется встроенный каталог:', err);
    return FALLBACK_CATALOG;
  }
}

export async function submitOrder(payload) {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Не удалось оформить заказ');
  }
  return data;
}
