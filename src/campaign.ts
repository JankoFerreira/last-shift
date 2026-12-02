import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { blocks, box, gates, metal, sign, type Block } from "./yard";

export const route = [
  { name: "Freight Depot", lastWave: 1, exitX: 5, med: [-14, -12] },
  { name: "Iron Foundry", lastWave: 3, exitX: -5, med: [14, 18] },
  { name: "Relay Station", lastWave: 5, exitX: 0, med: [-13, 11] },
];
export const gateZ = 29;

function batch(parent: T.Group) {
  parent.updateMatrixWorld(true);
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  for (const o of [...parent.children]) {
    if (!(o instanceof T.Mesh)) continue;
    const group = groups.get(o.material) ?? [];
    group.push(o.geometry.clone().applyMatrix4(o.matrix));
    groups.set(o.material, group);
    parent.remove(o);
  }
  for (const [material, parts] of groups) {
    const geometry = mergeGeometries(parts);
    if (geometry) {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow =
        material instanceof T.MeshStandardMaterial;
      parent.add(mesh);
    }
    parts.forEach((p) => p.dispose());
  }
}
function buildSector(index: number) {
  const root = new T.Group(),
    layout: Block[] = [],
    foundry = index === 1;
  const accent = foundry ? "#ff994a" : "#67fbda",
    steel = foundry ? "#795748" : "#476573";
  function solid(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: string,
  ) {
    layout.push({ x, z, w, d, h });
    return box(root, x, h / 2, z, w, h, d, color);
  }
  for (const side of [-1, 1]) {
    box(root, side * 21, 2.4, 6, 0.7, 4.8, 53, steel);
    box(root, 0, 2.4, side < 0 ? -20.5 : 33, 43, 4.8, 0.7, steel);
    for (let z = -18; z < 33; z += 5) {
      box(root, side * 20.5, 2.5, z, 0.35, 5, 0.3, "#364650");
      box(root, side * 20.4, 3.7, z, 0.3, 0.12, 2, accent, true);
    }
  }
  for (const [i, [x, z]] of gates.entries()) {
    const gantry = new T.Group();
    gantry.position.set(x, 0, z);
    gantry.rotation.y =
      x > 0 ? -Math.PI / 2 : x < 0 ? Math.PI / 2 : z > 0 ? Math.PI : 0;
    root.add(gantry);
    for (const side of [-1, 1])
      box(gantry, side * 2.7, 2.35, 0, 0.29, 4.7, 0.58, "#3d4850");
    box(gantry, 0, 4.7, 0, 5.7, 0.64, 0.62, steel);
    sign(gantry, "BREACH 0" + (i + 1), 0, 4.7, 0.32, 3.4, 0.45);
  }
  if (foundry) {
    // Two furnace islands separate the central casting floor from the outer lanes.
    for (const [x, z] of [
      [-8, -4],
      [9, 7],
    ]) {
      solid(x, z, 6, 6, 1.05, "#5e554c");
      for (const off of [-1.5, 1.5]) {
        const stack = new T.Mesh(
          new T.CylinderGeometry(0.95, 1.25, 5.4, 12),
          metal("#865747"),
        );
        stack.position.set(x + off, 3.62, z);
        root.add(stack);
        layout.push({ x: x + off, z, w: 2.25, d: 2.25, h: 6.3 });
        for (let j = 0; j < 5; j++)
          box(
            root,
            x + off,
            1.5 + j * 0.34,
            z + 1.04,
            1.2,
            0.13,
            0.1,
            accent,
            true,
          );
      }
      box(root, x, 6.1, z, 5, 0.34, 2.1, "#404951");
      const light = new T.PointLight(0xff8432, 72, 15);
      light.position.set(x, 2.5, z + 3.2);
      root.add(light);
    }
    for (const [x, z] of [
      [5, -10],
      [-7, 17],
      [14, 23],
    ])
      solid(x, z, 4, 1.3, 1.05, "#95806b");
    for (const x of [-16, 16]) {
      box(root, x, 6.8, 5, 0.77, 0.8, 47, "#a06b4b");
      for (const z of [-13, 2, 18, 27]) solid(x, z, 0.42, 0.42, 6.7, "#4e5358");
    }
    for (const x of [-2.8, 2.8])
      box(root, x, 0.045, 3, 0.18, 0.05, 36, accent, true);
    sign(root, "CASTING FLOOR  /  02", 0, 6, -19.7, 12, 1.1, accent, "#332d2a");
  } else {
    // Transformers form staggered firing lanes around the central antenna.
    for (const [x, z] of [
      [-11, -9],
      [10, -6],
      [-7, 7],
      [12, 15],
      [-12, 25],
    ]) {
      solid(x, z, 4.2, 3.1, 2.6, steel);
      for (let i = 0; i < 8; i++)
        box(
          root,
          x - 1.8 + i * 0.51,
          1.35,
          z + 1.62,
          0.13,
          2.3,
          0.21,
          "#607782",
        );
      for (const side of [-1, 1]) {
        box(root, x + side * 1.12, 3.03, z, 0.35, 0.9, 0.35, "#bdcbbd");
        box(root, x + side * 1.12, 3.49, z, 0.46, 0.08, 0.46, accent, true);
      }
    }
    solid(0, 1, 5.6, 5.6, 1.1, "#738c91");
    solid(0, 1, 1.45, 1.45, 6.8, "#647882");
    const dish = new T.Mesh(
      new T.SphereGeometry(3.1, 24, 8, 0, Math.PI * 2, 0, 0.94),
      new T.MeshStandardMaterial({
        color: 0xa2b9b9,
        metalness: 0.45,
        roughness: 0.45,
        side: T.DoubleSide,
      }),
    );
    dish.rotation.z = 0.85;
    dish.position.set(0, 6.2, 1);
    root.add(dish);
    for (const x of [-17, 16]) {
      box(root, x, 5, -15, 0.28, 10, 0.28, steel);
      for (let j = 0; j < 3; j++)
        box(
          root,
          x,
          8 + j * 0.68,
          -15,
          2.6 - j * 0.55,
          0.09,
          0.11,
          accent,
          true,
        );
    }
    for (const [x, z] of [
      [6, 20],
      [-4, -12],
    ])
      solid(x, z, 4.1, 1.35, 0.82, "#688285");
    for (const z of [-15, 16])
      box(root, 0, 0.05, z, 31, 0.04, 0.12, accent, true);
    sign(root, "RELAY CONTROL  /  03", 0, 6, -19.7, 12, 1.1, accent, "#24373c");
    const light = new T.PointLight(0x7dffdf, 85, 19);
    light.position.set(0, 4, 1);
    root.add(light);
  }
  batch(root);
  return { root, layout };
}

export function createCampaign(scene: T.Scene, depot: T.Group) {
  const sectors = [
    { root: depot, layout: [...blocks] },
    buildSector(1),
    buildSector(2),
  ];
  for (const sector of sectors.slice(1)) {
    scene.add(sector.root);
    sector.root.visible = false;
  }
  const portal = new T.Group();
  scene.add(portal);
  const door = new T.Group();
  portal.add(door);
  for (const side of [-1, 1])
    box(portal, side * 2, 2.15, 0, 0.34, 4.3, 1.4, "#52626b");
  box(portal, 0, 4.45, 0, 4.5, 0.68, 1.4, "#354650");
  const label = sign(portal, "TRANSFER", 0, 4.45, -0.72, 3.7, 0.52);
  label.rotation.y = Math.PI;
  for (let i = 0; i < 10; i++)
    box(
      door,
      0,
      0.2 + i * 0.405,
      0,
      3.7,
      0.38,
      0.27,
      i % 2 ? "#54656d" : "#49575d",
    );
  const strip = box(portal, 0, 4.02, -0.73, 3.6, 0.11, 0.09, "#f39057", true);
  let lift = 0;
  function select(index: number) {
    sectors.forEach((s, i) => (s.root.visible = i === index));
    blocks.splice(0, blocks.length, ...sectors[index].layout);
    portal.visible = index < route.length - 1;
    portal.position.set(route[index].exitX, 0, gateZ);
    if (portal.visible)
      for (const side of [-1, 1])
        blocks.push({
          x: portal.position.x + side * 2,
          z: gateZ,
          w: 0.34,
          d: 1.4,
          h: 4.3,
        });
    lift = 0;
    door.position.y = 0;
    strip.material = metal("#f39057", true);
  }
  function animate(open: boolean, dt: number) {
    lift = Math.min(4.15, lift + (open ? dt * 3.6 : 0));
    door.position.y = lift;
    strip.material = metal(open ? "#70ffcb" : "#f39057", true);
  }
  return { select, animate, passable: () => lift > 2.15 };
}
