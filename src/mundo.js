// Paisaje: cielo, luna, nieve, cerros, casa y luces.
import * as THREE from 'three';
import { brillo, crearCasa, crearMuneco, crearPinos, texturaBrillo } from './modelos.js';

const { smoothstep } = THREE.MathUtils;
/** Altura de la nieve: un montículo bajo el árbol y cerros a lo lejos. */
export function suelo(x, z) {
  const r = Math.hypot(x, z), cerro = smoothstep(r, 13, 60) * (z < 8 ? 1 : 0.3);
  return 1.3 * (1 - smoothstep(r, 2.2, 6.2)) + Math.sin(x * 0.45) * Math.cos(z * 0.38) * 0.14 * smoothstep(r, 5, 10)
    + cerro * (1.6 + 2.0 * Math.sin(x * 0.085 + 1) + 1.4 * Math.cos(z * 0.11 + x * 0.05));
}
let semilla = 7;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

export function crearMundo(escena) {
  escena.fog = new THREE.Fog('#7f6bb4', 26, 125);
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 p;
      vec3 c(float r,float g,float b){ return pow(vec3(r,g,b)/255., vec3(2.2)); }
      void main(){ float h = p.y;
        vec3 k = mix(c(232.,140.,160.), c(118.,88.,170.), smoothstep(-.02,.1,h));
        k = mix(k, c(44.,46.,122.), smoothstep(.06,.24,h)); k = mix(k, c(14.,19.,66.), smoothstep(.2,.6,h));
        gl_FragColor = vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  }));
  escena.add(cielo);

  // Estrellas
  const N = 520, pe = new Float32Array(N * 3), fe = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = azar() * 6.283, y = 0.14 + azar() ** 1.5 * 0.84, r = Math.sqrt(1 - y * y);
    pe.set([Math.sin(a) * r * 150, y * 150, Math.cos(a) * r * 150], i * 3); fe[i] = azar();
  }
  const reloj = { value: 0 }, pix = { value: 1 };
  const estrellas = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pe, 3)).setAttribute('f', new THREE.BufferAttribute(fe, 1)), new THREE.ShaderMaterial({
    uniforms: { t: reloj, pix }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float f; uniform float t, pix; varying float a; void main(){ a = .45 + .55*sin(t*(.8+f*2.)+f*60.); a *= smoothstep(12.,32.,position.y); gl_PointSize = pix*(1.4+f*f*f*4.); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,.96,.88, a*smoothstep(.5,.1,d)); }',
  }));
  escena.add(estrellas);

  // Luna con manchas suaves
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#fff3d6'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.clip();
  for (const [a, b, r] of [[170, 170, 74], [300, 130, 40], [335, 270, 86], [190, 340, 56], [120, 270, 30], [290, 400, 38], [400, 180, 28]]) { x.fillStyle = 'rgba(226,190,160,.38)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  const tl = new THREE.CanvasTexture(c); tl.colorSpace = THREE.SRGBColorSpace;
  const luna = new THREE.Sprite(new THREE.SpriteMaterial({ map: tl, transparent: true, fog: false, depthWrite: false }));
  luna.position.set(-13, 15.6, -118); luna.scale.setScalar(10);
  const hl = brillo('#ffd9b0', 44, [-13, 15.6, -119]); hl.material.opacity = 0.55;
  escena.add(hl, luna);

  // Nieve del suelo
  const g = new THREE.PlaneGeometry(240, 240, 190, 190).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Más detalle al centro
    const f = (v) => Math.sign(v) * (Math.abs(v) / 120) ** 1.9 * 120, X = f(p.getX(i)), Z = f(p.getZ(i));
    p.setXYZ(i, X, suelo(X, Z), Z);
  }
  g.computeVertexNormals();
  const nieve = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e3e6ff', roughness: 0.9 }));
  nieve.receiveShadow = true;
  escena.add(nieve);

  const lugares = [];
  while (lugares.length < 170) {
    const a = azar() * 6.283, r = 9 + azar() ** 0.8 * 58, X = Math.sin(a) * r, Z = Math.cos(a) * r;
    if ((Z > 1 && Math.abs(X) < 11 + Z * 0.3) || (X > 0 && X < 9 && Z < -4 && Z > -14) || (Math.abs(X) < 5 && Z > -13)) continue;
    lugares.push([X, suelo(X, Z) - 0.1, Z, 0.8 + azar() * 1.1, azar() * 6]);
  }
  escena.add(crearPinos(lugares));
  const casa = crearCasa(); casa.position.set(4.3, suelo(4.3, -9.5) - 0.1, -9.5); casa.rotation.y = -0.32; casa.scale.setScalar(1.15);
  const mun = crearMuneco(); mun.position.set(-3.15, suelo(-3.15, 0.4) - 0.06, 0.4); mun.rotation.y = 0.35; mun.scale.setScalar(0.88);
  escena.add(casa, mun);

  // Humo de la chimenea
  const humo = Array.from({ length: 7 }, () => {
    const s = brillo('#e9dcf2', 1, [0, 0, 0]); s.material.blending = THREE.NormalBlending; escena.add(s); return s;
  });

  // Luces
  escena.add(new THREE.HemisphereLight('#a9a6ff', '#d9a0c4', 1.15));
  const sol = new THREE.DirectionalLight('#ffe3d0', 1.75);
  sol.position.set(-9, 16, 12); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04;
  Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 10, bottom: -7, near: 2, far: 45 });
  const contra = new THREE.DirectionalLight('#8fa4ff', 1.3); contra.position.set(8, 9, -14);
  const calida = new THREE.PointLight('#ffb060', 60, 13, 1.7); calida.position.set(0, 3.4, 4.6);
  escena.add(sol, contra, calida);

  // Copos
  const M = 900, pc = new Float32Array(M * 3), fc = new Float32Array(M);
  for (let i = 0; i < M; i++) { pc.set([azar() * 44, azar() * 26, azar() * 44], i * 3); fc[i] = azar(); }
  const copos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pc, 3)).setAttribute('f', new THREE.BufferAttribute(fc, 1)), new THREE.ShaderMaterial({
    uniforms: { t: reloj, pix, cam: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float f; uniform float t, pix; uniform vec3 cam; varying float a;
      void main(){ vec3 d = vec3(44.,26.,44.), q = position; q.y -= t*(.7+f*.8); q.x += sin(t*.5+f*40.)*.8; q.z += cos(t*.4+f*30.)*.6;
        q = mod(q - cam + d*.5, d) - d*.5 + cam; vec4 m = modelViewMatrix*vec4(q,1.); float z = -m.z;
        a = smoothstep(2.,6.,z)*(.55+f*.45)*smoothstep(24.,14.,z); gl_PointSize = pix*(28.+f*34.)/max(z,1.); gl_Position = projectionMatrix*m; }`,
    fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(1.,1.,1., a*smoothstep(.5,.15,length(gl_PointCoord-.5))); }',
  }));
  copos.frustumCulled = false;
  escena.add(copos);

  return {
    pix,
    actualizar(t, camara) {
      reloj.value = t;
      copos.material.uniforms.cam.value.copy(camara.position);
      cielo.position.copy(camara.position).setY(0); estrellas.position.copy(cielo.position);
      humo.forEach((s, i) => {
        const k = (t * 0.13 + i / 7) % 1;
        s.position.set(5.1 + k * k * 2.2 + Math.sin(k * 7 + i) * 0.15, 4.9 + k * 3.6, -9.6); s.scale.setScalar(0.7 + k * 2.4); s.material.opacity = 0.5 * Math.sin(Math.PI * k);
      });
    },
  };
}

/** Polvo de estrellas: una reserva fija de partículas que se reutilizan. */
export function crearChispas(escena, pix, N = 420) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), a = new Float32Array(N), vel = new Float32Array(N * 3), vida = new Float32Array(N), dura = new Float32Array(N).fill(1);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3)).setAttribute('a', new THREE.BufferAttribute(a, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { pix, map: { value: texturaBrillo() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 color; attribute float a; uniform float pix; varying vec4 c; void main(){ c = vec4(color,a); vec4 m = modelViewMatrix*vec4(position,1.); gl_PointSize = pix*170.*(.35+.65*a)/max(-m.z,1.); gl_Position = projectionMatrix*m; }',
    fragmentShader: 'uniform sampler2D map; varying vec4 c; void main(){ gl_FragColor = vec4(c.rgb, c.a*texture2D(map,gl_PointCoord).a); }',
  }));
  m.frustumCulled = false; escena.add(m);
  let i = 0; const c = new THREE.Color();
  return {
    soltar(p, color, fuerza = 0.4, d = 1.3) {
      i = (i + 1) % N; p.toArray(pos, i * 3); c.set(color).toArray(col, i * 3); vida[i] = dura[i] = d * (0.6 + Math.random() * 0.8);
      for (let k = 0; k < 3; k++) vel[i * 3 + k] = (Math.random() - 0.5) * 2 * fuerza + (k === 1 ? fuerza * 0.4 : 0);
    },
    actualizar(dt) {
      for (let j = 0; j < N; j++) {
        vida[j] = Math.max(0, vida[j] - dt); a[j] = vida[j] / dura[j];
        vel[j * 3 + 1] -= dt * 0.7;
        for (let k = 0; k < 3; k++) pos[j * 3 + k] += vel[j * 3 + k] * dt;
      }
      for (const n of ['position', 'color', 'a']) g.attributes[n].needsUpdate = true;
    },
  };
}
