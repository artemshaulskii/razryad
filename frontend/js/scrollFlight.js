/**
 * Траектория полёта 3D-банки по секциям лендинга (ключевые кадры + кубический сплайн Эрмита).
 * Чтобы поменять маршрут полёта банки, достаточно изменить массив FLIGHT_KEYFRAMES ниже.
 */

const TAU = Math.PI * 2;

const pose = (x, y, z, rx, ry, rz, scale = 1) => ({ x, y, z, rx, ry, rz, scale });

/**
 * Ключевые кадры привязаны к реальным DOM-секциям:
 * scrollY = top(section) + at * height(section) + vhOffset * innerHeight
 */
export const FLIGHT_KEYFRAMES = [
  // 1. HERO: банка справа от главного заголовка и девиза
  { section: '#hero', at: 0.0, vhOffset: 0.0, pose: pose(2.18, -0.06, 0.28, 0.14, -0.28, -0.13, 1.03) },
  // Перелёт с виражом через центр экрана на выходе из Hero
  { section: '#hero', at: 0.55, vhOffset: 0.0, pose: pose(0.15, 0.16, 0.92, 0.26, -Math.PI * 0.5, 0.22, 1.06) },

  // 2. ИСТОРИЯ БРЕНДА: к началу секции банка уже слева крупным планом
  { section: '#story', at: 0.0, vhOffset: 0.0, pose: pose(-2.24, -0.04, 0.52, 0.2, 0.32, 0.15, 1.07) },
  { section: '#story', at: 0.48, vhOffset: 0.0, pose: pose(-2.1, 0.06, 0.58, 0.14, 0.62, 0.09, 1.06) },

  // 3. ВКУСЫ (sticky-секция 360vh): банка справа совершает полный оборот на каждый из 4 вкусов
  { section: '#flavors', at: 0.0, vhOffset: 0.0, pose: pose(2.14, -0.06, 0.44, 0.12, TAU * 1.0, -0.1, 1.06) },
  { section: '#flavors', at: 0.24, vhOffset: 0.0, pose: pose(2.14, 0.05, 0.48, 0.16, TAU * 2.0, 0.1, 1.06) },
  { section: '#flavors', at: 0.48, vhOffset: 0.0, pose: pose(2.14, -0.06, 0.48, 0.14, TAU * 3.0, -0.1, 1.06) },
  { section: '#flavors', at: 0.72, vhOffset: 0.0, pose: pose(2.14, 0.04, 0.44, 0.15, TAU * 4.0, 0.08, 1.06) },

  // 4. ОТЗЫВЫ: к началу секции банка уже в левой нише строго под сводкой рейтинга
  { section: '#reviews', at: 0.0, vhOffset: 0.0, pose: pose(-2.32, -1.18, 0.14, 0.3, TAU * 4.42, 0.18, 0.76) },
  { section: '#reviews', at: 0.45, vhOffset: 0.0, pose: pose(-2.2, -1.1, 0.2, 0.25, TAU * 4.68, 0.12, 0.78) },

  // 5. ПОКУПКА КОРОБКИ: банка приземляется в центр, наклоняется крышкой к зрителю и открывается
  { section: '#buy', at: 0.0, vhOffset: 0.0, pose: pose(0.0, -0.34, 0.36, 0.34, TAU * 5.0, 0.0, 0.94) },
  { section: '#buy', at: 0.65, vhOffset: 0.0, pose: pose(0.0, -0.35, 0.38, 0.36, TAU * 5.0, 0.0, 0.95) },
];

const POSE_KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'scale'];

export function createScrollFlight(keyframes = FLIGHT_KEYFRAMES) {
  const frames = keyframes.map((kf) => ({ ...kf, scrollY: 0, tangents: {} }));
  let flavorsBounds = { start: 0, end: 1 };
  let buyStart = Infinity;

  function refresh() {
    const vh = window.innerHeight || 900;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    let prevY = -1;

    frames.forEach((frame) => {
      const el = document.querySelector(frame.section);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      let y = top + (frame.at || 0) * el.offsetHeight + (frame.vhOffset || 0) * vh;
      y = Math.max(0, Math.min(maxScroll, y));
      if (y <= prevY) y = prevY + 1;
      frame.scrollY = y;
      prevY = y;
    });

    // Наклоны касательных сплайна Эрмита для бесшовного пролёта без рывков
    frames.forEach((frame, idx) => {
      const prev = frames[idx - 1];
      const next = frames[idx + 1];
      frame.tangents = {};
      for (const k of POSE_KEYS) {
        if (!prev || !next) {
          frame.tangents[k] = 0;
        } else {
          frame.tangents[k] = (next.pose[k] - prev.pose[k]) / Math.max(1, next.scrollY - prev.scrollY);
        }
      }
    });

    const flavorsEl = document.querySelector('#flavors');
    if (flavorsEl) {
      const top = flavorsEl.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, flavorsEl.offsetHeight - vh);
      flavorsBounds = { start: top, end: top + scrollable };
    }

    const buyEl = document.querySelector('#buy');
    if (buyEl) {
      buyStart = buyEl.getBoundingClientRect().top + window.scrollY - vh * 0.45;
    }
  }

  function samplePose(scrollY, out = {}) {
    let i = 0;
    while (i < frames.length - 2 && scrollY >= frames[i + 1].scrollY) {
      i++;
    }
    const a = frames[i];
    const b = frames[i + 1] || a;

    if (a === b || b.scrollY <= a.scrollY) {
      for (const k of POSE_KEYS) out[k] = a.pose[k];
    } else {
      const span = b.scrollY - a.scrollY;
      const t = Math.max(0, Math.min(1, (scrollY - a.scrollY) / span));
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;

      for (const k of POSE_KEYS) {
        out[k] =
          h00 * a.pose[k] +
          h10 * span * a.tangents[k] +
          h01 * b.pose[k] +
          h11 * span * b.tangents[k];
      }
    }

    // Адаптация под узкие экраны и мобильные устройства
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect < 1.05) {
      out.x *= 0.08;
      out.y = out.y * 0.18 + 1.06;
      out.scale *= 0.54;
    } else if (aspect < 1.45) {
      const factor = aspect / 1.45;
      out.x *= factor;
      out.scale *= 0.92;
    }

    return out;
  }

  /**
   * Вычисляет индекс вкуса по прокрутке внутри секции #flavors (или null вне её).
   */
  function getScrollFlavorState(scrollY, flavorsCount) {
    if (scrollY >= buyStart) {
      return { zone: 'buy', index: null };
    }
    if (scrollY < flavorsBounds.start - 120) {
      return { zone: 'intro', index: 0 };
    }
    const span = Math.max(1, flavorsBounds.end - flavorsBounds.start);
    const progress = Math.max(0, Math.min(0.999, (scrollY - flavorsBounds.start) / span));
    const index = Math.min(flavorsCount - 1, Math.floor(progress * flavorsCount));
    return { zone: 'flavors', index, progress };
  }

  function getFlavorScrollTarget(index, flavorsCount) {
    const span = Math.max(1, flavorsBounds.end - flavorsBounds.start);
    const step = span / Math.max(1, flavorsCount);
    return flavorsBounds.start + step * index + step * 0.15;
  }

  return {
    refresh,
    samplePose,
    getScrollFlavorState,
    getFlavorScrollTarget,
  };
}
