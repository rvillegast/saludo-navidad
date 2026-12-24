// Contador anónimo: suma aperturas y reenvíos con otra firma. Nunca envía los nombres.
// Se ve en visitas.html. Usa un servicio gratuito sin cuenta; si falla, la tarjeta sigue igual.
const SERVICIO = 'https://abacus.jasoncameron.dev/hit/rvillegast-saludo-navidad/';

/** Huella de una firma, sin importar tildes ni mayúsculas. Para calcular una: npm run firma -- "Los Pérez" */
export const huella = (s) => {
  let h = 2166136261;
  for (const c of s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s-]+/g, ' ').trim()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h >>> 0).toString(36);
};
// Firmas propias, como huellas para no publicar los nombres. Cualquier otra firma cuenta como reenvío.
const PROPIAS = ['12pna3p', 'itkwj5', 'ibrnii'];

export const claves = (de) => (de && !PROPIAS.includes(huella(de)) ? ['aperturas', 'otra-firma'] : ['aperturas']);

let contada = false;
export function contar(de) {
  if (contada || location.hostname !== 'rvillegast.github.io') return;
  contada = true;
  for (const c of claves(de)) fetch(SERVICIO + c, { mode: 'no-cors', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {});
}
