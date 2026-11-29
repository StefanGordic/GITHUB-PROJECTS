import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Proceduralni model tela Nikon Z 8 (144 x 118.5 x 83 mm sa usicama za kais).
 *
 * Mere i raspored spoljasnjih delova ocitani su sa zvanicnih Nikonovih crteza
 * (Z 8 Reference Guide, "Parts of the Camera": pogled odozgo i otpozadi) i
 * zvanicnih fotografija proizvoda: telo bez usica je siroko 139,5 mm, a osa
 * bajoneta i trazila je pomerena 16,5 mm ka levoj strani kamere.
 *
 * Unutrasnji delovi i redosled prate stvarno rastavljanje (Kolari Vision
 * teardown): poklopac bajoneta -> bajonet -> podloske -> prednje kuciste ->
 * zavesa senzora -> senzor/VR -> noseca ploca -> maticna ploca -> RF stit ->
 * zadnji poklopac -> ekran, plus gornji i donji sklop.
 *
 * 1 jedinica = 1 cm. Ose: +z = napred (bajonet), +y = gore,
 * -x = strana gripa (desna ruka fotografa).
 */

export interface Part {
  id: string;
  label?: string;
  group: THREE.Group;
  pivot: THREE.Vector3;
  offset: THREE.Vector3;
  rot?: [number, number, number];
  delay: number;
}

export interface CameraModel {
  root: THREE.Group;
  parts: Part[];
  dispose: () => void;
}

type V3 = [number, number, number];
type P2 = [number, number];

// Opticka osa
const AX = 1.65;
const AY = -0.15;

/* ------------------------------------------------------------------ */
/* Geometrijski pomocnici                                              */
/* ------------------------------------------------------------------ */

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function rectHole(cx: number, cy: number, w: number, h: number, r = 0.2): THREE.Path {
  const p = new THREE.Path();
  const x = cx - w / 2;
  const y = cy - h / 2;
  p.moveTo(x + r, y);
  p.quadraticCurveTo(x, y, x, y + r);
  p.lineTo(x, y + h - r);
  p.quadraticCurveTo(x, y + h, x + r, y + h);
  p.lineTo(x + w - r, y + h);
  p.quadraticCurveTo(x + w, y + h, x + w, y + h - r);
  p.lineTo(x + w, y + r);
  p.quadraticCurveTo(x + w, y, x + w - r, y);
  p.lineTo(x + r, y);
  return p;
}

function circleHole(cx: number, cy: number, r: number): THREE.Path {
  const p = new THREE.Path();
  p.absarc(cx, cy, r, 0, Math.PI * 2, true);
  return p;
}

/** Ekstrudiran oblik duz z ose, centriran po z, ukupne debljine d. */
function extrudeZ(shape: THREE.Shape, d: number, bevel = 0.04, curveSegments = 32, bevelSegments = 3) {
  const b = Math.min(bevel, d / 2.5);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: d - 2 * b,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments,
    curveSegments,
  });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return g;
}

function plate(w: number, h: number, d: number, r: number, holes: THREE.Path[] = [], bevel = 0.04) {
  const s = roundedRect(w, h, r);
  s.holes.push(...holes);
  return extrudeZ(s, d, bevel);
}

/** Ploca nepravilne konture (stampani lim, PCB). */
function polyPlate(pts: P2[], d: number, holes: THREE.Path[] = [], bevel = 0.015) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  s.holes.push(...holes);
  return extrudeZ(s, d, bevel, 8, 1);
}

/** Prsten / cev oko z ose. */
function ringZ(ro: number, ri: number, len: number, bevel = 0.03) {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, 0, Math.PI * 2, false);
  if (ri > 0) s.holes.push(circleHole(0, 0, ri));
  return extrudeZ(s, len, bevel, 64);
}

/** Segment prstena (krilca bajoneta, blok kontakata). */
function ringSeg(ro: number, ri: number, a0: number, a1: number, len: number, bevel = 0.02) {
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, a0, a1, false);
  s.absarc(0, 0, ri, a1, a0, true);
  s.closePath();
  return extrudeZ(s, len, bevel, 24, 2);
}

function rbox(w: number, h: number, d: number, r: number) {
  return new RoundedBoxGeometry(w, h, d, 5, r);
}

type Axis = "x" | "y" | "z";

function orient(g: THREE.BufferGeometry, axis: Axis) {
  if (axis === "z") g.rotateX(Math.PI / 2);
  if (axis === "x") g.rotateZ(Math.PI / 2);
  return g;
}

function cyl(r: number, len: number, axis: Axis = "y", seg = 40) {
  return orient(new THREE.CylinderGeometry(r, r, len, seg), axis);
}

/** Dugme sa zaobljenom ivicom (lathe profil). */
function buttonGeo(r: number, h: number, axis: Axis, dome = 0.03) {
  const e = Math.min(0.06, r * 0.3);
  const pts = [
    new THREE.Vector2(0, h / 2 + dome),
    new THREE.Vector2(r * 0.6, h / 2 + dome * 0.6),
    new THREE.Vector2(r - e, h / 2),
    new THREE.Vector2(r - e * 0.3, h / 2 - e * 0.3),
    new THREE.Vector2(r, h / 2 - e),
    new THREE.Vector2(r, -h / 2),
    new THREE.Vector2(0, -h / 2),
  ];
  return orient(new THREE.LatheGeometry(pts, 40), axis);
}

/** Narecani (rebrasti) cilindar - komandni tockici, poklopac bajoneta. */
function knurl(r: number, len: number, ribs: number, axis: Axis, depth = 0.035, capped = false) {
  const g = new THREE.CylinderGeometry(r, r, len, ribs * 2, 1, !capped);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const rad = Math.hypot(x, z);
    if (rad < r * 0.5) continue;
    const a = Math.atan2(z, x);
    const idx = Math.round(((a + Math.PI) / (Math.PI * 2)) * ribs * 2);
    const k = idx % 2 === 0 ? 1 + depth / r : 1 - depth / r;
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return orient(g, axis);
}

/** Ploca u obliku tlocrta gripa (poklopac komore baterije), ekstrudirana po y. */
function gripSlab(height: number, bevel = 0.08) {
  const s = new THREE.Shape(gripOutline().map((p) => new THREE.Vector2(p.x, -p.y)));
  const b = Math.min(bevel, height / 2.5);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: height - 2 * b,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 3,
  });
  g.translate(0, 0, -(height - 2 * b) / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}

/**
 * Loft: spaja niz zatvorenih preseka (isti broj tacaka) u glatku povrsinu.
 * UV: u = obim preseka (cm), v = rastojanje duz lofta (cm).
 */
function loft(sections: THREE.Vector3[][], caps: [boolean, boolean] = [true, true]) {
  const n = sections[0].length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let vAcc = 0;
  const cen = sections.map((sec) => sec.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / n));
  sections.forEach((sec, si) => {
    if (si > 0) vAcc += cen[si].distanceTo(cen[si - 1]);
    let u = 0;
    for (let i = 0; i <= n; i++) {
      const p = sec[i % n];
      if (i > 0) u += p.distanceTo(sec[i - 1]);
      pos.push(p.x, p.y, p.z);
      uv.push(u, vAcc);
    }
  });
  const ring = n + 1;
  for (let si = 0; si < sections.length - 1; si++)
    for (let i = 0; i < n; i++) {
      const a = si * ring + i;
      const b = a + 1;
      const c = a + ring;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const sideIdx = idx.length;
  // kapice (posebna temena, da ivica ostane ostra)
  [0, sections.length - 1].forEach((si, ci) => {
    if (!caps[ci]) return;
    const base = pos.length / 3;
    pos.push(cen[si].x, cen[si].y, cen[si].z);
    uv.push(0, 0);
    for (let i = 0; i < n; i++) {
      const p = sections[si][i];
      pos.push(p.x, p.y, p.z);
      uv.push(p.x - cen[si].x, p.y - cen[si].y + (p.z - cen[si].z));
    }
    for (let i = 0; i < n; i++) {
      const a = base + 1 + i;
      const b = base + 1 + ((i + 1) % n);
      if (ci === 0) idx.push(base, a, b);
      else idx.push(base, b, a);
    }
  });
  // orijentacija: zapremina mora biti pozitivna (normale ka spolja)
  let vol = 0;
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const C = new THREE.Vector3();
  for (let i = 0; i < sideIdx; i += 3) {
    A.fromArray(pos, idx[i] * 3);
    B.fromArray(pos, idx[i + 1] * 3);
    C.fromArray(pos, idx[i + 2] * 3);
    vol += A.dot(B.cross(C));
  }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // zagladi sav (prva i poslednja tacka svakog preseka su ista tacka)
  const nrm = g.attributes.normal;
  for (let si = 0; si < sections.length; si++) {
    const a = si * ring;
    const b = a + n;
    A.fromBufferAttribute(nrm, a).add(B.fromBufferAttribute(nrm, b)).normalize();
    nrm.setXYZ(a, A.x, A.y, A.z);
    nrm.setXYZ(b, A.x, A.y, A.z);
  }
  return g;
}

/** Tlocrt gripa (x, z), 72 tacke - po Nikonovom crtezu pogleda odozgo. */
function gripOutline(): THREE.Vector2[] {
  const s = new THREE.Shape();
  s.moveTo(-3.3, 1.9);
  s.lineTo(-7.0, 1.9);
  s.lineTo(-7.0, 2.9);
  s.bezierCurveTo(-7.0, 4.1, -6.7, 4.7, -5.85, 4.7);
  s.lineTo(-5.0, 4.7);
  s.bezierCurveTo(-4.2, 4.7, -3.8, 4.3, -3.75, 3.5);
  s.bezierCurveTo(-3.72, 2.8, -3.4, 2.5, -3.3, 1.9);
  const pts = s.getSpacedPoints(72);
  pts.pop();
  return pts;
}

/**
 * Vajani grip: preseci po visini [y, sirina, dubina].
 * `shrink` < 1 daje jezgro koje staje ispod gumene obloge.
 */
function gripLoft(levels: [number, number, number][], caps: [boolean, boolean] = [true, true], shrink = 1) {
  const base = gripOutline();
  const cx = -5.2;
  const cz = 3.2;
  return loft(
    levels.map(([y, sx, sz]) =>
      base.map((p) => {
        const x = -7.0 + (p.x + 7.0) * sx;
        const z = 1.9 + (p.y - 1.9) * sz;
        return new THREE.Vector3(cx + (x - cx) * shrink, y, cz + (z - cz) * shrink);
      }),
    ),
    caps,
  );
}

/** Presek kucista trazila: zaobljeni trapez (pogled spreda). */
function humpSection(z: number, wb: number, wt: number, h: number, r: number, y0 = 4.0): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const K = 8;
  const push = (x: number, y: number) => pts.push(new THREE.Vector3(x, y, z));
  for (let i = 0; i < K; i++) push(-wb + ((wb - wt) * i) / K, y0 + ((h - r - y0) * i) / K); // leva stranica
  for (let i = 0; i < K; i++) {
    const a = Math.PI - (i / K) * (Math.PI / 2);
    push(-wt + r + Math.cos(a) * r, h - r + Math.sin(a) * r);
  }
  for (let i = 0; i < K; i++) push(-wt + r + ((2 * wt - 2 * r) * i) / K, h); // vrh
  for (let i = 0; i < K; i++) {
    const a = Math.PI / 2 - (i / K) * (Math.PI / 2);
    push(wt - r + Math.cos(a) * r, h - r + Math.sin(a) * r);
  }
  for (let i = 0; i < K; i++) push(wt + ((wb - wt) * i) / K, h - r - ((h - r - y0) * i) / K); // desna stranica
  for (let i = 0; i < K; i++) push(wb - (2 * wb * i) / K, y0); // dno
  return pts;
}

/** Flex kabl: traka sirine `width` duz krive kroz zadate tacke. */
function flexGeo(pts: V3[], width: number, widthAxis: V3, seg = 28) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const w = new THREE.Vector3(...widthAxis).normalize().multiplyScalar(width / 2);
  const pos: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPoint(i / seg, p);
    pos.push(p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z);
    if (i < seg) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Proceduralne teksture                                               */
/* ------------------------------------------------------------------ */

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** Normal mapa iz visinske mape (Sobel, sa ponavljanjem po ivicama). */
function normalFromHeight(src: HTMLCanvasElement, strength: number, repeat: number) {
  const w = src.width;
  const h = src.height;
  const d = src.getContext("2d")!.getImageData(0, 0, w, h).data;
  const out = canvas(w, h);
  const octx = out.getContext("2d")!;
  const img = octx.createImageData(w, h);
  const H = (x: number, y: number) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = (-dx / l) * 127 + 128;
      img.data[i + 1] = (dy / l) * 127 + 128;
      img.data[i + 2] = (1 / l) * 127 + 128;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

/** Zrnasta "koza" gumenog gripa. */
function leatherNormal() {
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#6a6a6a";
  ctx.fillRect(0, 0, S, S);
  const r = rng(7);
  for (let i = 0; i < 2600; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 2.5 + r() * 4;
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        if (x + ox < -8 || x + ox > S + 8 || y + oy < -8 || y + oy > S + 8) continue;
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        g.addColorStop(0, "rgba(235,235,235,0.9)");
        g.addColorStop(1, "rgba(120,120,120,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  return normalFromHeight(c, 2.2, 0.75);
}

/** Fina tekstura farbanog magnezijuma. */
function paintNormal() {
  const S = 128;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  const r = rng(11);
  for (let i = 0; i < S * S; i++) {
    const v = 128 + (r() - 0.5) * 90;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return normalFromHeight(c, 0.55, 2.2);
}

/** Maticna ploca: vodovi, vije, pedovi i silkscreen. */
function pcbTexture(w: number, h: number) {
  const W = 1024;
  const Hh = Math.round((W * h) / w);
  const c = canvas(W, Hh);
  const ctx = c.getContext("2d")!;
  const r = rng(23);
  ctx.fillStyle = "#1c6a44";
  ctx.fillRect(0, 0, W, Hh);
  // bakarne povrsine ispod laka
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(40,${130 + r() * 30},${85 + r() * 20},0.35)`;
    ctx.fillRect(r() * W, r() * Hh, 30 + r() * 160, 20 + r() * 110);
  }
  // vodovi
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 260; i++) {
    ctx.strokeStyle = `rgba(70,${165 + r() * 40},${110 + r() * 30},${0.45 + r() * 0.3})`;
    let x = r() * W;
    let y = r() * Hh;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const n = 2 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const len = 20 + r() * 120;
      const dir = Math.floor(r() * 8);
      const dx = [1, 1, 0, -1, -1, -1, 0, 1][dir];
      const dy = [0, 1, 1, 1, 0, -1, -1, -1][dir];
      x += dx * len;
      y += dy * len;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // vije
  for (let i = 0; i < 900; i++) {
    const x = r() * W;
    const y = r() * Hh;
    ctx.fillStyle = r() > 0.5 ? "#c9b06a" : "#3d9a6c";
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0e3d27";
    ctx.beginPath();
    ctx.arc(x, y, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // zlatni test pedovi
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = "#d8bb6c";
    const s = 3 + r() * 4;
    ctx.fillRect(r() * W, r() * Hh, s, s);
  }
  // silkscreen
  ctx.strokeStyle = "rgba(235,240,235,0.75)";
  ctx.fillStyle = "rgba(235,240,235,0.8)";
  ctx.lineWidth = 1;
  ctx.font = "9px monospace";
  for (let i = 0; i < 90; i++) {
    const x = r() * W;
    const y = r() * Hh;
    ctx.strokeRect(x, y, 8 + r() * 26, 6 + r() * 18);
    if (r() > 0.6) ctx.fillText(["C", "R", "U", "L", "Q", "TP"][Math.floor(r() * 6)] + Math.floor(r() * 900 + 100), x, y - 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / w, 1 / h);
  t.offset.set(0.5, 0.5);
  t.anisotropy = 8;
  return t;
}

/** Ocitavanje gornjeg kontrolnog LCD-a. */
function topLcdTexture() {
  const c = canvas(512, 300);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#9aa39a";
  ctx.fillRect(0, 0, 512, 300);
  ctx.fillStyle = "#141815";
  ctx.textBaseline = "middle";
  ctx.font = "700 92px 'Courier New', monospace";
  ctx.fillText("1/250", 22, 70);
  ctx.font = "700 76px 'Courier New', monospace";
  ctx.fillText("F2.8", 300, 74);
  ctx.font = "700 52px 'Courier New', monospace";
  ctx.fillText("ISO 100", 22, 160);
  ctx.fillText("[1.2]k", 300, 160);
  ctx.font = "700 40px Arial, sans-serif";
  ctx.fillText("M", 24, 246);
  ctx.fillText("AF-C", 90, 246);
  ctx.fillText("RAW", 220, 246);
  ctx.strokeStyle = "#141815";
  ctx.lineWidth = 5;
  ctx.strokeRect(380, 226, 96, 40);
  ctx.fillRect(476, 236, 10, 20);
  ctx.fillRect(386, 232, 62, 28);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function textTexture(text: string, font: string, color: string, w: number, h: number) {
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + h * 0.04);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */

export function buildCamera(): CameraModel {
  const root = new THREE.Group();
  const parts: Part[] = [];

  const leatherN = leatherNormal();
  const paintN = paintNormal();
  const PCB_W = 12.6;
  const PCB_H = 7.2;
  const pcbMap = pcbTexture(PCB_W, PCB_H);

  const std = (color: number, roughness: number, metalness: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const M = {
    // farbana legura magnezijuma
    body: std(0x0c0d0e, 0.56, 0.3, { normalMap: paintN, normalScale: new THREE.Vector2(0.5, 0.5) }),
    // sirov liv sa unutrasnje strane
    cast: std(0x2f3135, 0.6, 0.7, { normalMap: paintN, normalScale: new THREE.Vector2(0.9, 0.9) }),
    rubber: std(0x090909, 0.78, 0.0, { normalMap: leatherN, normalScale: new THREE.Vector2(1, 1) }),
    plastic: std(0x0f1011, 0.62, 0.05),
    button: std(0x1a1b1d, 0.4, 0.15),
    metalDark: std(0x2c2e32, 0.4, 0.85),
    chrome: std(0xdfe1e5, 0.16, 1.0),
    steel: std(0xb4b7bc, 0.34, 0.95),
    tin: std(0xc4c6c9, 0.42, 0.9),
    copper: std(0xb9713a, 0.32, 1.0),
    gold: std(0xdcb45c, 0.28, 1.0),
    flex: std(0xc9722a, 0.42, 0.25, { side: THREE.DoubleSide }),
    pcb: std(0xffffff, 0.5, 0.15, { map: pcbMap }),
    chip: std(0x0c0c0d, 0.32, 0.25),
    pad: std(0xe9e9e4, 0.9, 0.0),
    conn: std(0xd8cfb8, 0.6, 0.0),
    screen: std(0x0a0c10, 0.1, 0.45),
    red: std(0xd3121c, 0.38, 0.2),
    battery: std(0x26282c, 0.58, 0.1),
    cardCf: std(0x15161a, 0.38, 0.55),
    cardSd: std(0x1b3c8c, 0.5, 0.1),
    white: std(0xe8e8e8, 0.6, 0.0),
    smd: std(0xffffff, 0.5, 0.2),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x1a2a3a,
      roughness: 0.03,
      metalness: 0.2,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      clearcoat: 1,
      envMapIntensity: 1.6,
    }),
    sensor: new THREE.MeshPhysicalMaterial({
      color: 0x16233a,
      roughness: 0.1,
      metalness: 0.95,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessRange: [180, 620],
    }),
  };

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);

  const decal = (text: string, w: number, h: number, font: string, color: string, tw = 256, th = 96) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: textTexture(text, font, color, tw, th), transparent: true, depthWrite: false }),
    );

  // Atlas sitnih natpisa: jedna tekstura i jedan materijal za sve oznake dugmadi
  const ATLAS = 1024;
  const CW = 256;
  const CH = 64;
  const atlasCanvas = canvas(ATLAS, ATLAS);
  const actx = atlasCanvas.getContext("2d")!;
  const atlasTex = new THREE.CanvasTexture(atlasCanvas);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 8;
  const atlasMat = new THREE.MeshBasicMaterial({ map: atlasTex, transparent: true, depthWrite: false });
  let atlasN = 0;
  /** Natpis visine celije h (sirina 4h). */
  const legend = (text: string, h: number, color = "#c4c6ca", weight = 600) => {
    const col = atlasN % 4;
    const row = Math.floor(atlasN / 4);
    atlasN++;
    actx.font = `${weight} 44px Arial, Helvetica, sans-serif`;
    actx.fillStyle = color;
    actx.textAlign = "center";
    actx.textBaseline = "middle";
    actx.fillText(text, col * CW + CW / 2, row * CH + CH / 2 + 2, CW - 8);
    const g = new THREE.PlaneGeometry(h * 4, h);
    const u0 = (col * CW) / ATLAS;
    const u1 = ((col + 1) * CW) / ATLAS;
    const v1 = 1 - (row * CH) / ATLAS;
    const v0 = 1 - ((row + 1) * CH) / ATLAS;
    const uv = g.attributes.uv;
    uv.setXY(0, u0, v1);
    uv.setXY(1, u1, v1);
    uv.setXY(2, u0, v0);
    uv.setXY(3, u1, v0);
    return new THREE.Mesh(g, atlasMat);
  };

  function part(id: string, pivot: V3, offset: V3, delay: number, label?: string, rot?: V3) {
    const group = new THREE.Group();
    group.name = id;
    group.position.set(...pivot);
    root.add(group);
    parts.push({
      id,
      label,
      group,
      pivot: new THREE.Vector3(...pivot),
      offset: new THREE.Vector3(...offset),
      rot,
      delay,
    });
    return (m: THREE.Object3D, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      m.position.set(x - pivot[0], y - pivot[1], z - pivot[2]);
      m.rotation.set(rx, ry, rz);
      group.add(m);
      return m;
    };
  }
  type Add = ReturnType<typeof part>;

  // Krstasti sraf (glava ka -z ili ka -y)
  const screwHead = cyl(0.13, 0.05, "z", 16);
  const screwSlot = new THREE.BoxGeometry(0.16, 0.035, 0.02);
  const screwZ = (add: Add, x: number, y: number, z: number, dir: 1 | -1 = -1) => {
    add(mesh(screwHead, M.steel), x, y, z);
    add(mesh(screwSlot, M.chip), x, y, z + dir * 0.02);
    add(mesh(screwSlot, M.chip), x, y, z + dir * 0.02, 0, 0, Math.PI / 2);
  };

  // FPC konektor
  const connBody = new THREE.BoxGeometry(1, 1, 1);
  const fpc = (add: Add, x: number, y: number, z: number, w: number, h: number) => {
    const b = mesh(connBody, M.conn);
    b.scale.set(w, h, 0.09);
    add(b, x, y, z);
    const l = mesh(connBody, M.chip);
    const horiz = w > h;
    l.scale.set(horiz ? w * 0.96 : w * 0.4, horiz ? h * 0.4 : h * 0.96, 0.1);
    add(l, x + (horiz ? 0 : w * 0.25), y + (horiz ? h * 0.25 : 0), z);
  };

  /* ================= PREDNJA STRANA ================= */

  const W = 14.0; // sirina tela bez usica za kais (139,5 mm)
  const WH = 8.65; // visina zidova: y od -4.65 do 4.0
  const WCY = -0.325;
  const rubberSkin = M.rubber.clone();
  rubberSkin.side = THREE.DoubleSide;

  // Preseci gripa po visini: [y, sirina, dubina]
  const GRIP_RUBBER: [number, number, number][] = [
    [-4.66, 0.985, 0.9], [-4.45, 1.0, 0.96], [-3.6, 1.0, 0.99], [-1.5, 1.0, 1.0], [0.6, 1.0, 1.0],
    [1.4, 1.0, 0.97], [1.85, 1.0, 0.93], [2.05, 1.0, 0.9],
  ];
  const GRIP_HEAD: [number, number, number][] = [
    [2.0, 1.0, 0.9], [2.15, 1.08, 0.97], [2.4, 1.17, 1.03], [3.3, 1.19, 1.035], [3.9, 1.19, 1.03],
    [4.1, 1.17, 1.0], [4.2, 1.12, 0.95],
  ];

  {
    // Poklopac bajoneta BF-N1
    const add = part("cap", [AX, AY, 2.8], [0, 0, 15], 0.0, "Poklopac bajoneta BF-N1", [0, 0, 0.6]);
    add(mesh(cyl(3.38, 0.62, "z", 72), M.plastic), AX, AY, 2.79);
    add(mesh(knurl(3.44, 0.45, 60, "z", 0.04), M.plastic), AX, AY, 2.75);
    add(mesh(ringZ(3.1, 2.7, 0.06, 0.02), M.button), AX, AY, 3.11);
    add(decal("Nikon", 2.2, 0.7, "italic 900 120px Arial, Helvetica, sans-serif", "#3a3b3e", 512, 160), AX, AY, 3.11);
  }
  {
    const add = part("mountScrews", [AX, AY, 2.4], [0, 0, 12.8], 0.03, "Šrafovi bajoneta ×4");
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const x = AX + Math.cos(a) * 3.04;
      const y = AY + Math.sin(a) * 3.04;
      add(mesh(cyl(0.11, 0.05, "z", 16), M.metalDark), x, y, 2.46);
      add(mesh(cyl(0.055, 0.55, "z", 10), M.metalDark), x, y, 2.17);
    }
  }
  {
    // Bajonet (hromirani mesing) sa 4 krilca
    const add = part("mount", [AX, AY, 2.27], [0, 0, 10.6], 0.06, "Nikon Z bajonet · ⌀55 mm, 16 mm");
    add(mesh(ringZ(3.3, 2.76, 0.36, 0.05), M.chrome), AX, AY, 2.27);
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * Math.PI * 2 + 0.25;
      add(mesh(ringSeg(2.78, 2.58, a0, a0 + 0.85, 0.14), M.chrome), AX, AY, 2.35);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      add(mesh(cyl(0.13, 0.02, "z", 16), M.chip), AX + Math.cos(a) * 3.04, AY + Math.sin(a) * 3.04, 2.445);
    }
  }
  {
    // Podloske za kalibraciju naleganja
    const add = part("shim", [AX, AY, 2.05], [0, 0, 8.2], 0.1, "Podloške bajoneta (shim)");
    add(mesh(ringZ(3.26, 2.8, 0.03, 0), M.steel), AX, AY, 2.07);
    add(mesh(ringZ(3.22, 2.84, 0.03, 0), M.copper), AX, AY, 2.03);
  }
  {
    // Gumena obloga gripa (skida se sa jezgra gripa)
    const add = part("gripRubber", [-5.2, -1.3, 3.3], [-2.0, 0, 9], 0.14, "Gumena obloga gripa");
    add(mesh(gripLoft(GRIP_RUBBER, [false, false]), rubberSkin));
  }
  {
    const add = part("sideRubber", [6.25, -1.0, 2.04], [1.6, 0, 7.6], 0.16, "Bočna guma prednjice");
    add(mesh(plate(1.4, 6.2, 0.08, 0.45, [circleHole(-0.05, 2.75, 0.6), circleHole(-0.05, -1.7, 0.52)], 0.03), M.rubber), 6.25, -1.0, 2.04);
  }
  {
    const add = part("tenPin", [6.1, 2.85, 2.2], [1.6, 1.6, 8.2], 0.12, "Poklopac desetopinskog priključka");
    add(mesh(rbox(1.7, 1.05, 0.5, 0.2), M.rubber), 6.1, 2.85, 2.2);
  }
  {
    const add = part("subDial", [-4.75, 2.5, 4.45], [-0.6, 1.2, 11.5], 0.1, "Pod-komandni točkić");
    add(mesh(knurl(0.5, 2.2, 40, "x", 0.03, true), M.button), -4.75, 2.5, 4.45);
    add(mesh(cyl(0.1, 2.5, "x", 12), M.steel), -4.75, 2.5, 4.45);
  }
  {
    const add = part("shutter", [-4.6, 4.3, 3.6], [0, 4.2, 6.6], 0.12, "Okidač sa ON/OFF prstenom", [0.2, 0, 0]);
    add(mesh(cyl(1.05, 0.3, "y", 56), M.metalDark), -4.6, 4.3, 3.6);
    add(mesh(rbox(0.38, 0.16, 0.5, 0.05), M.metalDark), -3.5, 4.33, 3.6);
    add(mesh(ringZ(0.7, 0.56, 0.1, 0.02).rotateX(Math.PI / 2), M.chip), -4.6, 4.47, 3.6);
    add(mesh(buttonGeo(0.53, 0.22, "y", 0.05), M.chrome), -4.6, 4.52, 3.6);
    add(mesh(cyl(0.2, 0.5, "y", 16), M.steel), -4.6, 3.95, 3.6);
  }
  {
    // Prednje kuciste sa jezgrom gripa
    const add = part("front", [-0.5, -0.3, 1.0], [0, 0, 5], 0.2, "Prednje kućište sa gripom");
    add(mesh(plate(W, WH, 0.5, 0.95, [circleHole(AX, AY - WCY, 3.02)], 0.16), M.body), 0, WCY, 1.75);
    // uzdignut prsten oko bajoneta
    add(mesh(ringZ(3.85, 3.32, 0.5, 0.13), M.body), AX, AY, 1.96);
    add(mesh(plate(W, WH, 3.0, 0.95, [rectHole(0, 0, W - 0.8, WH - 0.75, 0.6)], 0.05), M.body), 0, WCY, 0);
    // unutrasnja strana prednjeg zida (sirov liv) i rebra
    add(mesh(plate(W - 0.9, WH - 0.85, 0.04, 0.4, [circleHole(AX, AY - WCY, 3.02)], 0), M.cast), 0, WCY, 1.49);
    for (const x of [-3.0, 5.7]) add(mesh(new THREE.BoxGeometry(0.12, 7.6, 0.3), M.cast), x, WCY, 1.33);
    // grlo bajoneta + blok kontakata
    add(mesh(ringZ(2.78, 2.62, 0.55, 0.01), M.chip), AX, AY, 1.725);
    add(mesh(ringSeg(2.62, 2.34, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55, 0.4), M.plastic), AX, AY, 1.75);
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + (i - 5) * 0.09;
      add(mesh(new THREE.BoxGeometry(0.09, 0.14, 0.12), M.gold), AX + Math.cos(a) * 2.42, AY + Math.sin(a) * 2.42, 1.96, 0, 0, a + Math.PI / 2);
    }
    // oznaka za postavljanje objektiva
    add(mesh(new THREE.SphereGeometry(0.09, 16, 10), M.white), AX + 2.35, AY + 2.75, 2.2);
    // jezgro gripa + glava gripa sa komandama
    add(mesh(gripLoft(GRIP_RUBBER, [true, false], 0.955), M.body));
    add(mesh(gripLoft(GRIP_HEAD), M.body));
    // komora baterije (vidljiva sa donje strane)
    add(mesh(rbox(2.3, 0.1, 2.5, 0.04), M.chip), -5.2, -4.62, 3.3);
    // crveni Nikon detalj ispod glave gripa
    add(mesh(rbox(1.1, 0.07, 0.1, 0.03), M.red), -6.45, 2.03, 4.05, 0, 0.95, 0);
    // Fn1 / Fn2
    add(mesh(buttonGeo(0.3, 0.22, "z"), M.button), -2.85, 0.2, 2.06);
    add(mesh(buttonGeo(0.3, 0.22, "z"), M.button), -2.85, -1.3, 2.06);
    add(legend("Fn1", 0.24), -2.85, 0.63, 2.012);
    add(legend("Fn2", 0.24), -2.85, -0.87, 2.012);
    // dugme za otpustanje objektiva i dugme rezima fokusa
    add(mesh(ringZ(0.6, 0.5, 0.14, 0.02), M.body), 6.2, 1.75, 2.05);
    add(mesh(buttonGeo(0.49, 0.36, "z"), M.button), 6.2, 1.75, 2.14);
    add(mesh(ringZ(0.52, 0.42, 0.12, 0.02), M.body), 6.2, -2.7, 2.04);
    add(mesh(buttonGeo(0.41, 0.24, "z"), M.button), 6.2, -2.7, 2.1);
    // AF pomocna lampa
    add(mesh(ringZ(0.3, 0.24, 0.06, 0.01), M.plastic), -2.1, 3.59, 2.02);
    add(mesh(cyl(0.24, 0.05, "z"), M.glass), -2.1, 3.59, 2.02);
    // desetopinski prikljucak (ispod poklopca)
    add(mesh(cyl(0.42, 0.16, "z", 24), M.metalDark), 6.1, 2.85, 2.03);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      add(mesh(cyl(0.035, 0.04, "z", 8), M.gold), 6.1 + Math.cos(a) * 0.25, 2.85 + Math.sin(a) * 0.25, 2.12);
    }
    // snimanje videa / ISO / korekcija ekspozicije (na glavi gripa)
    add(mesh(buttonGeo(0.4, 0.16, "y"), M.button), -3.44, 4.24, 2.46);
    add(mesh(cyl(0.16, 0.02, "y", 20), M.red), -3.44, 4.345, 2.46);
    add(mesh(buttonGeo(0.33, 0.16, "y"), M.button), -4.55, 4.24, 2.13);
    add(legend("ISO", 0.2, "#d8dade", 700), -4.55, 4.345, 2.13, -Math.PI / 2, 0, Math.PI);
    add(mesh(buttonGeo(0.33, 0.16, "y"), M.button), -5.62, 4.24, 2.01);
    add(legend("+/−", 0.2, "#d8dade", 700), -5.62, 4.345, 2.01, -Math.PI / 2, 0, Math.PI);
    // usice za kais
    for (const sx of [-1, 1] as const) {
      add(mesh(rbox(0.2, 0.6, 0.5, 0.05), M.metalDark), sx * 7.04, 3.5, 0.4);
      add(mesh(new THREE.TorusGeometry(0.3, 0.045, 12, 3), M.metalDark), sx * 7.2, 3.2, 0.4, 0, Math.PI / 2, Math.PI / 2);
    }
    // amblem
    add(decal("Z", 0.7, 0.62, "italic 900 120px Arial, Helvetica, sans-serif", "#d2d4d8", 160, 140), 5.3, 3.72, 2.012);
  }

  /* ================= UNUTRASNJOST ================= */

  {
    // Sklop zastitne zavese senzora (Z 8 nema mehanicki zatvarac)
    const zs = 1.25;
    const add = part("shield", [AX, AY, zs], [0, 0, -1.0], 0.46, "Zaštitna zavesa senzora");
    add(mesh(plate(7.3, 5.9, 0.3, 0.3, [rectHole(0, 0, 4.3, 3.0, 0.08)], 0.03), M.metalDark), AX, AY, zs);
    for (let i = 0; i < 3; i++) add(mesh(new THREE.BoxGeometry(4.5, 1.12, 0.025), M.chip), AX, AY - 1.0 + i * 1.0, zs - 0.03 + i * 0.03);
    // pogon zavese
    add(mesh(cyl(0.34, 1.0, "y", 24), M.tin), AX + 3.1, AY - 1.4, zs - 0.2);
    add(mesh(cyl(0.42, 0.08, "z", 24), M.copper), AX + 3.1, AY + 0.3, zs - 0.15);
    add(mesh(cyl(0.26, 0.08, "z", 24), M.white), AX + 3.05, AY + 1.0, zs - 0.15);
    add(mesh(flexGeo([[AX - 2.9, AY + 1.6, zs - 0.17], [AX - 3.3, AY + 2.4, zs - 0.25], [AX - 3.2, AY + 3.1, zs - 0.55]], 0.6, [1, 0, 0]), M.flex));
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) screwZ(add, AX + sx * 3.35, AY + sy * 2.65, zs - 0.16);
  }
  {
    // Senzor slike + VR (IBIS) jedinica; ravan senzora je 16 mm iza bajoneta
    const d = 0.45;
    const add = part("sensor", [AX, AY, 0.2 + d], [0, 0, -5], 0.42, "Senzor 45,7 MP stacked CMOS + VR jedinica");
    // nepokretni ram
    add(mesh(plate(7.0, 5.8, 0.24, 0.35, [rectHole(0, 0, 5.0, 3.8, 0.2)], 0.03), M.metalDark), AX, AY, 0.02 + d);
    // pokretna platforma
    add(mesh(plate(4.8, 3.6, 0.2, 0.15, [], 0.02), M.tin), AX, AY, 0.14 + d);
    // keramicko kuciste senzora, aktivna povrsina, zastitno staklo
    add(mesh(plate(4.3, 3.1, 0.14, 0.06, [], 0.02), M.chip), AX, AY, 0.3 + d);
    add(mesh(plate(3.9, 2.7, 0.02, 0.02, [rectHole(0, 0, 3.62, 2.42, 0.01)], 0), M.gold), AX, AY, 0.375 + d);
    add(mesh(new THREE.BoxGeometry(3.59, 2.39, 0.02), M.sensor), AX, AY, 0.378 + d);
    add(mesh(new THREE.BoxGeometry(4.0, 2.8, 0.05), M.glass), AX, AY, 0.43 + d);
    // kalemovi i magneti stabilizacije
    const coil = plate(1.3, 0.7, 0.1, 0.3, [rectHole(0, 0, 0.7, 0.16, 0.08)], 0.02);
    const spots: [number, number, number][] = [[-2.95, 0.9, Math.PI / 2], [-2.95, -0.9, Math.PI / 2], [2.95, 0, Math.PI / 2], [0, -2.35, 0]];
    for (const [x, y, r] of spots) {
      add(mesh(rbox(1.5, 0.9, 0.12, 0.04), M.chip), AX + x, AY + y, 0.1 + d, 0, 0, r);
      add(mesh(coil, M.copper), AX + x, AY + y, 0.2 + d, 0, 0, r);
    }
    // opruge za podesavanje ravni senzora
    for (const [x, y] of [[-3.2, 2.55], [3.2, 2.55], [0.4, -2.7]] as const) {
      add(mesh(cyl(0.16, 0.34, "z", 16), M.gold), AX + x, AY + y, 0.2 + d);
      screwZ(add, AX + x, AY + y, -0.11 + d);
    }
    // tri flex kabla ka maticnoj ploci
    add(mesh(flexGeo([[AX - 1.2, AY + 1.8, 0.1 + d], [AX - 1.2, AY + 2.7, 0.2], [AX - 1.2, AY + 3.2, -0.4]], 1.5, [1, 0, 0]), M.flex));
    add(mesh(flexGeo([[AX + 1.4, AY + 1.8, 0.1 + d], [AX + 1.4, AY + 2.6, 0.15], [AX + 1.4, AY + 3.0, -0.4]], 1.1, [1, 0, 0]), M.flex));
    add(mesh(flexGeo([[AX + 2.4, AY - 0.2, d], [AX + 3.6, AY - 0.4, 0.1], [AX + 4.2, AY - 0.4, -0.4]], 0.9, [0, 1, 0]), M.flex));
  }
  {
    // Noseca ploca elektronike (odvodi toplotu sa procesora)
    const add = part("frame", [0, -0.4, -0.5], [0, 0, -9], 0.34, "Noseća ploča sa termo-podlogom");
    const pts: P2[] = [
      [-6.2, -3.5], [-2.0, -3.5], [-2.0, -3.1], [1.5, -3.1], [1.5, -3.5], [5.4, -3.5], [5.4, 0.4],
      [5.0, 0.4], [5.0, 1.6], [5.4, 1.6], [5.4, 3.5], [3.4, 3.5], [3.4, 2.8], [-1.4, 2.8], [-1.4, 3.5],
      [-4.4, 3.5], [-4.4, 2.3], [-6.2, 2.3],
    ];
    const holes = [rectHole(-4.6, -0.6, 1.6, 2.6, 0.15), rectHole(3.8, -1.9, 1.3, 0.9, 0.1), circleHole(2.2, 1.9, 0.3), circleHole(-1.6, -2.3, 0.25)];
    add(mesh(polyPlate(pts, 0.09, holes), M.tin), 0, -0.4, -0.5);
    // zadnja strana: termo-podloga i ojacanja
    add(mesh(rbox(1.7, 1.7, 0.1, 0.03), M.pad), 1.6, -0.5, -0.59);
    add(mesh(plate(4.6, 2.2, 0.05, 0.2, [], 0.02), M.tin), 1.4, -0.5, -0.56);
    // savijene ivice
    add(mesh(new THREE.BoxGeometry(11.5, 0.08, 0.45), M.tin), -0.4, -3.86, -0.3);
    add(mesh(new THREE.BoxGeometry(0.08, 3.6, 0.45), M.tin), 5.36, -1.9, -0.3);
    // flex kablovi koji prelaze preko ploce
    add(mesh(flexGeo([[-0.3, 2.4, -0.44], [-0.3, 1.0, -0.42], [-0.9, -0.6, -0.42], [-0.9, -1.9, -0.44]], 1.3, [1, 0, 0]), M.flex));
    add(mesh(flexGeo([[4.2, 2.9, -0.44], [3.9, 1.6, -0.42], [4.1, 0.2, -0.44]], 0.8, [1, 0, 0]), M.flex));
  }
  {
    const add = part("frameScrews", [0, -0.6, -0.6], [0, 0, -10.6], 0.31, "Šrafovi noseće ploče ×5");
    for (const [x, y] of [[-5.8, -3.1], [5.0, -3.1], [-5.8, 1.9], [5.0, 3.1], [0.2, -2.7]] as const) {
      screwZ(add, x, y - 0.4, -0.57);
      add(mesh(cyl(0.05, 0.4, "z", 8), M.steel), x, y - 0.4, -0.37);
    }
  }
  {
    // Maticna ploca (prikljucci su zalemljeni direktno na nju)
    const add = part("pcb", [0, -0.4, -0.9], [0, 0, -13], 0.26, "Matična ploča · EXPEED 7, ležišta kartica, priključci");
    const hw = PCB_W / 2;
    const hh = PCB_H / 2;
    const pts: P2[] = [
      [-hw, -hh], [hw, -hh], [hw, hh], [2.9, hh], [2.9, 2.9], [-1.1, 2.9], [-1.1, hh], [-hw, hh],
    ];
    add(mesh(polyPlate(pts, 0.12, [circleHole(-5.9, -3.2, 0.14), circleHole(5.9, -3.2, 0.14), circleHole(-5.9, 3.2, 0.14)], 0.01), M.pcb), 0, -0.4, -0.9);
    const zb = -0.96; // zadnja strana (ka RF stitu)
    const zf = -0.84; // prednja strana (ka nosecoj ploci)
    const Y = -0.4;
    // procesor i memorija sa termo-podlogama
    const big: [number, number, number, number][] = [
      [2.0, 0.2, 1.9, 1.9], // EXPEED 7
      [0.1, 0.9, 1.2, 1.0], // DRAM
      [0.1, -0.4, 1.2, 1.0], // DRAM
    ];
    for (const [x, y, w, h] of big) {
      add(mesh(new THREE.BoxGeometry(w, h, 0.09), M.chip), x, Y + y, zb - 0.045);
      add(mesh(rbox(w - 0.25, h - 0.2, 0.07, 0.02), M.pad), x, Y + y, zb - 0.12);
    }
    // dvostruko leziste kartica (CFexpress B / XQD + SD)
    add(mesh(rbox(3.5, 4.3, 0.5, 0.05), M.tin), -4.45, Y - 0.2, zb - 0.25);
    add(mesh(new THREE.BoxGeometry(0.06, 3.0, 0.4), M.chip), -6.2, Y + 0.55, zb - 0.26);
    add(mesh(new THREE.BoxGeometry(0.06, 2.5, 0.22), M.chip), -6.2, Y - 1.3, zb - 0.16);
    add(mesh(plate(2.6, 3.2, 0.03, 0.15, [], 0.01), M.steel), -4.3, Y - 0.2, zb - 0.51);
    // prikljucci na levoj ivici: mikrofon, slusalice, HDMI, USB-C (podaci), USB-C (napajanje)
    for (const y of [3.0, 2.3]) {
      add(mesh(cyl(0.3, 0.9, "x", 24), M.chip), 6.15, y, -0.52);
      add(mesh(ringZ(0.3, 0.18, 0.05, 0.01).rotateY(Math.PI / 2), M.gold), 6.62, y, -0.52);
    }
    add(mesh(rbox(0.95, 1.45, 0.5, 0.07), M.steel), 6.15, 1.2, -0.58);
    add(mesh(rbox(0.06, 1.2, 0.28, 0.02), M.chip), 6.63, 1.2, -0.58);
    for (const y of [-0.1, -1.2]) {
      add(mesh(rbox(0.8, 0.9, 0.32, 0.14), M.steel), 6.2, y, -0.9);
      add(mesh(rbox(0.06, 0.68, 0.16, 0.06), M.chip), 6.61, y, -0.9);
    }
    // FPC konektori (zadnja strana)
    const rear: [number, number, number, number][] = [
      [-1.6, 3.2, 1.3, 0.24], [-3.6, 3.2, 1.0, 0.24], [4.1, 3.2, 1.2, 0.24], [4.9, 0.4, 0.24, 1.1],
      [4.9, -1.4, 0.24, 1.3], [3.9, -3.2, 1.6, 0.24], [1.4, -3.2, 1.2, 0.24], [-1.4, -3.2, 1.6, 0.24], [-2.2, 1.6, 0.24, 1.0],
    ];
    for (const [x, y, w, h] of rear) fpc(add, x, Y + y, zb - 0.045, w, h);
    const front: [number, number, number, number][] = [
      [-0.3, 2.4, 1.5, 0.24], [3.4, 2.3, 1.3, 0.24], [4.6, 0.0, 0.24, 1.1], [-0.9, -2.3, 1.5, 0.24], [-4.4, 2.6, 1.6, 0.24],
    ];
    for (const [x, y, w, h] of front) fpc(add, x, Y + y, zf + 0.045, w, h);

    // SMD komponente - jedan InstancedMesh za obe strane ploce
    const N = 620;
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.smd, N);
    const r = rng(42);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const col = new THREE.Color();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const portZone: [number, number, number, number] = [6.0, 1.3, 1.4, 5.4];
    const blockedRear: [number, number, number, number][] = [...big, [-4.45, -0.2, 3.9, 4.7], portZone, ...rear];
    const blockedFront: [number, number, number, number][] = [portZone, ...front];
    const inside = (x: number, y: number, list: [number, number, number, number][]) =>
      list.some(([cx, cy, w, h]) => Math.abs(x - cx) < w / 2 + 0.12 && Math.abs(y - cy) < h / 2 + 0.12);
    const onBoard = (x: number, y: number) => !(y > 2.7 && x > -1.3 && x < 3.1);
    // [w, h, d, boja]
    const kinds: [number, number, number, number][] = [
      [0.1, 0.05, 0.05, 0xb49566], // keramicki kondenzator
      [0.1, 0.05, 0.05, 0xb49566],
      [0.1, 0.05, 0.035, 0x161616], // otpornik
      [0.16, 0.08, 0.07, 0x9a7b4a],
      [0.26, 0.26, 0.14, 0x4a4c50], // kalem
      [0.34, 0.18, 0.12, 0xc9a23a], // tantal
      [0.4, 0.4, 0.07, 0x101011], // IC
      [0.65, 0.65, 0.08, 0x0e0e0f], // IC
      [0.5, 0.3, 0.07, 0x121213],
    ];
    let n = 0;
    let guard = 0;
    while (n < N && guard++ < 20000) {
      const rearSide = n % 5 !== 0; // vecina na zadnjoj strani, deo na prednjoj
      const x = (r() - 0.5) * (PCB_W - 0.6);
      const y = (r() - 0.5) * (PCB_H - 0.6);
      if (!onBoard(x, y)) continue;
      if (inside(x, y, rearSide ? blockedRear : blockedFront)) continue;
      const k = kinds[Math.floor(Math.pow(r(), 1.6) * kinds.length)];
      q.setFromAxisAngle(zAxis, r() > 0.5 ? Math.PI / 2 : 0);
      s.set(k[0], k[1], k[2]);
      p.set(x, y, rearSide ? -0.06 - k[2] / 2 : 0.06 + k[2] / 2);
      m4.compose(p, q, s);
      inst.setMatrixAt(n, m4);
      inst.setColorAt(n, col.setHex(k[3]));
      n++;
    }
    inst.count = n;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    add(inst, 0, Y, -0.9);
    // dugmasta baterija sata
    add(mesh(cyl(0.34, 0.12, "z", 24), M.steel), 4.3, Y + 2.2, zb - 0.06);
  }
  {
    // RF stit (stampani lim) - pokriva procesorski deo ploce
    const add = part("rf", [1.4, -0.3, -1.25], [0, 0, -16.5], 0.18, "RF štit");
    const pts: P2[] = [
      [-4.3, -3.2], [-1.2, -3.2], [-1.2, -2.6], [1.2, -2.6], [1.2, -3.2], [3.6, -3.2], [3.6, -0.6], [3.2, -0.6],
      [3.2, 0.6], [3.6, 0.6], [3.6, 2.4], [2.6, 2.4], [2.6, 3.2], [-0.4, 3.2], [-0.4, 2.5], [-4.3, 2.5], [-4.3, 0.8],
      [-3.7, 0.8], [-3.7, -0.9], [-4.3, -0.9],
    ];
    add(mesh(polyPlate(pts, 0.06, [circleHole(-3.2, 1.9, 0.18), circleHole(2.8, -2.6, 0.18), rectHole(-2.6, -2.2, 0.9, 0.3, 0.1)]), M.tin), 2.0, -0.3, -1.25);
    // utisnuta polja
    add(mesh(plate(2.6, 2.3, 0.07, 0.2, [], 0.03), M.tin), 2.2, -0.2, -1.3);
    add(mesh(plate(1.8, 1.5, 0.07, 0.2, [], 0.03), M.tin), -0.3, 0.6, -1.3);
    add(mesh(plate(2.2, 0.9, 0.07, 0.2, [], 0.03), M.tin), -0.1, -1.5, -1.3);
    add(mesh(plate(1.3, 1.2, 0.07, 0.2, [], 0.03), M.tin), 4.5, 1.2, -1.3);
  }
  {
    const add = part("rfScrews", [1.6, -0.6, -1.3], [0, 0, -18.2], 0.15, "Šrafovi RF štita ×5");
    for (const [x, y] of [[-1.9, -3.2], [5.2, -3.2], [-1.9, 1.9], [5.2, 1.8], [3.3, 2.6]] as const) {
      screwZ(add, x, y, -1.31);
      add(mesh(cyl(0.05, 0.35, "z", 8), M.steel), x, y, -1.12);
    }
  }

  /* ================= ZADNJA STRANA ================= */

  {
    const add = part("rear", [0, WCY, -2.0], [0, 0, -21], 0.1, "Zadnji poklopac sa komandama");
    add(mesh(plate(W, WH, 1.0, 0.95, [], 0.16), M.body), 0, WCY, -2.0);
    // unutrasnja strana: sirov liv, flex stampa tastera
    add(mesh(plate(W - 1.0, WH - 0.95, 0.03, 0.4, [], 0), M.cast), 0, WCY, -1.49);
    add(mesh(plate(2.2, 3.4, 0.02, 0.3, [], 0), M.flex), -4.3, -0.6, -1.47);
    add(mesh(flexGeo([[-3.2, 1.2, -1.46], [-1.4, 1.6, -1.42], [0.4, 1.2, -1.3], [0.6, 0.2, -1.15]], 1.0, [0, 1, 0.2]), M.flex));
    const zb = -2.56;
    const btn = (x: number, y: number, r = 0.37) => add(mesh(buttonGeo(r, 0.18, "z"), M.button), x, y, zb, Math.PI, 0, 0);
    const leg = (t: string, x: number, y: number, h = 0.24) => add(legend(t, h), x, y, -2.512, 0, Math.PI, 0);
    const face = (t: string, x: number, y: number, h = 0.22) => add(legend(t, h, "#d8dade", 700), x, y, -2.69, 0, Math.PI, 0);
    // gore levo: zastita (Fn3) i brisanje; ispod okulara: dugme za skidanje okulara
    btn(5.82, 3.17);
    leg("Fn3", 5.82, 2.68);
    btn(4.62, 3.17);
    btn(3.17, 3.0, 0.27);
    // DISP sa biracem foto/video
    add(mesh(ringZ(0.64, 0.4, 0.14, 0.03), M.metalDark), -1.68, 3.26, zb);
    add(mesh(rbox(0.24, 0.36, 0.14, 0.05), M.metalDark), -2.3, 3.0, zb);
    btn(-1.68, 3.26, 0.36);
    face("DISP", -1.68, 3.26, 0.17);
    // AF-ON, sub-selektor, i, lampica pristupa kartici
    btn(-3.68, 3.17, 0.39);
    face("AF-ON", -3.68, 3.17, 0.15);
    add(mesh(ringZ(0.6, 0.4, 0.08, 0.02), M.body), -3.68, 1.61, zb + 0.04);
    add(mesh(knurl(0.38, 0.34, 14, "z", 0.02, true), M.metalDark), -3.68, 1.61, zb - 0.08);
    btn(-3.56, 0.3, 0.39);
    face("i", -3.56, 0.3, 0.3);
    add(mesh(cyl(0.09, 0.04, "z", 12), M.glass), -4.41, 0.27, -2.51);
    // multi-selektor + OK
    add(mesh(ringZ(0.9, 0.42, 0.16, 0.05), M.button), -4.14, -1.11, zb);
    add(mesh(ringZ(1.0, 0.92, 0.08, 0.02), M.body), -4.14, -1.11, zb + 0.05);
    btn(-4.14, -1.11, 0.36);
    face("OK", -4.14, -1.11);
    // uvecanje, MENU, umanjenje, reprodukcija
    btn(-3.56, -2.49, 0.39);
    face("⊕", -3.56, -2.49, 0.3);
    btn(-4.81, -2.58, 0.35);
    face("MENU", -4.81, -2.58, 0.14);
    btn(-3.56, -3.61, 0.39);
    face("⊖", -3.56, -3.61, 0.3);
    add(mesh(rbox(0.66, 0.56, 0.16, 0.14), M.button), -4.81, -3.61, zb - 0.02);
    face("▶", -4.81, -3.61, 0.2);
  }
  {
    // Gumeni oslonac za palac
    const add = part("thumbRubber", [-6.0, 0.2, -2.6], [-3.5, 0, -22.5], 0.07, "Gumeni oslonac za palac");
    const pts: P2[] = [[-4.85, 2.5], [-6.6, 2.5], [-6.92, 2.1], [-6.92, -2.8], [-5.75, -2.8], [-5.75, 0.2], [-5.3, 0.75], [-4.85, 0.95]];
    add(mesh(polyPlate(pts, 0.36, [], 0.1), M.rubber), 0, 0, -2.62);
  }
  {
    const add = part("mainDial", [-5.63, 3.45, -2.2], [-1.5, 3.5, -22], 0.08, "Glavni komandni točkić");
    add(mesh(knurl(0.5, 2.2, 40, "x", 0.03, true), M.button), -5.63, 3.45, -2.2);
    add(mesh(cyl(0.1, 2.5, "x", 12), M.steel), -5.63, 3.45, -2.2);
  }
  {
    // Nosac ekrana (nagib u 4 ose)
    const add = part("hinge", [2.1, -1.45, -2.56], [0, 0, -24.5], 0.05, "Nosač ekrana · nagib u 4 ose");
    add(mesh(plate(8.8, 6.0, 0.07, 0.2, [rectHole(0, 0, 6.2, 3.6, 0.3)], 0.015), M.steel), 2.1, -1.45, -2.56);
    for (const x of [-1.9, 6.1]) add(mesh(new THREE.BoxGeometry(0.5, 5.4, 0.05), M.metalDark), x, -1.45, -2.6);
    for (const y of [-4.2, 1.3]) add(mesh(cyl(0.11, 8.4, "x", 16), M.metalDark), 2.1, y, -2.6);
  }
  {
    const add = part("lcd", [2.1, -1.45, -2.8], [0, 0, -27.5], 0.0, "Ekran 3,2″ · 2,1 M tačaka, osetljiv na dodir", [-0.3, 0, 0]);
    add(mesh(rbox(9.6, 6.8, 0.36, 0.16), M.body), 2.1, -1.45, -2.8);
    add(mesh(plate(9.3, 6.5, 0.03, 0.14, [], 0.01), M.screen), 2.1, -1.45, -2.985);
    add(mesh(plate(9.2, 6.4, 0.02, 0.2, [], 0), M.metalDark), 2.1, -1.45, -2.615);
    add(mesh(flexGeo([[3.2, 0.9, -2.62], [3.2, 1.4, -2.4], [3.2, 1.6, -2.0]], 1.6, [1, 0, 0]), M.flex));
  }

  /* ================= GORNJI SKLOP ================= */

  {
    const add = part("top", [0, 4.9, -0.25], [0, 7.5, 0], 0.1, "Gornji poklopac sa kućištem tražila");
    add(mesh(rbox(W, 0.5, 4.5, 0.2), M.body), 0, 4.07, -0.25);
    // vajano kuciste trazila: ravan vrh, pa duga kosina sa logotipom
    add(
      mesh(
        loft([
          humpSection(-2.6, 2.15, 1.75, 6.0, 0.5, 4.1),
          humpSection(-2.4, 2.2, 1.85, 6.45, 0.5, 4.1),
          humpSection(-1.9, 2.25, 1.9, 6.6, 0.45, 4.1),
          humpSection(0.0, 2.4, 1.9, 6.6, 0.45, 4.1),
          humpSection(0.9, 2.5, 1.87, 5.925, 0.4, 4.1),
          humpSection(1.8, 2.55, 1.85, 5.25, 0.35, 4.1),
          humpSection(2.5, 2.55, 1.85, 4.725, 0.3, 4.1),
          humpSection(2.62, 2.5, 1.8, 4.55, 0.25, 4.1),
        ]),
        M.body,
      ),
      AX, 0, 0,
    );
    // logotip lezi na kosini (nagib 53°)
    add(decal("Nikon", 3.05, 0.95, "italic 900 150px Arial, Helvetica, sans-serif", "#f2f2f2", 512, 160), AX, 5.45, 1.56, -0.927, 0, 0);
    // leva grupa: BKT (napred), WB (ka sredini), MODE (nazad), rezim okidanja (spolja)
    add(mesh(buttonGeo(1.33, 0.36, "y", 0.02), M.body), 5.42, 4.44, -0.23);
    const pod: [string, number, number, number][] = [["BKT", 0, 0.72, 0], ["MODE", 0, -0.72, 0], ["WB", -0.72, 0, 1], ["▭", 0.72, 0, 1]];
    for (const [t, dx, dz, turn] of pod) {
      add(mesh(rbox(turn ? 0.5 : 0.82, 0.14, turn ? 0.82 : 0.5, 0.06), M.button), 5.42 + dx, 4.66, -0.23 + dz);
      add(legend(t, 0.17, "#d8dade", 700), 5.42 + dx, 4.735, -0.23 + dz, -Math.PI / 2, 0, Math.PI);
    }
    // okvir kontrolnog panela
    add(mesh(rbox(3.1, 0.08, 2.65, 0.03), M.plastic), -2.76, 4.31, -0.1);
    // zvucnik (perforacija) i oznaka ravni senzora
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rr = i === 6 ? 0 : 0.16;
      add(mesh(cyl(0.035, 0.02, "y", 8), M.chip), -5.19 + Math.cos(a) * rr, 4.325, 0.8 + Math.sin(a) * rr);
    }
    add(mesh(ringZ(0.09, 0.06, 0.01, 0).rotateX(Math.PI / 2), M.white), -4.51, 4.325, 0.86);
    add(mesh(new THREE.BoxGeometry(0.34, 0.01, 0.025), M.white), -4.51, 4.325, 0.86);
    add(decal("Z 8", 0.9, 0.36, "italic 700 96px Arial, Helvetica, sans-serif", "#cfd1d5", 256, 110), -5.2, 4.326, -0.9, -Math.PI / 2, 0, Math.PI);
  }
  {
    const add = part("topLcd", [-2.76, 4.3, -0.1], [0, 5.2, 0], 0.16, "Kontrolni panel (gornji LCD)");
    add(mesh(rbox(2.92, 0.1, 2.47, 0.02), M.screen), -2.76, 4.32, -0.1);
    add(mesh(new THREE.BoxGeometry(2.6, 0.3, 2.2), M.metalDark), -2.76, 4.12, -0.1);
    const lcd = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 2.25),
      new THREE.MeshStandardMaterial({ map: topLcdTexture(), roughness: 0.12, metalness: 0.0 }),
    );
    add(lcd, -2.76, 4.372, -0.1, -Math.PI / 2, 0, Math.PI);
    add(mesh(flexGeo([[-2.0, 4.0, -0.9], [-1.6, 3.8, -1.1], [-1.2, 3.7, -1.0]], 0.9, [0, 0, 1]), M.flex));
  }
  {
    const add = part("speaker", [-5.19, 4.0, 0.8], [0, 4.3, 0], 0.2, "Zvučnik");
    add(mesh(cyl(0.45, 0.22, "y", 28), M.metalDark), -5.19, 3.95, 0.8);
    add(mesh(cyl(0.34, 0.04, "y", 28), M.chip), -5.19, 4.07, 0.8);
  }
  {
    const add = part("diopter", [AX - 2.3, 4.83, -2.0], [-2.6, 7.5, 0], 0.06, "Točkić dioptrije");
    add(mesh(knurl(0.36, 0.5, 18, "x", 0.025, true), M.button), AX - 2.3, 4.83, -2.0);
  }
  {
    const add = part("shoe", [AX, 6.7, -1.28], [0, 10.3, 0], 0.0, "ISO stopica za blic");
    add(mesh(new THREE.BoxGeometry(2.2, 0.08, 2.08), M.steel), AX, 6.64, -1.28);
    for (const sx of [-1, 1]) {
      add(mesh(new THREE.BoxGeometry(0.12, 0.24, 2.08), M.steel), AX + sx * 1.04, 6.76, -1.28);
      add(mesh(new THREE.BoxGeometry(0.36, 0.06, 2.08), M.steel), AX + sx * 0.9, 6.86, -1.28);
    }
    add(mesh(new THREE.BoxGeometry(1.7, 0.02, 1.8), M.chip), AX, 6.69, -1.28);
    add(mesh(cyl(0.16, 0.03, "y", 20), M.gold), AX, 6.7, -1.28);
    for (const [dx, dz] of [[-0.4, 0.5], [0.4, 0.5], [0, 0.65], [-0.3, -0.6], [0.3, -0.6]] as const) {
      add(mesh(cyl(0.07, 0.03, "y", 12), M.gold), AX + dx, 6.7, -1.28 + dz);
    }
  }
  {
    // Gumena skoljka okulara DK-33
    const add = part("eyecup", [AX, 4.61, -3.4], [0, 7.5, -5.5], 0.04, "Gumena školjka okulara DK-33");
    add(mesh(plate(3.68, 3.33, 0.8, 1.25, [circleHole(0, 0, 1.3)], 0.24), M.rubber), AX, 4.61, -3.4);
  }
  {
    // Sklop elektronskog trazila sa okularom
    const add = part("evf", [AX, 4.7, -1.2], [0, 3.6, -1.5], 0.22, "EVF sklop · OLED 3,69 M tačaka");
    add(mesh(rbox(3.0, 1.9, 1.9, 0.12), M.plastic), AX, 4.7, -1.2);
    add(mesh(rbox(2.4, 1.7, 0.9, 0.1), M.plastic), AX, 4.7, 0.1);
    // okular (ostaje vidljiv kroz skoljku)
    add(mesh(plate(3.2, 2.9, 0.5, 1.1, [circleHole(0, -0.09, 1.02)], 0.06), M.plastic), AX, 4.7, -2.82);
    add(mesh(ringZ(1.3, 1.02, 0.5, 0.05), M.plastic), AX, 4.61, -3.2);
    add(mesh(cyl(1.02, 0.3, "z", 48), M.chip), AX, 4.61, -2.9);
    add(mesh(plate(1.77, 1.25, 0.06, 0.12, [], 0), M.glass), AX, 4.61, -3.06);
    // OLED panel + flex
    add(mesh(new THREE.BoxGeometry(2.0, 1.4, 0.06), M.pcb), AX, 4.7, 0.58);
    add(mesh(new THREE.BoxGeometry(1.3, 0.95, 0.04), M.sensor), AX, 4.7, 0.63);
    add(mesh(flexGeo([[AX, 3.95, 0.58], [AX, 3.6, 0.3], [AX + 0.3, 3.4, -0.4]], 1.1, [1, 0, 0]), M.flex));
    // senzor oka iznad okulara
    add(mesh(rbox(0.9, 0.24, 0.1, 0.04), M.chip), AX, 5.92, -3.06);
  }

  /* ================= DONJI SKLOP, BATERIJA, KARTICE ================= */

  {
    const add = part("bottom", [0, -4.825, -0.25], [0, -4.5, 0], 0.12, "Donji poklopac");
    add(mesh(rbox(W, 0.35, 4.5, 0.1), M.body), 0, -4.825, -0.25);
    add(mesh(rbox(W - 1.2, 0.03, 3.6, 0.01), M.cast), 0, -4.64, -0.25);
    for (const x of [-5.4, 5.8]) add(mesh(rbox(1.6, 0.05, 0.5, 0.02), M.rubber), x, -5.01, -1.6);
  }
  {
    const add = part("tripod", [AX, -5.0, -0.3], [0, -6.6, 0], 0.08, "Čelična ploča stativa · navoj 1/4″");
    add(mesh(rbox(5.2, 0.06, 2.6, 0.02), M.steel), AX, -5.0, -0.3);
    add(mesh(ringZ(0.52, 0.32, 0.34, 0.03).rotateX(Math.PI / 2), M.chrome), AX, -4.88, -0.3);
    add(mesh(cyl(0.2, 0.05, "y", 20), M.chip), AX - 1.6, -5.02, -0.3);
    for (const [dx, dz] of [[-1.0, -0.8], [1.0, -0.8], [0, 0.95]] as const) {
      add(mesh(cyl(0.14, 0.03, "y", 16), M.metalDark), AX + dx, -5.035, -0.3 + dz);
    }
  }
  {
    // 7 srafova donje ploce
    const body = cyl(0.085, 0.55, "y", 12);
    const head = cyl(0.17, 0.07, "y", 16);
    const slot = new THREE.BoxGeometry(0.2, 0.03, 0.04);
    const spots: P2[] = [[-6.3, -1.9], [6.3, -1.9], [-6.3, 1.3], [6.3, 1.3], [-2.4, -2.0], [4.6, 1.4], [0.2, -2.0]];
    spots.forEach(([x, z], i) => {
      const add = part(`screw${i}`, [x, -4.9, z], [0, -8.4 - (i % 3) * 0.8, 0], 0.015 * i, i === 0 ? "Šrafovi donje ploče ×7" : undefined, [0.35 * ((i % 3) - 1), 0, 0.3 * ((i % 2) - 0.5)]);
      add(mesh(body, M.steel), x, -4.7, z);
      add(mesh(head, M.steel), x, -5.0, z);
      add(mesh(slot, M.chip), x, -5.03, z);
      add(mesh(slot, M.chip), x, -5.03, z, 0, Math.PI / 2, 0);
    });
  }
  {
    const add = part("battDoor", [-5.2, -4.825, 3.3], [0, -7.8, 5], 0.1, "Poklopac komore baterije", [0.3, 0, 0]);
    add(mesh(gripSlab(0.35, 0.08), M.body), 0, -4.825, 0);
    add(mesh(rbox(0.9, 0.06, 0.35, 0.02), M.button), -5.2, -5.0, 2.6);
    add(mesh(rbox(2.2, 0.04, 2.3, 0.01), M.cast), -5.2, -4.64, 3.3);
  }
  {
    const add = part("battLock", [-4.05, -4.3, 2.5], [1.5, -5.4, 5], 0.16, "Bravica baterije sa oprugom");
    add(mesh(rbox(0.3, 0.7, 0.5, 0.06), M.conn), -4.05, -4.3, 2.5);
    add(mesh(cyl(0.09, 0.5, "x", 10), M.steel), -3.8, -4.4, 2.5);
  }
  {
    const add = part("battery", [-5.2, -1.75, 3.3], [0, -6.3, 5], 0.2, "Baterija EN-EL15c · 7 V, 2280 mAh", [0, 0, 0.1]);
    add(mesh(rbox(2.05, 5.6, 2.2, 0.2), M.battery), -5.2, -1.75, 3.3);
    add(mesh(new THREE.BoxGeometry(0.01, 3.9, 1.7), M.white), -6.23, -2.1, 3.3);
    add(mesh(new THREE.BoxGeometry(0.012, 0.9, 1.7), M.gold), -6.232, -3.6, 3.3);
    add(decal("Nikon", 1.5, 0.5, "italic 900 120px Arial, sans-serif", "#111", 512, 160), -6.24, -0.9, 3.3, 0, -Math.PI / 2, 0);
    add(decal("EN-EL15c", 1.6, 0.4, "700 96px Arial, sans-serif", "#111", 512, 128), -6.24, -1.5, 3.3, 0, -Math.PI / 2, 0);
    add(decal("7.0V 2280mAh 16Wh", 1.6, 0.26, "600 52px Arial, sans-serif", "#222", 512, 84), -6.24, -2.0, 3.3, 0, -Math.PI / 2, 0);
    add(mesh(rbox(1.5, 0.08, 1.5, 0.02), M.chip), -5.2, 1.04, 3.3);
    for (let i = -1; i <= 1; i++) add(mesh(new THREE.BoxGeometry(0.26, 0.04, 0.5), M.gold), -5.2 + i * 0.42, 1.09, 3.3);
    for (let i = 0; i < 4; i++) add(mesh(new THREE.BoxGeometry(2.07, 0.05, 0.03), M.chip), -5.2, -4.0 + i * 0.18, 4.4);
  }
  {
    const add = part("cardDoor", [-7.04, -1.0, -1.05], [-9.5, 0, -13], 0.1, "Poklopac ležišta kartica");
    add(mesh(rbox(0.14, 5.8, 2.5, 0.05), M.rubber), -7.04, -1.0, -1.05);
    add(mesh(rbox(0.06, 5.4, 2.1, 0.02), M.cast), -6.95, -1.0, -1.05);
  }
  {
    const add = part("cf", [-4.4, 0.3, -1.22], [-7, 0, -13], 0.3, "CFexpress Type B / XQD", [0.35, 0, 0]);
    add(mesh(rbox(3.85, 2.96, 0.38, 0.06), M.cardCf), -4.4, 0.3, -1.22);
    add(mesh(new THREE.BoxGeometry(2.7, 1.9, 0.01), M.red), -4.6, 0.3, -1.415);
    add(mesh(new THREE.BoxGeometry(2.7, 0.5, 0.012), M.white), -4.6, -0.4, -1.416);
    add(decal("CFexpress", 2.4, 0.6, "800 110px Arial, sans-serif", "#ffffff", 640, 160), -4.6, 0.6, -1.423, 0, Math.PI, 0);
    add(decal("325 GB · TYPE B", 2.4, 0.36, "700 64px Arial, sans-serif", "#111", 640, 96), -4.6, -0.4, -1.424, 0, Math.PI, 0);
  }
  {
    const add = part("sd", [-4.6, -1.9, -1.12], [-7, -0.4, -13], 0.34, "SD UHS-II", [0.35, 0, 0]);
    add(mesh(rbox(3.2, 2.4, 0.21, 0.05), M.cardSd), -4.6, -1.9, -1.12);
    add(mesh(new THREE.BoxGeometry(2.1, 1.4, 0.01), M.white), -4.8, -1.9, -1.23);
    add(decal("SDXC II", 1.8, 0.5, "800 110px Arial, sans-serif", "#1b3c8c", 512, 142), -4.8, -1.7, -1.237, 0, Math.PI, 0);
    add(decal("128 GB · V90", 1.8, 0.32, "700 64px Arial, sans-serif", "#111", 512, 92), -4.8, -2.25, -1.237, 0, Math.PI, 0);
    for (let i = 0; i < 7; i++) add(mesh(new THREE.BoxGeometry(0.5, 0.18, 0.01), M.gold), -3.3, -2.9 + i * 0.3, -1.01);
  }
  {
    // Dva gumena poklopca prikljucaka (leva strana)
    const add = part("portCoverA", [7.04, 1.95, -0.6], [7.5, 0.8, 0], 0.12, "Poklopac: mikrofon, slušalice, HDMI");
    add(mesh(rbox(0.14, 2.9, 2.0, 0.05), M.rubber), 7.04, 1.95, -0.6);
    add(legend("HDMI", 0.18, "#8d8f93"), 7.115, 1.6, -0.6, 0, Math.PI / 2, 0);
  }
  {
    const add = part("portCoverB", [7.04, -0.65, -0.6], [7.5, -0.8, 0], 0.15, "Poklopac USB priključaka");
    add(mesh(rbox(0.14, 2.1, 2.0, 0.05), M.rubber), 7.04, -0.65, -0.6);
    add(legend("USB", 0.18, "#8d8f93"), 7.115, -0.65, -0.6, 0, Math.PI / 2, 0);
  }

  atlasTex.needsUpdate = true;

  // Senke: sve osim natpisa i stakla
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.Material;
    const soft = mat.type === "MeshBasicMaterial" || mat.transparent;
    m.castShadow = !soft;
    m.receiveShadow = !soft;
  });

  const dispose = () => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      geos.add(m.geometry);
      mats.add(m.material as THREE.Material);
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => {
      const s = m as THREE.MeshStandardMaterial;
      s.map?.dispose();
      s.normalMap?.dispose();
      m.dispose();
    });
  };

  return { root, parts, dispose };
}
