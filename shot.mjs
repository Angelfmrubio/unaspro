import puppeteer from 'puppeteer-core';
const BASE = 'http://localhost:4321';
const salida = process.env.SALIDA || '/downloads';
const nav = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await nav.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function foto(nombre, opts = {}) {
  await esperar(600);
  if (opts.scroll !== undefined) {
    await page.evaluate((y) => window.scrollTo(0, y), opts.scroll);
    await esperar(400);
  }
  await page.screenshot({ path: salida + '/' + nombre + '.png' });
  console.log('foto', nombre);
}

await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
await foto('unaspro-cliente-inicio');

await page.goto(BASE + '/#/servicios', { waitUntil: 'networkidle0' });
await foto('unaspro-cliente-precios');

// flujo real de reserva
await page.goto(BASE + '/#/cita', { waitUntil: 'networkidle0' });
await esperar(500);
await page.evaluate(() => { document.querySelectorAll('[data-elegir]')[1].click(); });
await esperar(300);
await foto('unaspro-cliente-cita');
await page.evaluate(() => {
  const dias = Array.from(document.querySelectorAll('[data-dia]:not([disabled])'));
  dias[0].click();
});
await esperar(900);
const horas = await page.evaluate(() => Array.from(document.querySelectorAll('[data-hora]')).map((b) => b.dataset.hora));
console.log('horas libres:', horas.join(','));
await page.evaluate(() => { document.querySelector('[data-hora]').click(); });
await page.type('#f-nombre', 'Prueba Cliente');
await page.type('#f-tel', '04140001122');
await foto('unaspro-cliente-cita-abajo', { scroll: 1200 });
await page.click('#btn-confirmar');
await esperar(1500);
const confirmacion = await page.evaluate(() => document.body.innerText.slice(0, 400));
console.log('CONFIRMACION >>>', confirmacion.replace(/\n+/g, ' | ').slice(0, 300));
await foto('unaspro-cliente-listo');

// panel
await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.setItem('unaspro-clave', '1234'));
await page.goto(BASE + '/admin', { waitUntil: 'networkidle0' });
await esperar(900);
await foto('unaspro-panel-seguimiento');
await foto('unaspro-panel-seguimiento-2', { scroll: 700 });
await page.evaluate(() => { document.querySelector('[data-tab="agenda"]').click(); });
await esperar(700);
await foto('unaspro-panel-agenda');
await page.evaluate(() => { document.querySelector('[data-tab="clientas"]').click(); });
await esperar(600);
await foto('unaspro-panel-clientas');
await page.evaluate(() => { document.querySelector('[data-tab="ajustes"]').click(); });
await esperar(600);
await foto('unaspro-panel-ajustes');
await nav.close();
