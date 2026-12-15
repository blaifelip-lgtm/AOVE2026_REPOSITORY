const SUPPORTED_LANGS = ['ca', 'es', 'en', 'nl', 'ar'];
const DEFAULT_LANG = 'en';

// Detecta si estamos en la raíz o dentro de /pages/
function getBasePath() {
  return window.location.pathname.includes('/pages/') ? '..' : '.';
}

// Determina el idioma inicial: 1) selección manual guardada, 2) navegador, 3) inglés
function detectInitialLanguage() {
  const savedLang = localStorage.getItem('amylvia_lang');
  if (savedLang && SUPPORTED_LANGS.includes(savedLang)) {
    return savedLang;
  }

  const browserLangs = navigator.languages || [navigator.language || navigator.userLanguage || DEFAULT_LANG];
  for (const lang of browserLangs) {
    const shortCode = lang.toLowerCase().split('-')[0];
    if (SUPPORTED_LANGS.includes(shortCode)) {
      return shortCode;
    }
  }

  return DEFAULT_LANG;
}

// Aplica dirección RTL para árabe y LTR para el resto
function applyDocumentDirection(lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

// Resuelve un valor anidado de un objeto JSON usando una ruta como "home.motto"
function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : null), obj);
}

// Actualiza la imagen de la botella según el idioma
function updateBottleImage(lang, basePath) {
  const bottleImg = document.getElementById('bottle-image');
  if (!bottleImg) return;

  const baseSrc = `${basePath}/images/ampolla_collita_2026_${lang}`;
  // Prueba .png por defecto; si falla, intenta .jpg y luego .jpeg
  bottleImg.onerror = function () {
    if (this.src.endsWith('.png')) {
      this.src = `${baseSrc}.jpg`;
    } else if (this.src.endsWith('.jpg')) {
      this.src = `${baseSrc}.jpeg`;
    }
  };
  bottleImg.src = `${baseSrc}.png`;
}

// Carga el JSON del idioma y rellena todos los textos de la página
async function loadLanguage(lang) {
  const validLang = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
  const basePath = getBasePath();

  try {
    const response = await fetch(`${basePath}/data/${validLang}.json`);
    if (!response.ok) throw new Error(`No se pudo cargar ${validLang}.json`);
    const translations = await response.json();

    applyDocumentDirection(validLang);
    localStorage.setItem('amylvia_lang', validLang);

    // Sincronizar el desplegable si existe en la página
    const langSelect = document.getElementById('language-select');
    if (langSelect) {
      langSelect.value = validLang;
    }

    // Inyectar textos en todos los elementos con atributo data-i18n
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const text = getNestedValue(translations, key);
      if (text !== null) {
        el.textContent = text;
      }
    });

    // Actualizar atributos alt de accesibilidad si existen
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-alt');
      const altText = getNestedValue(translations, key);
      if (altText !== null) {
        el.alt = altText;
      }
    });

    // Actualizar título de la pestaña
    const pageKey = document.body.getAttribute('data-page');
    if (pageKey && translations.meta && translations.meta[pageKey]) {
      document.title = translations.meta[pageKey];
    }

    // Actualizar imagen de la botella en la hoja principal
    updateBottleImage(validLang, basePath);
  } catch (error) {
    console.error('Error cargando idioma:', error);
    if (validLang !== DEFAULT_LANG) {
      loadLanguage(DEFAULT_LANG);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const initialLang = detectInitialLanguage();
  loadLanguage(initialLang);

  const langSelect = document.getElementById('language-select');
  if (langSelect) {
    langSelect.addEventListener('change', (e) => {
      loadLanguage(e.target.value);
    });
  }
});
