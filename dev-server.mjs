import http from 'node:http';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';

const PUERTO = Number(process.env.PORT || 4321);
const RUTAS = {
  '/api/publico': './api/publico.js',
  '/api/disponibilidad': './api/disponibilidad.js',
  '/api/cita': './api/cita.js',
  '/api/admin': './api/admin.js',
};
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let ruta = url.pathname;
  if (ruta === '/admin' || ruta === '/panel') ruta = '/admin.html';

  if (RUTAS[ruta]) {
    const partes = [];
    for await (const p of req) partes.push(p);
    const texto = Buffer.concat(partes).toString('utf8');
    req.query = Object.fromEntries(url.searchParams);
    if (texto) {
      req.body = JSON.parse(texto);
      // dejar el cuerpo legible también por stream no es necesario
    }
    const mod = await import(RUTAS[ruta] + '?t=' + Date.now());
    try {
      await mod.default(req, res);
    } catch (e) {
      console.error(e);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Error interno' }));
    }
    return;
  }

  if (ruta.startsWith('/img/')) {
    const archivo = '/tmp/unaspro-img/' + ruta.slice(5);
    try {
      const datos = await fs.readFile(archivo);
      res.setHeader('Content-Type', 'image/jpeg');
      res.end(datos);
    } catch { res.statusCode = 404; res.end('no'); }
    return;
  }

  if (ruta === '/') ruta = '/index.html';
  const archivo = path.join(process.cwd(), ruta);
  if (!archivo.startsWith(process.cwd())) { res.statusCode = 403; return res.end(); }
  try {
    const datos = await fs.readFile(archivo);
    res.setHeader('Content-Type', TIPOS[path.extname(archivo)] || 'application/octet-stream');
    res.end(datos);
  } catch {
    res.statusCode = 404;
    res.end('No encontrado');
  }
});
servidor.listen(PUERTO, () => console.log('http://localhost:' + PUERTO));
