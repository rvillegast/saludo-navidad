import '@fontsource/berkshire-swash/latin-400.css';
import '@fontsource/figtree/latin-500.css';
import '@fontsource/figtree/latin-700.css';
import './estilo.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DESEOS, FIRMA } from './mensaje.js';
import { crearArbol, crearRegalo, crearReno, crearTrineo } from './modelos.js';
import { crearChispas, crearMundo, suelo } from './mundo.js';
import { punto, recorrido, T } from './vuelo.js';
import { crearMusica } from './musica.js';
import { contar } from './contador.js';

const $ = (s) => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z);
const { smoothstep, lerp, clamp } = THREE.MathUtils;

// ── Dedicatoria: ?para=Tía-Rosa&de=Los-Pérez (los guiones se muestran como espacios) ─────────────────
const q = new URLSearchParams(location.search), limpio = (n) => (q.get(n) ?? '').replace(/%(20)?|-/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const para = limpio('para'), de = limpio('de') || FIRMA;
if (para) { $('#para').textContent = `Para ${para}`; $('#nombre').textContent = `Para: ${para}`; }
if (de) $('#firma').textContent = `De: ${de}`;

const musica = crearMusica();
$('#sonido').onclick = () => { musica.iniciar(); const s = musica.alternar(); $('#sonido').setAttribute('aria-pressed', String(s)); $('#sonido').setAttribute('aria-label', s ? 'Silenciar música' : 'Activar música'); };

await Promise.race([document.fonts.load('100px "Berkshire Swash"', 'Éí'), new Promise((r) => setTimeout(r, 2500))]);

// ── Render ───────────────────────────────────────────────────
const lienzo = $('#lienzo');
let render;
try { render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); } catch {
  document.body.className = 'final sin3d'; // teléfono sin 3D: queda el saludo escrito
  $('#pista').textContent = DESEOS.map((d) => d.palabra).join(', ');
  throw new Error('Este navegador no tiene WebGL');
}
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.toneMapping = THREE.NeutralToneMapping;
render.toneMappingExposure = 1.02;
let nitidez = Math.min(devicePixelRatio, 2);

const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(35, 1, 0.3, 400);
const mundo = crearMundo(escena), chispas = crearChispas(escena, mundo.pix);
const arbol = crearArbol(); arbol.position.y = 1.15; escena.add(arbol);

// ── Trineo y renos ───────────────────────────────────────────
const ESC = 0.74, trineo = crearTrineo();
const tiro = [{ o: trineo, d: 0, l: 0 }];
for (let i = 0; i < 3; i++) for (const l of [-1, 1]) tiro.push({ o: crearReno(), d: 2.75 + i * 1.75, l: l * 0.47 });
tiro.push({ o: crearReno(true), d: 2.75 + 3 * 1.75, l: 0 });
for (const { o } of tiro) { o.scale.setScalar(ESC); o.rotation.order = 'YXZ'; escena.add(o); }
const RIENDAS = 2 * 4, gr = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(RIENDAS * 6), 3));
const riendas = new THREE.LineSegments(gr, new THREE.LineBasicMaterial({ color: '#7c1a2a' })); riendas.frustumCulled = false; escena.add(riendas);

const a = V(), b = V(), dir = V(), local = V();
function moverTrineo(t) {
  const s = recorrido(t);
  tiro.forEach(({ o, d, l }, i) => {
    punto(s + d * ESC, a); punto(s + d * ESC + 0.5, b); dir.subVectors(b, a).normalize();
    const giro = Math.atan2(dir.x, dir.z), curva = clamp((Math.atan2(...(({ x, z }) => [x, z])(punto(s + d * ESC + 1.5, local).sub(b))) - giro + 9.4248) % 6.2832 - 3.1416, -0.4, 0.4);
    const salto = i ? Math.sin(t * 9 - d * 1.1) * 0.07 : Math.sin(t * 2.3) * 0.05;
    o.position.set(a.x + Math.cos(giro) * l * ESC, a.y + salto, a.z - Math.sin(giro) * l * ESC);
    o.rotation.set(-Math.asin(dir.y) + (i ? Math.cos(t * 9 - d * 1.1) * 0.07 : 0), giro, -curva * 0.6);
    o.userData.galopar?.(t * 9 - d * 1.1);
    o.updateMatrixWorld();
  });
  // El Viejito saluda y mira a la cámara
  const { cabeza, brazo } = trineo.userData;
  trineo.worldToLocal(local.copy(camara.position));
  cabeza.rotation.y = clamp(Math.atan2(local.x, local.z), -1.15, 1.15) * 0.9;
  cabeza.rotation.z = Math.sin(t * 2.1) * 0.05;
  brazo.rotation.z = Math.sin(t * 6) * 0.28 - 0.05;
  // Riendas
  const p = gr.attributes.position; let n = 0;
  for (const l of [-1, 1]) {
    let previo = trineo.localToWorld(V(l * 0.42, 1.15, 0.6));
    for (let i = 0; i < 4; i++) {
      const o = i < 3 ? tiro[1 + i * 2 + (l > 0 ? 1 : 0)].o : tiro[7].o, fin = o.localToWorld(V(i < 3 ? 0 : l * 0.24, 1.15, 0.35));
      p.setXYZ(n++, previo.x, previo.y, previo.z); p.setXYZ(n++, fin.x, fin.y, fin.z); previo = fin;
    }
  }
  p.needsUpdate = true;
}

// ── Regalos ──────────────────────────────────────────────────
const LUGARES = [[-0.98, 3.05, 0.1], [0.98, 3.05, -0.08], [0, 4.3, 0.03], [-1.86, 4.05, 0.2], [1.86, 4.05, -0.2], [-0.95, 5.6, 0.1], [0.95, 5.6, -0.12]];
// Tranquilidad queda al centro
const regalos = DESEOS.map((deseo, i) => {
  const [x, z, giro] = LUGARES[i], o = crearRegalo(deseo), nace = T.primero + i * T.cada;
  o.position.set(0, -50, 0); escena.add(o);
  punto(recorrido(nace), a).add(V(0, 1.2, 0));
  const th0 = Math.atan2(a.x, a.z), th1 = Math.atan2(x, z);
  let dth = th1 - th0; dth -= Math.round(dth / 6.2832) * 6.2832;
  return { o, deseo, i, nace, cae: nace + T.caida, giro, th0, dth, r0: Math.hypot(a.x, a.z), y0: a.y, r1: Math.hypot(x, z), y1: suelo(x, z) - 0.02, listo: false };
});
function moverRegalos(t, dt) {
  for (const g of regalos) {
    const k = (t - g.nace) / T.caida, { o } = g;
    o.visible = k > 0;
    if (k <= 0) { g.listo = false; continue; }
    if (k < 1) { // baja rodeando el árbol, nunca lo atraviesa
      const e = k * k * (3 - 2 * k), th = g.th0 + g.dth * e, r = lerp(g.r0, g.r1, e) + Math.sin(Math.PI * e) * 0.7;
      o.position.set(Math.sin(th) * r, lerp(g.y0, g.y1, k ** 1.7) + Math.sin(Math.PI * k) * 0.9, Math.cos(th) * r);
      o.rotation.set(Math.sin(k * Math.PI) * 0.35, g.giro + (1 - e) * 5, 0); o.scale.setScalar(0.45 + 0.55 * e);
      if (dt) for (let j = 0; j < 2; j++) chispas.soltar(a.copy(o.position).add(V((Math.random() - 0.5) * 0.8, Math.random() * 0.6, 0)), g.deseo.cinta, 0.3, 1);
    } else {
      const c = t - g.cae, reb = Math.exp(-c * 5) * Math.sin(c * 16) * 0.2;
      o.position.set(Math.sin(g.th0 + g.dth) * g.r1, g.y1, Math.cos(g.th0 + g.dth) * g.r1);
      o.rotation.set(0, g.giro, 0); o.scale.set(1 + reb * 0.5, 1 - reb, 1 + reb * 0.5);
      if (!g.listo) {
        g.listo = true;
        if (dt) { musica.campana(g.i); for (let j = 0; j < 34; j++) chispas.soltar(a.copy(o.position).add(V((Math.random() - 0.5) * 1.5, 0.4, 0.4)), j % 2 ? '#ffd98a' : g.deseo.cinta, 1.5, 1.2); }
      }
    }
    const u = o.userData;
    u.abierto = lerp(u.abierto, u.meta, 1 - Math.exp(-dt * 7));
    u.tapa.position.y = u.h + u.abierto * 0.55; u.tapa.rotation.set(-u.abierto * 0.5, 0, u.abierto * 0.16); u.luz.material.opacity = u.abierto;
    if (u.abierto > 0.3 && dt && Math.random() < 0.35) chispas.soltar(a.copy(o.position).add(V((Math.random() - 0.5) * 1.2, 0.7, 0)), '#ffdf94', 0.7, 1.4);
  }
}

// ── Cámara ───────────────────────────────────────────────────
const control = new OrbitControls(camara, lienzo);
Object.assign(control, { enabled: false, enableDamping: true, enablePan: false, minAzimuthAngle: -0.7, maxAzimuthAngle: 0.7, minPolarAngle: 0.95, maxPolarAngle: 1.5, rotateSpeed: 0.6 });
const FOCO = V(0, 4.25, 0), casaCam = V(), ojo = V(), mira = V();
function ajustar() {
  const w = innerWidth, h = innerHeight;
  render.setPixelRatio(nitidez); render.setSize(w, h, false); mundo.pix.value = nitidez * Math.min(1.25, h / 800);
  camara.aspect = w / h; camara.updateProjectionMatrix();
  const tan = Math.tan(THREE.MathUtils.degToRad(17.5)), dist = Math.max(16.2 / 2 / tan, 7 / 2 / tan / camara.aspect);
  casaCam.set(0, 0.125, 1).normalize().multiplyScalar(dist).add(FOCO);
  control.minDistance = dist * 0.5; control.maxDistance = dist * 1.12;
  if (control.enabled) { camara.position.copy(casaCam); control.target.copy(FOCO); }
}
function moverCamara(t) {
  const k = smoothstep(t, T.acercar - 1.2, T.acercar + 3.2);
  // Toma de cerca: parte en Rodolfo y termina en el Viejito Pascuero
  const s = recorrido(t), av = lerp(5.6, 0.1, smoothstep(t, 0.6, 4.8)), angosto = clamp(1 / camara.aspect, 0.7, 2);
  punto(s + av, a); punto(s + av + 0.6, b); dir.subVectors(b, a).normalize();
  const lado = V(dir.z, 0, -dir.x), lejos = lerp(5.2, 4.6, smoothstep(t, 2, 5)) * (0.72 + angosto * 0.24);
  ojo.copy(a).addScaledVector(lado, lejos).addScaledVector(dir, lejos * 0.62).add(V(0, 0.35, 0));
  mira.copy(a).add(V(0, 1.25, 0));
  const rumbo = mira.clone().sub(ojo).normalize();
  if (k > 0) { // vuela hacia atrás por encima del árbol y lo descubre
    const e = k;
    ojo.lerp(casaCam, e); ojo.y += Math.sin(Math.PI * e) * 4.5;
    // Gira la mirada, no el punto que mira: así el árbol entra a cuadro sin apuntar al suelo
    dir.copy(rumbo).lerp(b.subVectors(FOCO, casaCam).normalize(), e).normalize(); mira.copy(ojo).addScaledVector(dir, casaCam.distanceTo(FOCO));
  }
  const m = smoothstep(t, 13, 16) * (1 - smoothstep(t, T.final, T.fin));
  ojo.x += Math.sin((t - 13) * 0.3) * 2.6 * m;
  camara.position.copy(ojo); camara.lookAt(mira);
}

// ── Historia ─────────────────────────────────────────────────
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let t = 0, corriendo = false, escenaTexto = '';
const texto = $('#texto');
function decir(clave, contenido, clase = '') {
  if (clave === escenaTexto) return;
  escenaTexto = clave;
  texto.className = ''; texto.textContent = contenido; void texto.offsetWidth; texto.className = `ver ${clase}`;
  if (!contenido) texto.className = '';
}
function narrar() {
  if (t >= T.fin - 1.5) return decir('fin', '');
  const g = regalos.findLast((r) => t >= r.cae - 0.15);
  if (g) return t < g.cae + 2.2 ? decir(g.deseo.palabra, g.deseo.palabra, 'palabra') : decir('nada', '');
  if (t > 9.6 && t < 13.4) return decir('trae', 'y te trae regalos muy especiales');
  if (t > 1 && t < 7) return decir('viene', 'El Viejito Pascuero viene en camino');
  decir('vacio', '');
}
function terminar() {
  document.body.className = 'final';
  control.target.copy(FOCO); camara.position.copy(casaCam); control.enabled = true; control.update();
}
function comenzar(desde = 0) {
  cerrar(); t = desde; corriendo = true; control.enabled = false;
  document.body.className = 'historia'; musica.poner('cascabel');
}
$('#abrir').onclick = () => { contar(limpio('de')); musica.iniciar(); comenzar(quieto ? T.fin : 0); };
$('#repetir').onclick = () => comenzar();
$('#saltar').onclick = () => { t = T.fin; };

// Tocar un regalo lo abre
const rayo = new THREE.Raycaster(), punt = new THREE.Vector2();
let toque = null, vistos = 0;
function cerrar() { for (const g of regalos) g.o.userData.meta = 0; $('#deseo').hidden = true; document.body.classList.remove('leyendo'); }
function abrir(g) {
  cerrar(); g.o.userData.meta = 1; musica.campana(g.i); vistos++;
  $('#deseo h2').textContent = g.deseo.palabra; $('#deseo p').textContent = g.deseo.frase; $('#deseo').hidden = false; document.body.classList.add('leyendo');
}
$('#cerrar').onclick = cerrar;
$('#otro').onclick = () => { const i = regalos.findIndex((g) => g.o.userData.meta); abrir(regalos[(i + 1) % regalos.length]); };
$('#pista').onclick = () => abrir(regalos[0]);
lienzo.addEventListener('pointerdown', (e) => { toque = [e.clientX, e.clientY]; });
lienzo.addEventListener('pointerup', (e) => {
  if (!control.enabled || !toque || Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) > 10) return;
  punt.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); rayo.setFromCamera(punt, camara);
  // Raycaster también toca los brillos: se descartan
  const hit = rayo.intersectObjects(regalos.map((r) => r.o), true).find((h) => h.object.isMesh);
  const g = hit && regalos.find((r) => { let o = hit.object; while (o && o !== r.o) o = o.parent; return o; });
  if (g) abrir(g); else cerrar();
});

// ── Bucle ────────────────────────────────────────────────────
let subir = 0;
let antes = performance.now(), lentos = 0, medidos = 0, reloj = 0;
function dibujar(dt) {
  reloj += dt;
  if (corriendo) t += dt;
  if (corriendo && t >= T.fin && !control.enabled) { terminar(); musica.poner('noche'); }
  if (control.enabled) control.update(); else moverCamara(corriendo ? t : 0);
  // Con un deseo abierto, la escena sube para que el panel no tape los regalos
  const meta = document.body.classList.contains('leyendo') && innerHeight > 520 ? 0.2 : 0;
  if (Math.abs(meta - subir) > 0.001) {
    subir = lerp(subir, meta, 1 - Math.exp(-dt * 6));
    camara.setViewOffset(innerWidth, innerHeight, 0, innerHeight * subir, innerWidth, innerHeight);
  }
  camara.updateMatrixWorld();
  const tv = corriendo ? t : 0;
  moverTrineo(corriendo ? tv : reloj * 0.0001);
  if (!corriendo) tiro.forEach(({ o, d }) => o.userData.galopar?.(reloj * 9 - d * 1.1));
  moverRegalos(tv, dt);
  if (dt) for (let j = 0; j < 2; j++) chispas.soltar(trineo.localToWorld(a.set((Math.random() - 0.5) * 1.1, 0.2 + Math.random() * 0.3, -1.4)), Math.random() < 0.6 ? '#ffd98a' : '#ffb3c8', 0.25, 1.5);
  chispas.actualizar(dt); arbol.userData.titilar(reloj); mundo.actualizar(reloj, camara);
  if (corriendo) narrar();
  render.render(escena, camara);
}
function cuadro(ahora) {
  const real = (ahora - antes) / 1000; antes = ahora;
  dibujar(clamp(real, 0, 0.1));
  // Si el teléfono no da abasto, baja la nitidez antes que la fluidez
  if (real < 0.25) { medidos++; if (real > 0.03) lentos++; }
  if (medidos >= 90) { if (lentos > 45 && nitidez > 1) { nitidez = Math.max(1, nitidez - 0.35); ajustar(); } medidos = lentos = 0; }
}
addEventListener('resize', ajustar);
ajustar(); dibujar(0);
document.body.className = 'portada';
render.setAnimationLoop(cuadro);
// Para scripts/captura.mjs: salta a un segundo de la historia
window.tarjeta = { ir(s) { render.setAnimationLoop(null); if (!corriendo) comenzar(); t = s - 1; for (let i = 0; i < 30; i++) dibujar(1 / 30); }, abrir: (i) => { abrir(regalos[i]); for (let k = 0; k < 40; k++) dibujar(1 / 30); }, info: () => render.info.render };
