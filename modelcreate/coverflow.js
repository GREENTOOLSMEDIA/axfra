
// AJUSTES DE TIEMPO (milisegundos)
const AMBIENT_TRANSITION_MS = 1000;
const SLIDE_INTERVAL_MS = 8000;

document.documentElement.style.setProperty(
  "--ambient-transition",
  `${AMBIENT_TRANSITION_MS}ms`
);

const $ = id => document.getElementById(id);
const initial = window.AXFRA_GALLERY.map(x => x.src);
const imageAlt = Object.fromEntries(
  window.AXFRA_GALLERY.map(x => [x.src, x.alt])
);

let images = [...initial],
    index = 0,
    timer = null,
    cards = [],
    wheelAt = 0,
    startX = 0;

const stage = $('stage');

// AXFRA ADAPTIVE AMBIENT SYSTEM
const ambient = document.getElementById('ambient');
const colorCache = new Map();

let ambientURL = '';
let ambientToken = 0;

function dominantColor(img) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 40;

    const ctx = c.getContext('2d', {
      willReadFrequently: true
    });

    ctx.drawImage(img, 0, 0, 40, 40);

    const data = ctx.getImageData(0, 0, 40, 40).data;
    const bins = new Map();

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i],
            g = data[i + 1],
            b = data[i + 2],
            mx = Math.max(r, g, b),
            mn = Math.min(r, g, b);

      if (data[i + 3] < 128 || mx < 25) continue;

      const sat = mx ? (mx - mn) / mx : 0;
      const weight = (.4 + sat * 1.6) *
        (mx > 240 && sat < .12 ? .35 : 1);

      const key = [r >> 5, g >> 5, b >> 5].join(',');
      let v = bins.get(key) || [0, 0, 0, 0];

      v[0] += weight;
      v[1] += r * weight;
      v[2] += g * weight;
      v[3] += b * weight;

      bins.set(key, v);
    }

    const best = [...bins.values()]
      .sort((a, b) => b[0] - a[0])[0];

    if (!best) return [36, 42, 46];

    return best.slice(1).map(
      v => Math.round(v / best[0])
    );

  } catch (e) {
    return null;
  }
}

function palette(rgb) {
  const tint = (factor, floor) =>
    rgb.map(v =>
      Math.min(255, Math.round(v * factor + floor))
    ).join(',');

  return `radial-gradient(
    ellipse at 50% 48%,
    rgb(${tint(.48, 12)}) 0%,
    rgb(${tint(.32, 8)}) 48%,
    rgb(${tint(.17, 6)}) 100%
  )`;
}

function showAmbient(url, pic) {

  if (url === ambientURL) return;

  ambientURL = url;
  const token = ++ambientToken;

  const apply = () => {

    if (token !== ambientToken || !pic.naturalWidth)
      return;

    let rgb = colorCache.get(url);

    if (rgb === undefined) {
      rgb = dominantColor(pic);
      colorCache.set(url, rgb);
    }

    const layer = document.createElement('div');
    layer.className = 'ambient-layer';

    if (rgb) {
      layer.style.background = palette(rgb);
    } else {
      const im = document.createElement('img');
      im.className = 'ambient-image';
      im.alt = '';
      im.src = url;
      layer.append(im);
    }

    ambient.append(layer);

    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        layer.classList.add('visible')
      )
    );

    setTimeout(() => {
      if (layer.isConnected) {
        while (
          ambient.firstElementChild &&
          ambient.firstElementChild !== layer
        ) {
          ambient.firstElementChild.remove();
        }
      }
    }, AMBIENT_TRANSITION_MS + 150);
  };

  if (pic.complete && pic.naturalWidth) {
    apply();
  } else {
    pic.addEventListener('load', apply, { once: true });
  }
}

// COVER FLOW 3D

function mod(n, m) {
  return (n % m + m) % m;
}

function message(t) {
  $('notice').textContent = t;
}

function layout() {

  const n = images.length;
  if (!n) return;

  const w = parseFloat(
    getComputedStyle(cards[0]).width
  );

  const step = Math.min(w * .37, innerWidth * .10);

  cards.forEach((el, i) => {

    let d = mod(
      i - index + Math.floor(n / 2), n
    ) - Math.floor(n / 2);

    let a = Math.abs(d);
    let s = Math.sign(d);

    let x = s * (
      w * .77 + Math.max(0, a - 1) * step
    );

    if (!a) x = 0;

    el.style.transform = `
      translate(-50%, -50%)
      translateX(${x}px)
      translateZ(${-a * 48}px)
      rotateY(${-s * (a ? 37 : 0)}deg)
      scale(${a ? Math.max(.70, 1 - a * .045) : 1})
    `;

    el.style.zIndex = 100 - a;
    el.style.opacity = a > 5 ? 0 : 1 - a * .075;
    el.style.pointerEvents = a > 5 ? 'none' : 'auto';
    el.style.filter = `brightness(${1 - a * .085})`;

    el.classList.toggle('active', !a);
    el.tabIndex = a ? -1 : 0;

    if (a <= 5 && !el.dataset.loaded) {
      el.style.visibility = '';
      el.dataset.loaded = '1';
    }

  });

  // Solicitar primero la imagen central y sus vecinas.
  for (let distance = 0; distance <= Math.min(5, Math.floor(n / 2)); distance++) {
    const positions = distance === 0 ? [index] : [mod(index + distance, n), mod(index - distance, n)];
    for (const i of new Set(positions)) {
      const el = cards[i];
      const pic = el.querySelector('.picture');
      const ref = el.querySelector('.reflection');
      if (pic.hasAttribute('src')) continue;
      pic.fetchPriority = distance === 0 ? 'high' : distance === 1 ? 'auto' : 'low';
      pic.src = images[i];
      ref.fetchPriority = 'low';
      ref.src = images[i];
    }
  }

  showAmbient(
    images[index],
    cards[index].querySelector('.picture')
  );
}

function build() {

  ambientURL = "";
  stage.replaceChildren();

  cards = images.map((url, i) => {

    let el = document.createElement('button');
    el.className = 'card';

    el.setAttribute(
      'aria-label',
      imageAlt[url] || 'Identidad visual AXFRA'
    );

    let pic = document.createElement('img');

    pic.className = 'picture';
    pic.alt = imageAlt[url] || 'Identidad visual AXFRA';
    pic.draggable = false;

    pic.onerror = () => {
      el.style.visibility = 'hidden';

      if (index === i) {
        message('Imagen no disponible. Avanza a la siguiente.');
      }
    };

    let ref = document.createElement('img');

    ref.className = 'reflection';
    ref.alt = '';
    ref.setAttribute('aria-hidden', 'true');
    ref.draggable = false;

    el.append(pic, ref);

    el.onclick = () => {
      if (index !== i) {
        index = i;
        layout();
      }
    };

    stage.append(el);

    return el;
  });

  layout();
}

// NAVEGACIÓN AUTOMÁTICA

function move(d) {
  if (!images.length) return;
  index = mod(index + d, images.length);
  message('');
  layout();
}

function toggleAuto() {
  if (images.length < 2) return;

  if (timer) {
    clearInterval(timer);
    timer = null;
  } else {
    timer = setInterval(
      () => move(1),
      SLIDE_INTERVAL_MS
    );
  }

  $('auto').textContent = timer ? 'Ⅱ' : '▶';
  $('auto').classList.toggle('on', !!timer);

  $('auto').setAttribute(
    'aria-label',
    timer ? 'Pausar carrusel' : 'Reproducir carrusel'
  );

  $('auto').title = timer
    ? 'Pausar carrusel'
    : 'Reproducir carrusel';
}

$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('auto').onclick = toggleAuto;

window.addEventListener('resize', layout);

stage.addEventListener('wheel', e => {

  if (
    Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
    !e.shiftKey &&
    !document.fullscreenElement
  ) return;

  e.preventDefault();

  if (Date.now() - wheelAt > 280) {

    wheelAt = Date.now();

    move(Math.sign(
      Math.abs(e.deltaX) > Math.abs(e.deltaY)
        ? e.deltaX
        : e.deltaY
    ));
  }

}, { passive: false });

stage.addEventListener('pointerdown', e => {
  startX = e.clientX;
});

stage.addEventListener('pointerup', e => {
  if (Math.abs(e.clientX - startX) > 60) {
    move(e.clientX < startX ? 1 : -1);
  }
});

document.addEventListener('keydown', e => {

  if (document.querySelector('dialog[open]')) return;

  if (
    !document.fullscreenElement &&
    document.getElementById('experience')
      .getBoundingClientRect().bottom < innerHeight * .5
  ) return;

  if (
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) ||
    (e.target.tagName === 'BUTTON' && e.key === ' ')
  ) return;

  if (e.key === 'ArrowLeft') move(-1);
  if (e.key === 'ArrowRight') move(1);

  if (e.key === ' ') {
    e.preventDefault();
    toggleAuto();
  }
});

// INICIALIZACIÓN: render inmediato, sin esperar todas las fotografías.
function initialize() {
  images = [...initial];
  if (!images.length) {
    message('Galería pendiente de imágenes.');
    return;
  }
  index = 0;
  build();

  const first = cards[0].querySelector('.picture');
  const start = () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && images.length > 1 && !timer) {
      toggleAuto();
    }
  };
  if (first.complete) start();
  else {
    first.addEventListener('load', start, { once: true });
    first.addEventListener('error', start, { once: true });
  }
}
initialize();
