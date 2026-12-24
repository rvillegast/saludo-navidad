// Fotos de la tarjeta con Chrome. Uso: node scripts/captura.mjs <carpeta> <ancho> <alto> <segundos|portada|abrir> ...
// Sin argumentos genera public/saludo.jpg, la vista previa de WhatsApp.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [carpeta, ancho = 1200, alto = 630, ...tomas] = process.argv.slice(2), previa = !carpeta;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--allow-file-access-from-files', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'saludo-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const base = await new Promise((r) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/([^/]+)/); if (m) r(m[1]); }); });
const [pag] = (await (await fetch(`http://${base}/json`)).json()).filter((p) => p.type === 'page');
const ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const esp = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) esp.get(m.id)(m.result ?? m); else if (m.method === 'Runtime.exceptionThrown' || (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type))) console.log('CONSOLA', JSON.stringify(m.params).slice(0, 600)); };
const cdp = (method, params = {}) => new Promise((r) => { esp.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log(r.exceptionDetails.exception?.description); return r.result?.value; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: +ancho, height: +alto, deviceScaleFactor: previa ? 1 : 2, mobile: +ancho < 700 });
await cdp('Page.navigate', { url: pathToFileURL(resolve('docs/index.html')) + (previa ? '' : '?para=' + encodeURIComponent('Tía Rosa') + '&de=' + 'Familia%20Villegas%Llanco') });
for (let i = 0; i < 60 && !(await js('!!window.tarjeta')); i++) await espera(250);
await espera(1200);
const foto = async (archivo, op = { format: 'png' }) => writeFileSync(archivo, Buffer.from((await cdp('Page.captureScreenshot', op)).data, 'base64'));
if (previa) {
  await js("document.head.insertAdjacentHTML('beforeend','<style>button{visibility:hidden!important}</style>'); tarjeta.ir(38.6)");
  await espera(1500); await foto('public/saludo.jpg', { format: 'jpeg', quality: 84 });
} else {
  mkdirSync(carpeta, { recursive: true });
  for (const t of tomas) {
    if (t === 'abrir') { await js('tarjeta.ir(36)'); await js('tarjeta.abrir(2)'); } else if (t !== 'portada') await js(`tarjeta.ir(${t})`);
    await espera(1100); await foto(join(carpeta, `${ancho}-${t}.png`));
  }
  console.log(JSON.stringify(await js('tarjeta.info()')), 'desborde', await js('document.documentElement.scrollWidth - innerWidth'));
}
ws.close(); chrome.kill();
