import * as T from "three";
import { box, metal, blocks } from "./yard";
import { gunModel } from "./actors";

export const weapons = [
  {
    name: "Service pistol",
    capacity: 12,
    reload: 1.05,
    interval: 0,
    pellets: 1,
  },
  {
    name: "Arc repeater",
    capacity: 28,
    reload: 1.42,
    interval: 0.095,
    pellets: 1,
  },
  {
    name: "Breaker scattergun",
    capacity: 6,
    reload: 1.64,
    interval: 0.59,
    pellets: 7,
  },
];
export function buildWeapon(slot: number) {
  const model = gunModel();
  if (!slot) return model;
  const { gun, mag, flash } = model,
    auto = slot === 1;
  const barrel = new T.Mesh(
    new T.CylinderGeometry(auto ? 0.033 : 0.048, auto ? 0.038 : 0.05, 0.35, 12),
    metal("#394950"),
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.052, -0.34);
  gun.add(barrel);
  box(gun, 0, 0.023, -0.24, 0.14, 0.14, 0.26, auto ? "#2b6469" : "#865336");
  for (let i = 0; i < 6; i++)
    box(gun, 0, 0.025, -0.15 - i * 0.032, 0.151, 0.152, 0.012, "#313b40");
  box(
    mag,
    0,
    -0.16,
    -0.04,
    0.082,
    0.24,
    0.1,
    auto ? "#47595b" : "#785441",
  ).rotation.x = -0.14;
  box(gun, 0, 0.01, 0.23, 0.1, 0.09, 0.23, "#475255");
  box(gun, 0, -0.05, 0.33, 0.14, 0.2, 0.064, "#35404a");
  box(gun, -0.048, -0.078, -0.235, 0.135, 0.104, 0.143, "#52615f").rotation.z =
    0.26;
  const stripe = auto ? "#7ff6ff" : "#ffb454";
  for (const s of [-1, 1])
    box(gun, s * 0.05, 0.151, -0.095, 0.012, 0.072, 0.022, "#303e46");
  box(gun, 0, 0.185, -0.095, 0.11, 0.014, 0.022, "#303e46");
  box(gun, 0, 0.152, -0.39, 0.013, 0.018, 0.016, stripe, true);
  flash.position.z = -0.55;
  flash.material = metal(stripe, true);
  return model;
}
export function walkerModel() {
  const root = new T.Group(),
    eyes: T.Mesh[] = [],
    joints: T.Group[] = [];
  box(root, 0, 0.08, 0, 0.8, 0.55, 0.45, "#4e636e");
  box(root, 0, 0.13, 0.17, 0.69, 0.32, 0.21, "#a9b7b3");
  box(root, 0, 0.6, 0, 0.45, 0.34, 0.34, "#495762");
  eyes.push(box(root, 0, 0.62, 0.18, 0.37, 0.09, 0.04, "#ff4eab", true));
  for (const s of [-1, 1]) {
    const leg = new T.Group();
    leg.position.set(s * 0.23, -0.22, 0);
    root.add(leg);
    joints.push(leg);
    box(leg, 0, -0.18, 0, 0.23, 0.34, 0.25, "#72838b");
    box(leg, 0, -0.48, -0.04, 0.16, 0.32, 0.18, "#43505a");
    box(leg, 0, -0.68, 0.055, 0.25, 0.14, 0.39, "#556773");
    const arm = new T.Group();
    arm.position.set(s * 0.49, 0.22, 0);
    root.add(arm);
    joints.push(arm);
    box(arm, 0, -0.12, 0, 0.24, 0.32, 0.28, "#85939a");
    box(arm, 0, -0.3, 0.13, 0.2, 0.17, 0.39, "#414f58");
    eyes.push(box(arm, 0, -0.31, 0.33, 0.095, 0.08, 0.02, "#ff4eab", true));
  }
  return {
    root,
    eyes,
    animate: (t: number) => {
      joints.forEach(
        (j, i) =>
          (j.rotation.x =
            Math.sin(t + (i === 0 || i === 3 ? 0 : Math.PI)) *
            (i % 2 ? 0.32 : 0.55)),
      );
    },
  };
}
// Search walkable metre cells for a route around stacks and lane barriers.
export function nextFootstep(from: T.Vector3, to: T.Vector3) {
  const sx = Math.round(from.x),
    sz = Math.round(from.z),
    tx = Math.round(to.x),
    tz = Math.round(to.z);
  const queue = [{ x: sx, z: sz, first: new T.Vector2(sx, sz) }],
    seen = new Set([sx + "," + sz]);
  let best = queue[0],
    dist = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i],
      d = Math.hypot(tx - n.x, tz - n.z);
    if (d < dist) {
      dist = d;
      best = n;
    }
    if (d <= 0.8) break;
    for (const [ax, az] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = n.x + ax,
        z = n.z + az,
        k = x + "," + z;
      if (seen.has(k) || Math.abs(x) > 20 || z < -19 || z > 31) continue;
      seen.add(k);
      if (
        blocks.some(
          (b) =>
            Math.abs(b.x - x) < b.w / 2 + 0.53 &&
            Math.abs(b.z - z) < b.d / 2 + 0.53,
        )
      )
        continue;
      queue.push({ x, z, first: i === 0 ? new T.Vector2(x, z) : n.first });
    }
  }
  return best.first;
}
