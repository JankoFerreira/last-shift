import * as T from "three";
import { box, blocks } from "./yard";
function glowMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,.95)");
  grad.addColorStop(0.1, "rgba(255,255,255,.48)");
  grad.addColorStop(0.35, "rgba(255,255,255,.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function atmosphere(scene: T.Scene, yard: T.Group) {
  const glow = glowMap();
  const lamp = new T.SpriteMaterial({
    map: glow,
    color: 0xffdda5,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x, z] of [
    [-6, -17],
    [7, -17],
    [18, 12],
    [-18, 4],
    [4, 18],
  ]) {
    const s = new T.Sprite(lamp);
    s.position.set(x, 7.01, z + 0.4);
    s.scale.set(6, 3.7, 1);
    scene.add(s);
  }
  const contact = new T.MeshBasicMaterial({
    map: glow,
    color: 0x02070b,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  for (const b of blocks) {
    const sh = new T.Mesh(new T.PlaneGeometry(b.w + 3.2, b.d + 3.2), contact);
    sh.position.set(b.x, 0.018, b.z);
    sh.rotation.x = -Math.PI / 2;
    scene.add(sh);
  }
  // Freight gantry beyond the north wall, with diagonal lattice bracing.
  for (const x of [-14, 12]) {
    for (const z of [-27, -24])
      box(yard, x, 5.2, z, 0.39, 10.4, 0.39, "#626a6b");
    box(yard, x, 10.4, -25.5, 0.65, 0.42, 3.6, "#6e7270");
  }
  for (const z of [-27, -24]) {
    for (const y of [9.9, 11.3])
      box(yard, -0.5, y, z, 30, 0.2, 0.24, "#747879");
    for (let i = 0; i < 18; i++) {
      const b = box(
        yard,
        -15 + i * 1.65,
        10.62,
        z,
        0.13,
        2.12,
        0.13,
        "#6d7578",
      );
      b.rotation.z = (i % 2 ? 1 : -1) * 0.85;
    }
  }
  box(yard, 5, 9.35, -25.5, 2.5, 1.2, 2.7, "#a18457");
  box(yard, 5.3, 9.55, -24.12, 1.25, 0.45, 0.08, "#a7c4ba", true);
  for (const x of [4.5, 5.5])
    box(yard, x, 7.4, -25, 0.045, 3.6, 0.045, "#596368");
  box(yard, 5, 5.65, -25, 1.35, 0.23, 0.25, "#a8895b");
  for (const x of [-15, 13])
    box(yard, x, 11.57, -24, 0.2, 0.2, 0.2, "#ec663a", true);
  // Thin, irregular puddle streaks stretch toward the lamps on the wet slab.
  let seed = 831;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 3400; i++) {
    const t = rand(),
      offset = rand() + rand() + rand() - 1.5,
      x = 128 + offset * (20 + 68 * t);
    g.fillStyle = "rgba(240,205,148," + (1 - t) * 0.21 * rand() + ")";
    g.fillRect(x, 512 * t, 2 + rand() * 18, 0.5 + rand() * 2);
  }
  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (const [x, z] of [
    [-6, -17],
    [7, -17],
    [-18, 4],
    [18, 12],
  ]) {
    const m = new T.Mesh(new T.PlaneGeometry(5, 13), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.PI;
    m.position.set(x, 0.03, z + 5);
    scene.add(m);
  }
  const geo = new T.BufferGeometry(),
    data = new Float32Array(240 * 6);
  for (let i = 0; i < data.length; i += 6) {
    const x = rand() * 52 - 26,
      y = rand() * 16,
      z = rand() * 48 - 24;
    data.set([x, y, z, x - 0.035, y + 0.34, z], i);
  }
  geo.setAttribute("position", new T.BufferAttribute(data, 3));
  const rain = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xb0cdd8,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );
  scene.add(rain);
  return (time: number) => {
    rain.position.y = -((time * 7) % 8);
  };
}
