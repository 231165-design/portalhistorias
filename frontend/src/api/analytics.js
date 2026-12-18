import api from './client.js';

export function trackPageView(ruta) {
  try {
    const params = new URLSearchParams(window.location.search);
    const dispositivo = /Mobi|Android/i.test(navigator.userAgent) ? 'movil' : 'escritorio';
    api
      .post('/publico/visitas', {
        ruta,
        referrer: document.referrer || null,
        utm_source: params.get('utm_source'),
        utm_medium: params.get('utm_medium'),
        utm_campaign: params.get('utm_campaign'),
        dispositivo,
      })
      .catch(() => {});
  } catch {
    /* silencioso */
  }
}