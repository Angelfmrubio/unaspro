import { leerEstado } from './_lib.js';

export default async function handler(req, res) {
  let salon = 'Eli Nails Beauty';
  try {
    const e = await leerEstado();
    salon = e.settings.salon || salon;
  } catch {}
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.end(
    JSON.stringify({
      name: salon,
      short_name: salon.slice(0, 12),
      description: 'Citas, precios y trabajos',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#FBF7F5',
      theme_color: '#FBF7F5',
      icons: [
        { src: '/assets/icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/assets/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/assets/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    })
  );
}
