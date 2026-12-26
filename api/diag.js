import { leerEstado } from './_lib.js';
const API = 'https://blob.vercel-storage.com';
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  const salida = { claveLen: (process.env.CLAVE_DATOS || '').length };
  try {
    const lista = await fetch(API + '?prefix=' + encodeURIComponent('datos/estado.bin') + '&limit=1', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
    const d = await lista.json();
    const b = (d.blobs || [])[0];
    salida.blobs = (d.blobs || []).map((x) => x.pathname + '|' + x.size + '|' + x.uploadedAt);
    if (b) {
      const r = await fetch(b.url + '?v=' + Date.now(), { cache: 'no-store' });
      const buf = Buffer.from(await r.arrayBuffer());
      salida.leidoLen = buf.length;
      salida.prefijo = buf.subarray(0, 4).toString('utf8');
    }
  } catch (e) { salida.errorLista = String(e.message); }
  try {
    const estado = await leerEstado();
    salida.salon = estado.settings.salon;
  } catch (e) { salida.errorLeer = String(e.message); }
  res.end(JSON.stringify(salida));
}
