// Modelos hechos por código. Cada uno se funde en pocas mallas con color por vértice, para que ande fluido en teléfonos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MATE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
export const ORO = '#f6c453', BLANCO = '#fff8f0';

/** Pinta y ubica una geometría para poder fundirla con otras. */
function pieza(geo, color, pos = [0, 0, 0], esc = 1, rot = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const e = Array.isArray(esc) ? V(...esc) : V(esc, esc, esc);
  return g.applyMatrix4(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), e));
}
const fundir = (piezas) => {
  const m = new THREE.Mesh(mergeGeometries(piezas), MATE);
  m.castShadow = true;
  return m;
};
const ESFERA = new THREE.SphereGeometry(1, 14, 10);
const bola = (color, pos, r) => pieza(ESFERA, color, pos, r);
/** Miembro cónico con puntas redondas entre dos puntos. */
function miembro(color, a, b, ra, rb = ra) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(rb, ra, d.length(), 12, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  const m = A.add(B).multiplyScalar(0.5);
  return [pieza(g, color, m.toArray()), bola(color, a, ra), bola(color, b, rb)];
}
const tubo = (color, puntos, r, n = 24) =>
  pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => V(...p))), n, r, 8), color);

// ── Reno (mira hacia +z) ─────────────────────────────────────
export function crearReno(rodolfo = false) {
  const piel = '#a5683d', claro = '#e2bd92', osc = '#4a2c1c', asta = '#e9cfa3';
  const p = [
    bola(piel, [0, 0.98, 0], [0.29, 0.31, 0.56]), bola(piel, [0, 1.02, 0.34], [0.27, 0.32, 0.3]),
    bola(claro, [0, 0.86, 0.05], [0.23, 0.24, 0.46]), bola(claro, [0, 1.02, 0.5], [0.18, 0.24, 0.18]),
    ...miembro(piel, [0, 1.12, 0.46], [0, 1.58, 0.74], 0.2, 0.14),
    bola(piel, [0, 1.7, 0.84], [0.18, 0.18, 0.23]), bola(claro, [0, 1.63, 1.03], [0.125, 0.11, 0.15]),
    bola('#fffaf2', [0, 1.1, -0.57], [0.09, 0.13, 0.1]),
    pieza(new THREE.TorusGeometry(0.235, 0.05, 8, 24), '#d3263b', [0, 1.22, 0.53], 1, [-1.0, 0, 0]),
    pieza(new THREE.TorusGeometry(0.31, 0.035, 8, 28), '#d3263b', [0, 0.98, 0.04], 1),
    bola(ORO, [0, 1.05, 0.74], 0.07),
  ];
  for (const l of [-1, 1]) {
    p.push(
      bola('#1d1210', [l * 0.14, 1.75, 0.96], 0.036), bola('#ffffff', [l * 0.152, 1.765, 0.985], 0.012),
      bola(piel, [l * 0.23, 1.8, 0.74], [0.13, 0.05, 0.07]),
      tubo(asta, [[l * 0.08, 1.84, 0.76], [l * 0.2, 2.05, 0.62], [l * 0.36, 2.22, 0.58], [l * 0.36, 2.46, 0.68]], 0.03, 14),
      tubo(asta, [[l * 0.17, 2.0, 0.65], [l * 0.17, 2.14, 0.76], [l * 0.15, 2.26, 0.84]], 0.024, 8),
      tubo(asta, [[l * 0.34, 2.2, 0.58], [l * 0.45, 2.3, 0.5], [l * 0.5, 2.42, 0.48]], 0.022, 8),
    );
  }
  if (!rodolfo) p.push(bola('#2a1914', [0, 1.67, 1.17], 0.05));
  const g = new THREE.Group();
  g.add(fundir(p));
  if (rodolfo) {
    const n = new THREE.Mesh(ESFERA, new THREE.MeshBasicMaterial({ color: '#ff2b2b' }));
    n.position.set(0, 1.67, 1.19); n.scale.setScalar(0.085);
    g.add(n, brillo('#ff5040', 0.9, [0, 1.67, 1.24]));
  }
  const patas = [[0.15, 0.36], [-0.15, 0.36], [0.15, -0.36], [-0.15, -0.36]].map(([x, z]) => {
    const pata = fundir([
      ...miembro(piel, [0, 0, 0], [0, -0.36, z > 0 ? 0.03 : -0.08], 0.1, 0.06),
      ...miembro(piel, [0, -0.36, z > 0 ? 0.03 : -0.08], [0, -0.7, 0], 0.055, 0.045),
      ...miembro(osc, [0, -0.7, 0], [0, -0.78, 0.02], 0.055, 0.06),
    ]);
    pata.position.set(x, 0.86, z);
    g.add(pata);
    return pata;
  });
  g.userData.galopar = (f) => patas.forEach((q, i) => { q.rotation.x = Math.sin(f + (i > 1 ? 2.5 : 0) + (i % 2) * 0.45) * 0.75; });
  return g;
}

// ── Trineo con el Viejito Pascuero ───────────────────────────
const lateral = (k) => {
  const s = new THREE.Shape();
  s.moveTo(-1.0, 0.42);
  s.bezierCurveTo(-1.3, 0.62, -1.3, 1.0, -1.42, 1.36 * k);
  s.bezierCurveTo(-1.2, 1.5 * k, -0.95, 1.4 * k, -0.8, 1.16 * k);
  s.bezierCurveTo(-0.5, 0.82 * k, 0.4, 0.78 * k, 0.8, 0.98 * k);
  s.bezierCurveTo(1.05, 1.12 * k, 1.3, 1.2 * k, 1.36, 1.0 * k);
  s.bezierCurveTo(1.3, 0.62, 1.0, 0.42, 0.7, 0.4);
  s.closePath();
  return s;
};
const extruir = (forma, ancho, x, color) => {
  const g = new THREE.ExtrudeGeometry(forma, { depth: ancho, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 18 });
  return pieza(g, color, [x + ancho / 2, 0, 0], 1, [0, -Math.PI / 2, 0]);
};
export function crearTrineo() {
  const rojo = '#cf2036', piel = '#f6bf9c';
  const g = new THREE.Group();
  const p = [extruir(lateral(1), 0.08, 0.62, rojo), extruir(lateral(1), 0.08, -0.62, rojo), extruir(lateral(0.72), 1.2, 0, '#8d1226')];
  for (const l of [-1, 1]) {
    p.push(
      tubo(ORO, [[l * 0.63, 1.4, -1.42], [l * 0.63, 1.42, -1.12], [l * 0.63, 1.16, -0.79], [l * 0.63, 0.92, -0.3], [l * 0.63, 0.88, 0.3], [l * 0.63, 1.02, 0.8], [l * 0.63, 1.14, 1.16], [l * 0.63, 1.02, 1.38]], 0.045, 40),
      tubo(ORO, [[l * 0.5, 0.12, -1.35], [l * 0.5, 0.05, -0.8], [l * 0.5, 0.05, 0.9], [l * 0.5, 0.16, 1.5], [l * 0.5, 0.5, 1.82], [l * 0.5, 0.78, 1.66], [l * 0.5, 0.66, 1.48]], 0.045, 48),
      ...miembro(ORO, [l * 0.5, 0.06, -0.7], [l * 0.5, 0.45, -0.7], 0.035), ...miembro(ORO, [l * 0.5, 0.06, 0.6], [l * 0.5, 0.45, 0.6], 0.035),
      // Voluta dorada en el costado
      tubo(ORO, [[l * 0.7, 0.62, -0.9], [l * 0.7, 0.78, -0.55], [l * 0.7, 0.6, -0.1], [l * 0.7, 0.62, 0.45], [l * 0.7, 0.86, 0.85], [l * 0.7, 0.92, 1.08]], 0.025, 30),
    );
  }
  // Saco y regalos asomados
  p.push(
    bola('#7a4a2b', [0, 1.2, -0.82], [0.54, 0.62, 0.46]), bola('#8b5733', [0.05, 1.62, -0.8], [0.4, 0.28, 0.36]),
    pieza(new THREE.TorusGeometry(0.33, 0.05, 8, 20), ORO, [0.03, 1.74, -0.8], 1, [Math.PI / 2, 0, 0]),
    pieza(new RoundedBoxGeometry(0.36, 0.36, 0.36, 2, 0.03), '#2f8f86', [-0.17, 1.92, -0.82], 1, [0.3, 0.4, 0.2]),
    pieza(new RoundedBoxGeometry(0.3, 0.34, 0.3, 2, 0.03), '#ffd166', [0.2, 1.93, -0.74], 1, [-0.1, 0.2, -0.35]),
    pieza(new RoundedBoxGeometry(0.28, 0.28, 0.28, 2, 0.03), '#ef6f8e', [0.06, 2.0, -1.02], 1, [0.2, 0.9, 0.1]),
  );
  // Cuerpo
  p.push(
    bola(rojo, [0, 1.12, 0], [0.44, 0.48, 0.4]), bola(rojo, [0, 1.36, -0.02], [0.36, 0.3, 0.32]),
    pieza(new THREE.TorusGeometry(0.42, 0.055, 8, 32), '#241a1c', [0, 1.04, 0], [1.03, 0.95, 1.2], [Math.PI / 2, 0, 0]),
    pieza(new RoundedBoxGeometry(0.18, 0.15, 0.06, 2, 0.02), ORO, [0, 1.04, 0.42]),
    ...miembro(BLANCO, [0, 1.44, 0.31], [0, 1.14, 0.4], 0.055),
    ...miembro(rojo, [0.18, 0.86, 0.1], [0.2, 0.86, 0.55], 0.17, 0.14), ...miembro(rojo, [-0.18, 0.86, 0.1], [-0.2, 0.86, 0.55], 0.17, 0.14),
    ...miembro(rojo, [-0.34, 1.4, 0.02], [-0.44, 1.16, 0.34], 0.13, 0.12), ...miembro(BLANCO, [-0.44, 1.15, 0.36], [-0.43, 1.15, 0.42], 0.135),
    bola('#2c7a4d', [-0.42, 1.16, 0.55], 0.115),
  );
  g.add(fundir(p));
  // Cabeza: gira para mirar a quien ve la tarjeta
  const cabeza = fundir([
    bola(piel, [0, 0.16, 0], [0.25, 0.26, 0.24]),
    bola(BLANCO, [0, 0.0, 0.1], [0.25, 0.22, 0.17]), bola(BLANCO, [0, -0.17, 0.15], [0.18, 0.2, 0.13]), bola(BLANCO, [0, -0.32, 0.17], [0.09, 0.13, 0.08]),
    ...[-1, 1].flatMap((l) => [
      bola(BLANCO, [l * 0.2, 0.06, 0.06], [0.09, 0.17, 0.13]),
      bola(BLANCO, [l * 0.085, 0.075, 0.26], [0.11, 0.05, 0.06]),
      bola('#f28b7d', [l * 0.13, 0.14, 0.19], [0.055, 0.045, 0.04]),
      bola('#20151a', [l * 0.085, 0.22, 0.222], [0.026, 0.034, 0.02]), bola('#ffffff', [l * 0.085 + 0.01, 0.235, 0.24], 0.009),
      bola(BLANCO, [l * 0.09, 0.285, 0.215], [0.06, 0.02, 0.03]),
    ]),
    bola('#ee8d78', [0, 0.14, 0.26], [0.055, 0.05, 0.05]),
    pieza(new THREE.TorusGeometry(0.225, 0.068, 10, 28), BLANCO, [0, 0.33, -0.01], 1, [Math.PI / 2 - 0.12, 0, 0]),
    ...miembro(rojo, [0, 0.36, -0.02], [0, 0.58, -0.07], 0.215, 0.14), ...miembro(rojo, [0, 0.58, -0.07], [0.05, 0.7, -0.22], 0.14, 0.09),
    ...miembro(rojo, [0.05, 0.7, -0.22], [0.12, 0.64, -0.4], 0.09, 0.05), bola(BLANCO, [0.14, 0.58, -0.45], 0.095),
  ]);
  cabeza.position.set(0, 1.63, 0.03);
  const brazo = fundir([
    ...miembro(rojo, [0, 0, 0], [0.24, 0.2, 0.05], 0.13, 0.12), ...miembro(rojo, [0.24, 0.2, 0.05], [0.28, 0.46, 0.08], 0.12, 0.115),
    ...miembro(BLANCO, [0.28, 0.47, 0.08], [0.285, 0.52, 0.08], 0.135), bola('#2c7a4d', [0.29, 0.67, 0.09], [0.11, 0.135, 0.075]), bola('#2c7a4d', [0.2, 0.63, 0.1], [0.05, 0.075, 0.045]),
  ]);
  brazo.position.set(0.32, 1.42, 0);
  g.add(cabeza, brazo);
  g.userData = { cabeza, brazo };
  return g;
}

// ── Árbol ────────────────────────────────────────────────────
const NIVELES = 8, ALTO = 6.1;
export function crearArbol() {
  const g = new THREE.Group(), p = [pieza(new THREE.CylinderGeometry(0.3, 0.38, 1.3, 14), '#6b4128', [0, 0.45, 0])];
  const hoja = new THREE.Color('#0f5a3f'), claro = new THREE.Color('#2f9464'), nieve = new THREE.Color('#f2f6ff');
  const adornos = [];
  for (let i = 0; i < NIVELES; i++) {
    const k = i / (NIVELES - 1), r = 2.35 * (1 - k) + 0.5 * k, h = 1.75 - k * 0.55, y = 0.75 + k * (ALTO - 1.6);
    const n = 2 * Math.round(17 - k * 8), geo = new THREE.ConeGeometry(r, h, n, 5, true), a = geo.attributes.position;
    for (let v = 0; v < a.count; v++) {
      const x = a.getX(v), z = a.getZ(v), t = 0.5 - a.getY(v) / h; // 0 arriba, 1 abajo
      const punta = Math.round((Math.atan2(x, z) / (2 * Math.PI)) * n + n) % 2;
      const f = 1 + (punta ? 0.05 : -0.16) * t ** 2;
      a.setXYZ(v, x * f, a.getY(v) - (punta ? 0.17 : -0.02) * t ** 3 + 0.12 * Math.sin(t * Math.PI), z * f);
    }
    geo.rotateY(i * 0.7); geo.computeVertexNormals();
    const q = pieza(geo, '#fff', [0, y + h / 2, 0]), pos = q.attributes.position, col = q.attributes.color, c = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      const t = 1 - (pos.getY(v) - y) / h, rr = Math.hypot(pos.getX(v), pos.getZ(v)) / r;
      c.copy(hoja).lerp(claro, THREE.MathUtils.clamp(t * 0.9, 0, 1)).lerp(nieve, rr > 0.97 ? 0.85 : 0);
      c.toArray(col.array, v * 3);
    }
    p.push(q);
    const m = Math.round(11 - k * 7);
    for (let j = 0; j < m; j++) { const th = (j / m) * 6.283 + i * 1.3; adornos.push([Math.sin(th) * r * 0.86, y + 0.16, Math.cos(th) * r * 0.86]); }
  }
  const malla = fundir(p);
  malla.receiveShadow = true;
  g.add(malla);

  const bolas = new THREE.InstancedMesh(ESFERA, new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.25, emissive: '#40101a', emissiveIntensity: 0.5 }), adornos.length);
  const paleta = ['#e0293f', '#f8c550', '#f2f2ff', '#ef6f8e', '#3aa7a0'].map((c) => new THREE.Color(c)), mt = new THREE.Matrix4();
  adornos.forEach(([x, y, z], i) => { bolas.setMatrixAt(i, mt.makeScale(0.14, 0.14, 0.14).setPosition(x, y, z)); bolas.setColorAt(i, paleta[i % 5]); });
  g.add(bolas);

  // Guirnalda de luces en espiral
  const N = 130, luces = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 8, 6), new THREE.MeshBasicMaterial(), N);
  const halos = new Float32Array(N * 3), colores = ['#ffe08a', '#ff7a6b', '#8fe3ff', '#ffc2dd'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    const k = 1 - Math.sqrt(1 - (i / N) * 0.97), th = Math.sqrt(1 - k) * 46, r = 2.02 * (1 - k) + 0.12, y = 0.95 + k * (ALTO - 0.7);
    const x = Math.sin(th) * r, z = Math.cos(th) * r;
    luces.setMatrixAt(i, mt.makeTranslation(x, y, z)); luces.setColorAt(i, colores[i % 4]);
    halos.set([x, y, z], i * 3);
  }
  const c = new THREE.Color();
  g.userData.titilar = (t) => {
    for (let i = 0; i < N; i++) luces.setColorAt(i, c.copy(colores[i % 4]).multiplyScalar(0.55 + 0.6 * Math.max(0, Math.sin(t * 2.2 + (i % 4) * 1.57 + i * 0.13))));
    luces.instanceColor.needsUpdate = true;
    estrella.rotation.y = Math.sin(t * 0.6) * 0.5;
    halo.scale.setScalar(3.4 + Math.sin(t * 1.7) * 0.35);
  };
  const gh = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(halos, 3));
  g.add(luces, new THREE.Points(gh, new THREE.PointsMaterial({ map: texturaBrillo(), color: '#ffcf87', size: 0.55, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })));

  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.21 : 0.48, a = (i * Math.PI) / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const estrella = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.05, bevelThickness: 0.09, bevelSegments: 2 }).translate(0, 0, -0.04),
    new THREE.MeshStandardMaterial({ color: '#ffd766', emissive: '#ffae1f', emissiveIntensity: 0.75, roughness: 0.35 }));
  estrella.position.y = 6.8;
  const halo = brillo('#ffd27a', 3.4, [0, 6.8, -0.7]);
  g.add(estrella, halo);
  return g;
}

// ── Regalo con etiqueta ──────────────────────────────────────
export function crearRegalo({ palabra, caja, cinta }) {
  const w = 1.62, h = 0.6, d = 0.95, g = new THREE.Group();
  const base = fundir([
    pieza(new RoundedBoxGeometry(w, h, d, 2, 0.035), caja, [0, h / 2, 0]),
    pieza(new THREE.BoxGeometry(0.2, h, d + 0.02), cinta, [0, h / 2, 0]), pieza(new THREE.BoxGeometry(w + 0.02, h, 0.2), cinta, [0, h / 2, 0]),
  ]);
  const lazo = new THREE.TorusGeometry(0.15, 0.052, 8, 20);
  const tapa = fundir([
    pieza(new RoundedBoxGeometry(w + 0.1, 0.16, d + 0.1, 2, 0.035), caja, [0, 0.08, 0]),
    pieza(new THREE.BoxGeometry(0.2, 0.165, d + 0.12), cinta, [0, 0.085, 0]), pieza(new THREE.BoxGeometry(w + 0.12, 0.165, 0.2), cinta, [0, 0.085, 0]),
    pieza(lazo, cinta, [0.18, 0.27, 0], [1.25, 0.8, 1.6], [0, 0, 0.35]), pieza(lazo, cinta, [-0.18, 0.27, 0], [1.25, 0.8, 1.6], [0, 0, -0.35]), bola(cinta, [0, 0.23, 0], 0.09),
  ]);
  tapa.position.y = h - 0.03;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 150;
  const x = cv.getContext('2d');
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(4, 4, 504, 142, 34); x.fill();
  x.fillStyle = '#8a1428'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let t = 100; do x.font = `${t}px "Berkshire Swash"`; while (x.measureText(palabra).width > 462 && (t -= 2));
  x.fillText(palabra, 256, 80);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.44), new THREE.MeshBasicMaterial({ map: tx, transparent: true }));
  placa.position.set(0, 0.29, d / 2 + 0.025);
  const luz = brillo('#ffdf94', 2.6, [0, 0.8, 0]);
  luz.material.opacity = 0;
  g.add(base, tapa, placa, luz);
  g.userData = { tapa, luz, abierto: 0, meta: 0, h: h - 0.03 };
  return g;
}

// ── Casa, muñeco de nieve y pinos del fondo ──────────────────
export function crearCasa() {
  const g = new THREE.Group(), muro = '#a8543f', nieve = '#f1f3ff';
  const techo = new THREE.Shape([[-1.95, 0], [0, 1.6], [1.95, 0], [1.75, -0.12], [0, 1.28], [-1.75, -0.12]].map(([a, b]) => new THREE.Vector2(a, b)));
  const frente = new THREE.Shape([[-1.5, 0], [1.5, 0], [1.5, 1.7], [0, 2.95], [-1.5, 1.7]].map(([a, b]) => new THREE.Vector2(a, b)));
  const ext = (s, depth, bevelSize = 0.06) => new THREE.ExtrudeGeometry(s, { depth, bevelSize, bevelThickness: bevelSize, bevelSegments: 3 });
  g.add(fundir([
    pieza(ext(frente, 2.6, 0.01), muro, [0, 0, -1.3]), pieza(ext(techo, 3.1, 0.09), nieve, [0, 1.62, -1.55]),
    pieza(new RoundedBoxGeometry(0.5, 1.3, 0.5, 2, 0.03), '#7d3a30', [0.85, 2.95, -0.3]), pieza(new RoundedBoxGeometry(0.64, 0.2, 0.64, 3, 0.08), nieve, [0.85, 3.65, -0.3]),
    pieza(new RoundedBoxGeometry(0.72, 1.22, 0.1, 2, 0.04), '#2c6e57', [0, 0.6, 1.33]), bola(ORO, [0.24, 0.6, 1.41], 0.04),
    pieza(new THREE.TorusGeometry(0.17, 0.06, 8, 18), '#2f9464', [0, 0.9, 1.42]), bola('#d92b3f', [0, 0.74, 1.47], 0.06),
    ...[-1, 1].map((l) => pieza(new RoundedBoxGeometry(0.74, 0.1, 0.22, 2, 0.04), nieve, [l * 0.95, 0.62, 1.38])),
    ...[-1, 1].map((l) => pieza(new THREE.BoxGeometry(0.7, 0.7, 0.06), '#5b2c22', [l * 0.95, 1.0, 1.31])),
  ]));
  const vent = new THREE.MeshBasicMaterial({ color: '#ffcf70' });
  for (const [x, y, w, h] of [[-1.1, 1.16, 0.26, 0.26], [-0.8, 1.16, 0.26, 0.26], [-1.1, 0.86, 0.26, 0.26], [-0.8, 0.86, 0.26, 0.26], [1.1, 1.16, 0.26, 0.26], [0.8, 1.16, 0.26, 0.26], [1.1, 0.86, 0.26, 0.26], [0.8, 0.86, 0.26, 0.26], [0, 2.05, 0.34, 0.34]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), vent); m.position.set(x, y, 1.345); g.add(m);
  }
  g.add(brillo('#ffb458', 2.6, [-0.95, 1.0, 1.6]), brillo('#ffb458', 2.6, [0.95, 1.0, 1.6]));
  return g;
}
export function crearMuneco() {
  const n = '#f6f8ff', c = '#20151a';
  return fundir([
    bola(n, [0, 0.5, 0], [0.58, 0.54, 0.58]), bola(n, [0, 1.2, 0], 0.42), bola(n, [0, 1.76, 0], 0.31),
    pieza(new THREE.ConeGeometry(0.055, 0.36, 10), '#f0813a', [0, 1.75, 0.44], 1, [Math.PI / 2, 0, 0]),
    ...[-1, 1].flatMap((l) => [bola(c, [l * 0.11, 1.85, 0.27], 0.038), ...miembro('#6b4128', [l * 0.36, 1.28, 0], [l * 0.82, 1.62, 0.1], 0.03, 0.02), ...miembro('#6b4128', [l * 0.7, 1.53, 0.07], [l * 0.74, 1.74, 0.12], 0.018, 0.012)]),
    ...[-2, -1, 0, 1, 2].map((i) => bola(c, [i * 0.055, 1.63 + i * i * 0.012, 0.285], 0.02)),
    ...[1.08, 1.28].map((y) => bola(c, [0, y, 0.41], 0.04)),
    pieza(new THREE.TorusGeometry(0.29, 0.085, 10, 26), '#d92b3f', [0, 1.52, 0], 1, [Math.PI / 2, 0, 0]), ...miembro('#d92b3f', [0.17, 1.48, 0.29], [0.22, 1.08, 0.42], 0.08, 0.09),
    pieza(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), '#33264a', [0, 2.0, 0]), pieza(new THREE.CylinderGeometry(0.24, 0.22, 0.4, 24), '#33264a', [0, 2.2, 0]), pieza(new THREE.CylinderGeometry(0.235, 0.232, 0.09, 24), '#d92b3f', [0, 2.07, 0]),
  ]);
}
export function crearPinos(lugares) {
  const p = [pieza(new THREE.CylinderGeometry(0.12, 0.15, 0.6, 7), '#5a3a2c', [0, 0.3, 0])];
  [[0.95, 1.4, 1.1], [0.75, 1.2, 1.85], [0.5, 1.0, 2.55]].forEach(([r, h, y]) => p.push(
    pieza(new THREE.ConeGeometry(r, h, 9), '#2b6a63', [0, y, 0]), pieza(new THREE.ConeGeometry(r * 0.72, h * 0.72, 9), '#e6ebff', [0, y + h * 0.16, 0], [1.02, 1, 1.02])));
  const m = new THREE.InstancedMesh(mergeGeometries(p), MATE, lugares.length), o = new THREE.Object3D();
  lugares.forEach(([x, y, z, e, r], i) => { o.position.set(x, y, z); o.scale.setScalar(e); o.rotation.y = r; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false;
  return m;
}

// ── Brillos ──────────────────────────────────────────────────
let tb;
export function texturaBrillo() {
  if (tb) return tb;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (tb = new THREE.CanvasTexture(c));
}
export function brillo(color, tam, pos) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaBrillo(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(tam); s.position.set(...pos);
  return s;
}
