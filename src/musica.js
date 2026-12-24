// Cajita de música sintetizada: villancicos de dominio público, sin archivos de audio.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => 261.63 * 2 ** ((N[n[0]] + 12 * (+(n[1] ?? 0))) / 12);
const leer = (s) => s.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n, +d]; });

const CASCABEL = { // Jingle Bells (J. Pierpont, 1857). Unidad: medio pulso
  paso: 0.17, compas: 8, acordes: 'C C C C F C G G C C C C F C G C'.split(' '), arpegio: [0, 4, 2, 4],
  notas: leer('E:2 E:2 E:4 E:2 E:2 E:4 E:2 G:2 C:3 D:1 E:8 F:2 F:2 F:3 F:1 F:2 E:2 E:2 E:1 E:1 E:2 D:2 D:2 E:2 D:4 G:4 E:2 E:2 E:4 E:2 E:2 E:4 E:2 G:2 C:3 D:1 E:8 F:2 F:2 F:3 F:1 F:2 E:2 E:2 E:1 E:1 G:2 G:2 F:2 D:2 C:8'),
};
const NOCHE = { // Noche de paz (F. X. Gruber, 1818)
  paso: 0.33, compas: 6, acordes: 'C C C C G G C C F F C C F F C C G G C C C G C C'.split(' '), arpegio: [0, 2, 4],
  notas: leer('G:3 A:1 G:2 E:6 G:3 A:1 G:2 E:6 D1:4 D1:2 B:6 C1:4 C1:2 G:6 A:4 A:2 C1:3 B:1 A:2 G:3 A:1 G:2 E:6 A:4 A:2 C1:3 B:1 A:2 G:3 A:1 G:2 E:6 D1:4 D1:2 F1:3 D1:1 B:2 C1:6 E1:6 C1:2 G:2 E:2 G:3 F:1 D:2 C:12'),
};
const TRIADA = { C: [0, 4, 7], F: [5, 9, 12], G: [-5, -1, 2] };

export function crearMusica() {
  let ctx, salida, tema = null, cola = [], sig = 0, activo = true;
  const nota = (f, t, vol, dura) => {
    for (const [m, v, d] of [[1, 1, 1], [2.0, 0.28, 0.6], [4.02, 0.12, 0.25]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dura * d);
      o.connect(g).connect(salida); o.start(t); o.stop(t + dura * d + 0.05);
    }
  };
  const armar = (s, desde) => {
    const e = []; let t = 0;
    for (const [n, d] of s.notas) { e.push([desde + t * s.paso, hz(n) * 2, 0.15, 1.5]); t += d; }
    s.acordes.forEach((a, i) => s.arpegio.forEach((k, j) => {
      const semi = TRIADA[a][k / 2]; // 0 raíz, 2 tercera, 4 quinta
      e.push([desde + (i * s.compas + (j * s.compas) / s.arpegio.length) * s.paso, 261.63 * 2 ** (semi / 12), 0.05, 1.2]);
    }));
    return [e.sort((a, b) => a[0] - b[0]), desde + t * s.paso];
  };
  setInterval(() => {
    if (!ctx || !tema || ctx.state !== 'running') return;
    if (!cola.length && sig < ctx.currentTime + 1) [cola, sig] = armar(tema, Math.max(sig, ctx.currentTime + 0.1));
    while (cola.length && cola[0][0] < ctx.currentTime + 0.6) { const [t, f, v, d] = cola.shift(); nota(f, Math.max(t, ctx.currentTime), v, d); }
  }, 120);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : activo && ctx.resume(); });
  return {
    /** Debe llamarse desde un toque: los teléfonos no permiten sonido antes. */
    iniciar() {
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          salida = ctx.createGain(); salida.gain.value = 0.75;
          const eco = ctx.createDelay(1), r = ctx.createGain(); eco.delayTime.value = 0.27; r.gain.value = 0.24;
          salida.connect(ctx.destination); salida.connect(eco); eco.connect(r); r.connect(eco); r.connect(ctx.destination);
        } catch { return; }
      }
      if (activo) ctx.resume();
    },
    poner(n) { const s = n === 'noche' ? NOCHE : CASCABEL; if (s === tema) return; tema = s; cola = []; sig = ctx ? ctx.currentTime + 0.5 : 0; },
    campana(i = 0) { if (ctx?.state === 'running') [0, 4, 7, 12].forEach((s, k) => nota(1046.5 * 2 ** ((s + [0, 2, 4, 5, 7, 9, 12][i % 7]) / 12), ctx.currentTime + k * 0.07, 0.07, 1.1)); },
    alternar() { activo = !activo; if (ctx) activo ? ctx.resume() : ctx.suspend(); return activo; },
  };
}
