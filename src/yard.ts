import { atmosphere } from "./atmosphere";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Block = { x: number; z: number; w: number; d: number; h: number };
export const blocks: Block[] = [];
export const gates = [
  [0, -19],
  [20, 2],
  [-20, -5],
  [0, 32],
];
let seed = 74;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const mats = new Map<string, T.Material>();
export function metal(color: string, glow = false) {
  const k = color + glow;
  if (!mats.has(k))
    mats.set(
      k,
      glow
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({
            color,
            roughness: 0.55,
            metalness: 0.28,
          }),
    );
  return mats.get(k)!;
}
const cube = new T.BoxGeometry();
export function box(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  glow = false,
) {
  const m = new T.Mesh(cube, metal(color, glow));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
function texture(canvas: HTMLCanvasElement) {
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function sign(
  p: T.Object3D,
  s: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  fg = "#e3ddcb",
  bg = "",
) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 160;
  const g = c.getContext("2d")!;
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, 768, 160);
  }
  g.fillStyle = fg;
  g.font = "bold 118px Arial";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, 384, 85, 744);
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: texture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
export function buildYard(scene: T.Scene) {
  scene.background = new T.Color(0x23394a);
  scene.fog = new T.FogExp2(0x293c49, 0.018);
  scene.add(new T.HemisphereLight(0xc4ddf0, 0x718086, 1.85));
  const sun = new T.DirectionalLight(0xffdcac, 2.1);
  sun.position.set(-14, 25, 12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -38,
    right: 38,
    top: 40,
    bottom: -36,
    far: 100,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.055;
  scene.add(sun);
  const yard = new T.Group();
  scene.add(yard);
  function solid(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    c: string,
  ) {
    blocks.push({ x, z, w, d, h });
    return box(yard, x, h / 2, z, w, h, d, c);
  }
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#596670";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 21000; i++) {
    g.fillStyle = random() > 0.5 ? "#202e381c" : "#b7c3c616";
    g.fillRect(random() * 512, random() * 512, 1 + random() * 4, 1);
  }
  g.strokeStyle = "#293842";
  g.lineWidth = 1.5;
  g.strokeRect(1, 1, 510, 510);
  const tex = texture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(16, 16);
  const ground = new T.Mesh(
    new T.PlaneGeometry(94, 94),
    new T.MeshStandardMaterial({
      map: tex,
      color: 0x6f838c,
      roughness: 0.3,
      metalness: 0.48,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  function reflection(
    x: number,
    z: number,
    color: string,
    w: number,
    d: number,
  ) {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 256;
    const ctx = cv.getContext("2d")!;
    const grad = ctx.createRadialGradient(64, 128, 1, 64, 128, 64);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "transparent");
    ctx.scale(1, 2);
    ctx.fillStyle = grad;
    ctx.translate(0, -64);
    ctx.fillRect(0, 64, 128, 128);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 350; i++) {
      ctx.fillStyle = "rgba(0,0,0," + random() * 0.8 + ")";
      ctx.fillRect(
        random() * 128,
        random() * 256,
        random() * 70,
        1 + random() * 2,
      );
    }
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: texture(cv),
        transparent: true,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.016, z);
    scene.add(m);
  }
  function container(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: string,
    id: string,
  ) {
    solid(x, z, w, d, h, color);
    for (let a = -w / 2 + 0.15; a < w / 2; a += 0.42) {
      for (const side of [-1, 1])
        box(
          yard,
          x + a,
          h / 2,
          z + (side * d) / 2,
          0.085,
          h - 0.16,
          0.075,
          color,
        );
    }
    for (let a = -d / 2 + 0.15; a < d / 2; a += 0.47) {
      for (const side of [-1, 1])
        box(yard, x + (side * w) / 2, h / 2, z + a, 0.07, h - 0.16, 0.1, color);
    }
    for (const side of [-1, 1]) {
      box(yard, x, h - 0.04, z + (side * d) / 2, w + 0.12, 0.15, 0.15, color);
      box(yard, x, 0.09, z + (side * d) / 2, w + 0.12, 0.14, 0.15, color);
    }
    sign(
      yard,
      id,
      x,
      h * 0.62,
      z + d / 2 + 0.06,
      Math.min(w * 0.73, 3.8),
      0.66,
    );
  }
  container(-10, -7, 8, 4, 3.6, "#48727c", "NORTHLINE");
  container(11, -9, 7, 4, 3.9, "#9f5844", "FRT / 07");
  container(11, 6, 6, 3.1, 2, "#567876", "D–14");
  container(-13, 11, 7, 3, 3.4, "#875441", "FREIGHT");
  container(15, 15, 5, 3.1, 3.2, "#51697b", "CARGO");
  solid(11, 1.2, 7, 3.6, 1.12, "#757c78");
  for (let i = 0; i < 8; i++)
    box(yard, 8 + i * 0.85, 1, 3.02, 0.42, 0.2, 0.04, "#ddb355");
  for (const [x, z, w, d, h] of [
    [0, 1, 3, 0.85, 0.82],
    [-5, 7, 2, 1, 0.72],
    [-3, -11, 2.7, 1, 0.8],
  ]) {
    solid(x, z, w, d, h, "#a49c82");
    for (let i = 0; i < 3; i++)
      box(
        yard,
        x + (i - 1) * 0.7,
        h * 0.65,
        z + d / 2 + 0.01,
        0.33,
        0.16,
        0.04,
        "#594d38",
      );
  }
  // Perimeter sheds and gate gantries frame each breach.
  for (const [gx, gz] of gates) {
    const group = new T.Group();
    group.position.set(gx, 0, gz);
    group.rotation.y =
      gx > 0 ? -Math.PI / 2 : gx < 0 ? Math.PI / 2 : gz > 0 ? Math.PI : 0;
    yard.add(group);
    for (const s of [-1, 1]) {
      box(group, s * 3.1, 2.4, 0, 0.42, 4.8, 0.55, "#76818a");
      for (let i = 0; i < 4; i++)
        box(group, s * 3.1, 0.42 + i * 0.52, 0.3, 0.43, 0.25, 0.035, "#dda842");
    }
    box(group, 0, 4.7, 0, 6.7, 0.7, 0.64, "#394b56");
    sign(
      group,
      "GATE 0" + (gates.findIndex((a) => a[0] === gx && a[1] === gz) + 1),
      0,
      4.72,
      0.33,
      3.8,
      0.48,
    );
    box(group, 0, 2.1, -2.3, 6.1, 4.2, 0.25, "#192832");
  }
  for (const s of [-1, 1]) {
    for (const x of [-12, 12]) {
      box(yard, x, 2.7, s > 0 ? 34 : -21, 16.5, 5.4, 1.4, "#465866");
      for (let n = 0; n < 16; n++)
        box(
          yard,
          x - 7.5 + n,
          2.6,
          s > 0 ? 33.25 : -20.25,
          0.08,
          5.1,
          0.12,
          "#586876",
        );
    }
    for (const z of [-15, 13, 29])
      box(yard, s * 22, 2.7, z, 1.4, 5.4, 17, "#475963");
  }
  for (let i = 0; i < 42; i++) {
    const x = random() * 100 - 50,
      z = (random() > 0.5 ? -1 : 1) * (38 + random() * 15),
      h = 4 + random() * 12;
    box(yard, x, h / 2, z, 3 + random() * 7, h, 4, "#344653");
    for (let j = 0; j < 3; j++)
      box(
        yard,
        x + j * 0.64,
        h - 1,
        z + 2.02,
        0.36,
        0.19,
        0.04,
        "#879e9c",
        true,
      );
  }
  for (const [x, z] of [
    [-6, -17],
    [7, -17],
    [18, 12],
    [-18, 4],
    [4, 18],
  ]) {
    box(yard, x, 3.6, z, 0.18, 7.2, 0.18, "#606b71");
    box(yard, x, 7.1, z, 2.25, 0.25, 0.65, "#53636a");
    box(yard, x, 6.97, z + 0.23, 1.96, 0.12, 0.33, "#fff2bf", true);
    const l = new T.PointLight(0xffda9a, 72, 17, 2);
    l.position.set(x, 6.6, z + 0.6);
    scene.add(l);
    reflection(x, z + 2, "#f4cf9369", 5, 13);
  }
  for (let z = -16; z < 17; z += 3) {
    box(yard, -3, 0.012, z, 0.12, 0.018, 1.6, "#ad986b");
    box(yard, 6, 0.012, z, 0.12, 0.018, 1.6, "#ad986b");
  }
  const forklift = new T.Group();
  forklift.position.set(-13, 0, 1);
  forklift.rotation.y = 0.38;
  yard.add(forklift);
  blocks.push({ x: -13, z: 1, w: 2.1, d: 3.7, h: 2.55 });
  box(forklift, 0, 0.74, 0, 1.55, 0.75, 2.55, "#dda22f");
  box(forklift, 0, 1.03, 0.8, 1.5, 0.58, 0.95, "#d6a13a");
  box(forklift, 0, 1.44, 0.25, 0.77, 0.72, 0.22, "#262f32");
  box(forklift, 0, 2.52, 0, 1.65, 0.13, 1.62, "#d7a740");
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      box(forklift, s * 0.69, 1.85, t * 0.68, 0.09, 1.3, 0.09, "#404b50");
      const wheel = new T.Mesh(
        new T.CylinderGeometry(0.46, 0.46, 0.25, 14),
        metal("#232b30"),
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(s * 0.79, 0.46, t * 0.82);
      forklift.add(wheel);
    }
    box(forklift, s * 0.48, 1.36, -1.34, 0.14, 2.7, 0.16, "#49555d");
    box(forklift, s * 0.48, 0.2, -1.9, 0.16, 0.12, 1.4, "#626e73");
  }
  sign(yard, "NORTHLINE   /   LOGISTICS", 11, 4.45, -20.24, 8, 0.72);
  // Loading-bay doors, floodlit service windows and striped bumpers.
  for (const x of [-15, -8, 8, 15]) {
    box(yard, x, 2.1, -20.11, 4.8, 4.1, 0.24, "#253743");
    for (let j = 0; j < 15; j++)
      box(yard, x, 0.35 + j * 0.237, -19.95, 4.38, 0.19, 0.07, "#586774");
    for (const side of [-1, 1]) {
      box(yard, x + side * 2.32, 1.99, -19.93, 0.13, 3.95, 0.15, "#78848a");
      box(yard, x + side * 2.49, 0.55, -19.62, 0.15, 1.1, 0.15, "#c6a259");
    }
    for (let j = 0; j < 4; j++)
      box(
        yard,
        x - 1.4 + j * 0.94,
        3.0,
        -19.88,
        0.66,
        0.3,
        0.07,
        "#8ba7a9",
        true,
      );
    box(yard, x, 4.22, -19.86, 2.5, 0.13, 0.25, "#e8d4a2", true);
  }
  for (const x of [-16, 17]) {
    for (let j = 0; j < 4; j++)
      box(yard, x - 0.65 + j * 0.42, 0.21, 18, 0.25, 0.42, 2.6, "#8a7259");
    solid(x, 18, 1.9, 2.5, 0.66, "#9c8667");
    for (let j = 0; j < 3; j++)
      box(yard, x - 0.69 + j * 0.65, 0.67, 18, 0.09, 0.045, 2.51, "#414b51");
  }
  // South rail siding. A raised freight platform splits two parallel tracks.
  for (const x of [-11, 10]) {
    for (const off of [-0.81, 0.81])
      box(yard, x + off, 0.09, 25, 0.09, 0.16, 16, "#909699");
    for (let z = 17; z < 33; z += 0.85)
      box(yard, x, 0.055, z, 2.4, 0.09, 0.23, "#535250");
  }
  solid(0, 24, 4.2, 7, 1.05, "#65747b");
  container(-13, 26, 7, 3, 3.0, "#845541", "SIDING 04");
  container(14, 23, 6, 3, 2.6, "#436873", "RAIL OPS");
  for (const x of [-7, 7]) {
    solid(x, 28, 0.28, 0.3, 5.5, "#516570");
    box(yard, x, 5.45, 28, 2.2, 0.22, 0.75, "#526370");
    box(yard, x, 5.31, 28, 1.9, 0.09, 0.5, "#a8f4ff", true);
    reflection(x, 26, "#80eeff75", 4, 10);
  }
  box(yard, 0, 5.4, 28, 14, 0.32, 0.3, "#4f646b");
  sign(
    yard,
    "04   /   SOUTH RAIL",
    0,
    4.8,
    27.8,
    6,
    0.88,
    "#92edf0",
    "#25383e",
  ).rotation.y = Math.PI;
  // Weathered paint and scuffs share a single repeatable roughness map.
  const wear = document.createElement("canvas");
  wear.width = wear.height = 128;
  const wc = wear.getContext("2d")!;
  wc.fillStyle = "#b6b6b6";
  wc.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2400; i++) {
    wc.fillStyle = random() > 0.4 ? "#48484855" : "#ededed77";
    wc.fillRect(random() * 128, random() * 128, random() * 4 + 0.3, 0.9);
  }
  const pat = new T.CanvasTexture(wear);
  for (const m of mats.values())
    if (m instanceof T.MeshStandardMaterial) {
      m.roughnessMap = pat;
      m.bumpMap = pat;
      m.bumpScale = 0.035;
    }
  // Batch repeated architecture by material to keep draw calls low.
  const rain = atmosphere(scene, yard);
  yard.updateMatrixWorld(true);
  const buckets = new Map<T.Material, T.BufferGeometry[]>();
  yard.traverse((o) => {
    if (o instanceof T.Mesh) {
      const a = buckets.get(o.material) || [];
      a.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
      buckets.set(o.material, a);
    }
  });
  scene.remove(yard);
  for (const [m, geos] of buckets) {
    const merged = mergeGeometries(geos);
    if (merged) {
      const mesh = new T.Mesh(merged, m);
      mesh.castShadow = mesh.receiveShadow =
        m instanceof T.MeshStandardMaterial;
      scene.add(mesh);
    }
    geos.forEach((g) => g.dispose());
  }
  const lamps = gates.map(([x, z]) =>
    box(scene, x, 5.25, z, 0.55, 0.27, 0.5, "#ff6a25", true),
  );
  const pick = new T.Group();
  pick.position.set(-14, 0.8, -12);
  scene.add(pick);
  box(pick, 0, 0, 0, 1.1, 0.68, 0.7, "#317f72");
  for (const side of [-1, 1]) {
    box(pick, 0, 0, side * 0.36, 0.45, 0.13, 0.03, "#91ffd1", true);
    box(pick, 0, 0, side * 0.36, 0.14, 0.44, 0.03, "#91ffd1", true);
  }
  const depot = new T.Group();
  for (const obj of [...scene.children])
    if (
      obj !== ground &&
      obj !== pick &&
      !lamps.includes(obj as (typeof lamps)[number]) &&
      !(
        obj instanceof T.DirectionalLight ||
        obj instanceof T.HemisphereLight ||
        obj instanceof T.LineSegments
      )
    )
      depot.add(obj);
  scene.add(depot);
  return { lamps, pick, rain, depot };
}
