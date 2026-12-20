// Profundidad ligada al scroll. Este script solo escribe variables CSS;
// cuánto se mueve cada capa se decide en styles.css.
//   --p  en [data-parallax]: 1 entrando por abajo, 0 centrado, -1 saliendo por arriba
//   --e  en [data-eclipse]:  0 al inicio de la sección, 1 al final
(() => {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const layers = [...document.querySelectorAll('[data-parallax]')];
  const eclipse = document.querySelector('[data-eclipse]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let queued = false;

  function update() {
    queued = false;
    const vh = window.innerHeight;
    header.classList.toggle('is-scrolled', window.scrollY > 40);
    if (reducedMotion.matches) return;

    // Primero todas las lecturas y después las escrituras, para no forzar reflows
    const rects = layers.map((el) => el.getBoundingClientRect());
    const eclipseRect = eclipse?.getBoundingClientRect();

    layers.forEach((el, i) => {
      const { top, height, bottom } = rects[i];
      if (bottom < -vh || top > vh * 2) return;
      const p = (top + height / 2 - vh / 2) / ((vh + height) / 2);
      el.style.setProperty('--p', clamp(p, -1, 1).toFixed(4));
    });

    if (eclipseRect) {
      const e = -eclipseRect.top / Math.max(1, eclipseRect.height - vh);
      eclipse.style.setProperty('--e', clamp(e, 0, 1).toFixed(4));
    }
  }

  function requestUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  function onMotionPreference() {
    layers.forEach((el) => el.style.removeProperty('--p'));
    eclipse?.style.removeProperty('--e');
    requestUpdate();
  }

  root.classList.add('has-parallax');
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  // El cambio de idioma altera la altura de los textos
  new ResizeObserver(requestUpdate).observe(document.body);
  reducedMotion.addEventListener('change', onMotionPreference);
  update();
})();
