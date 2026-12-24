// Guion y recorrido del trineo. Todo depende del tiempo t (segundos), así la historia se puede repetir o saltar.
import * as THREE from 'three';
const { smoothstep, lerp } = THREE.MathUtils;

export const T = { acercar: 7.5, primero: 13, cada: 2.5, caida: 1.7, final: 30.5, fin: 34.5 };
const DT = 0.02, FIN = 40, RF = 6.6, VF = 3.4;
const radio = (t) => lerp(lerp(26, 4.3, smoothstep(t, 6, 12.5)), RF, smoothstep(t, 29.5, 36));
const altura = (t) => lerp(lerp(lerp(13, 4.2, smoothstep(t, 6, 12.5)), 5.4, smoothstep(t, 16, 28)), 7.9, smoothstep(t, 29, 34));
const centro = (t) => lerp(0, -12.5, smoothstep(t, 29.5, 36));
const rapidez = (t) => lerp(lerp(5, 4.6, smoothstep(t, 8, 13)), VF, smoothstep(t, 30, 36));

const puntos = [], largo = [0];
let th = Math.PI - 0.75;
for (let t = 0; t <= FIN + 1e-6; t += DT) {
  puntos.push(new THREE.Vector3(radio(t) * Math.sin(th), altura(t), centro(t) + radio(t) * Math.cos(th)));
  const n = puntos.length;
  if (n > 1) largo.push(largo[n - 2] + puntos[n - 1].distanceTo(puntos[n - 2]));
  if (t + DT <= FIN + 1e-6) th += (rapidez(t) * DT) / radio(t);
}
const total = largo.at(-1), inicio = puntos[1].clone().sub(puntos[0]).normalize();

/** Distancia recorrida en el tiempo t. */
export const recorrido = (t) => {
  if (t >= FIN) return total + (t - FIN) * VF;
  const k = Math.max(0, t) / DT, i = Math.min(puntos.length - 2, Math.floor(k));
  return lerp(largo[i], largo[i + 1], k - i);
};
/** Punto del camino a una distancia s. Al terminar el guion sigue dando vueltas por el cielo. */
export function punto(s, v = new THREE.Vector3()) {
  if (s <= 0) return v.copy(inicio).multiplyScalar(s).add(puntos[0]);
  if (s >= total) { const a = th + (s - total) / RF; return v.set(RF * Math.sin(a), puntos.at(-1).y, puntos.at(-1).z - RF * Math.cos(th) + RF * Math.cos(a)); }
  let a = 0, b = largo.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (largo[m] <= s) a = m; else b = m; }
  return v.lerpVectors(puntos[a], puntos[b], (s - largo[a]) / (largo[b] - largo[a]));
}
