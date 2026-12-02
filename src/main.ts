import { createCampaign, route, gateZ } from "./campaign";
import { lightDepot, bevelPanels } from "./lighting";
import "./style.css";
import { weapons, buildWeapon, walkerModel, nextFootstep } from "./arsenal";
import * as T from "three";
import { blocks, gates, buildYard, metal } from "./yard";
import { droneModel, Sound } from "./actors";
import { createGameUI, type Mode } from "./GameUI";
const display = createGameUI(document.getElementById("root")!, play);
let uiError = "";
const canvas = document.getElementById("view")! as HTMLCanvasElement,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(72, 1, 0.06, 115);
function makeRenderer() {
  try {
    return new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (e) {
    display({
      mode: "menu",
      sector: 0,
      weapon: "Service pistol",
      grenades: 2,
      chain: 0,
      beat: false,
      crouched: false,
      aimed: false,
      hp: 100,
      ammo: 12,
      wave: 1,
      remaining: 0,
      reloading: false,
      notice: "",
      hit: false,
      hurt: 0,
      score: 0,
      accuracy: 0,
      best: 0,
      disabled: true,
      error:
        "WebGL 2 is unavailable. Enable graphics acceleration in your browser and reopen the game.",
    });
    throw e;
  }
}
const renderer = makeRenderer();
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
const { pick, lamps, rain, depot } = buildYard(scene),
  view = new T.Scene(),
  gunCam = new T.PerspectiveCamera(55, 1, 0.015, 4),
  models = weapons.map((_, i) => buildWeapon(i));
const campaign = createCampaign(scene, depot);
let sector = 0,
  exitOpen = false;
campaign.select(0);
lightDepot(scene, view);
models.forEach((m) => bevelPanels(m.gun));
const patrol = walkerModel(),
  escort = droneModel(true);
patrol.root.position.set(2, 0.96, 7.6);
patrol.root.rotation.y = -0.66;
escort.root.position.set(3, 2.8, 4);
escort.root.rotation.y = -0.63;
bevelPanels(patrol.root);
scene.add(patrol.root, escort.root);
let { gun, slide, mag, flash } = models[0];
gun.scale.setScalar(0.84);
view.add(gun, new T.HemisphereLight(0xe0efff, 0x707b85, 2.5));
const keyLight = new T.DirectionalLight(0xffdcac, 2.6);
keyLight.position.set(-2, 4, -2);
view.add(keyLight);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = gunCam.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  gunCam.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
const sound = new Sound(),
  keys = new Set<string>(),
  player = new T.Vector3(0, 0, 10),
  ray = new T.Ray(),
  dir = new T.Vector3(),
  tmp = new T.Vector3();
function collisionBounds() {
  return blocks.map(
    (b) =>
      new T.Box3(
        new T.Vector3(b.x - b.w / 2, 0, b.z - b.d / 2),
        new T.Vector3(b.x + b.w / 2, b.h, b.z + b.d / 2),
      ),
  );
}
let bounds = collisionBounds();
let mode: Mode = "menu",
  yaw = 0,
  pitch = 0,
  vy = 0,
  grounded = true,
  jump = false,
  hp = 100,
  ammo = 12,
  reload = 0,
  kick = 0,
  hit = 0,
  hurt = 0,
  score = 0,
  hits = 0,
  shots = 0,
  wave = 1,
  queued = 0,
  spawnTimer = 0,
  gate = 0,
  breather = 0,
  clock = 0,
  pickTimer = 0,
  notice = "",
  noticeTime = 0,
  spawned = 0,
  best = 0,
  lockPending = false;
try {
  best = Number(localStorage.getItem("last-shift.best")) || 0;
} catch {}
let slot = 0,
  magazines = [12, 28, 6],
  grenades = 2,
  aim = false,
  held = false,
  ads = 0,
  stance = 0,
  cooldown = 0,
  draw = 0,
  stride = 0,
  moving = false,
  beat = -1,
  chain = 0;
let music = true;
const muzzleLight = new T.PointLight(0xffba69, 0, 6);
scene.add(muzzleLight);
const beatLength = 60 / 120;
const projectileShape = new T.IcosahedronGeometry(1, 1);
type Shot = {
  mesh: T.Mesh;
  velocity: T.Vector3;
  time: number;
  grenade: boolean;
};
const projectiles: Shot[] = [];
function switchTo(n: number) {
  if (n === slot) return;
  magazines[slot] = ammo;
  view.remove(gun);
  slot = n;
  ({ gun, slide, mag, flash } = models[n]);
  gun.scale.setScalar(0.84);
  view.add(gun);
  ammo = magazines[n];
  reload = 0;
  draw = 0.22;
  held = false;
  kick = 0;
}
type Drone = ReturnType<typeof droneModel> & {
  walker: boolean;
  destination: T.Vector2;
  pathTime: number;
  heavy: boolean;
  health: number;
  state: "hunt" | "warn" | "charge" | "recover";
  timer: number;
  dx: number;
  dz: number;
  phase: number;
  blink: number;
};
const enemies: Drone[] = [],
  sparks: { mesh: T.Mesh; v: T.Vector3; life: number }[] = [];
const shard = new T.OctahedronGeometry(0.065);
function explode(pos: T.Vector3, n: number) {
  for (let i = 0; i < n; i++) {
    const mesh = new T.Mesh(shard, metal(i % 2 ? "#ffb74c" : "#ffead0", true));
    mesh.position.copy(pos);
    scene.add(mesh);
    sparks.push({
      mesh,
      v: new T.Vector3(
        Math.random() * 7 - 3.5,
        Math.random() * 5,
        Math.random() * 7 - 3.5,
      ),
      life: 0.16 + Math.random() * 0.23,
    });
  }
}
function announce(s: string, time = 1.7) {
  notice = s;
  noticeTime = time;
}
function updateHUD() {
  display({
    mode,
    sector,
    weapon: weapons[slot].name,
    grenades,
    chain,
    beat: clock % beatLength < 0.085,
    crouched: stance > 0.6,
    aimed: ads > 0.7,
    hp: Math.ceil(hp),
    ammo,
    wave,
    remaining: queued + enemies.length,
    reloading: reload > 0,
    notice: exitOpen
      ? exitHint()
      : breather > 0
        ? "WAVE CLEAR   /   NEXT WAVE IN " + Math.ceil(breather)
        : noticeTime > 0
          ? notice
          : "",
    hit: hit > 0,
    hurt: mode === "active" ? hurt * 0.75 : 0,
    score,
    accuracy: shots ? Math.round((hits / shots) * 100) : 0,
    best,
    error: uiError,
    disabled: false,
  });
}
function menu(m: Mode) {
  mode = m;
  keys.clear();
  held = aim = false;
  jump = false;
  if (document.pointerLockElement) document.exitPointerLock();
  const end = m === "dead" || m === "won";
  if (end) {
    best = Math.max(best, score);
    try {
      localStorage.setItem("last-shift.best", String(best));
    } catch {}
  }
  updateHUD();
}
function exitHint() {
  const dx = route[sector].exitX - player.x,
    dz = gateZ - player.z;
  const angle = Math.atan2(-dx, -dz) - yaw;
  const turn = ["AHEAD", "LEFT", "BEHIND", "RIGHT"][
    ((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4
  ];
  return (
    "EXIT " +
    turn +
    "  /  " +
    Math.round(Math.hypot(dx, dz)) +
    " m  /  " +
    route[sector + 1].name.toUpperCase()
  );
}
function selectSector(n: number) {
  sector = n;
  exitOpen = false;
  campaign.select(n);
  bounds = collisionBounds();
  renderer.shadowMap.needsUpdate = true;
  const [x, z] = route[n].med;
  pick.position.set(x, 0.76, z);
  pick.visible = true;
  pickTimer = 0;
}
function enterNextSector() {
  clearEffects();
  selectSector(sector + 1);
  player.set(0, 0, 20);
  yaw = pitch = vy = 0;
  grounded = true;
  jump = held = aim = false;
  keys.clear();
  ads = stance = kick = hurt = 0;
  look();
  wave++;
  waveStart();
  announce("ENTERING  /  " + route[sector].name.toUpperCase(), 2.2);
}
function waveStart() {
  grenades = Math.min(3, grenades + (wave > 1 ? 1 : 0));
  queued = 2 + wave * 2;
  spawned = 0;
  gate = wave === 1 ? 0 : (wave - 1) % 3;
  spawnTimer = 0.85;
  breather = 0;
  announce("WAVE 0" + wave + "   /   GATE 0" + (gate + 1), 2);
}
function clearEffects() {
  while (traces.length) clearTrace(traces.length - 1);
  for (const a of enemies) scene.remove(a.root);
  enemies.length = 0;
  for (const r of rings) scene.remove(r.mesh);
  rings.length = 0;
  for (const p of sparks) scene.remove(p.mesh);
  sparks.length = 0;
  for (const p of projectiles) scene.remove(p.mesh);
  projectiles.length = 0;
}
function reset() {
  clearEffects();
  selectSector(0);
  player.set(0, 0, 10);
  yaw =
    pitch =
    vy =
    reload =
    kick =
    hit =
    hurt =
    score =
    hits =
    shots =
    clock =
    pickTimer =
      0;
  grounded = true;
  switchTo(0);
  magazines = [12, 28, 6];
  held = aim = false;
  grenades = 2;
  beat = -1;
  ads = stance = cooldown = draw = stride = chain = 0;
  muzzleLight.intensity = 0;
  camera.fov = 72;
  camera.updateProjectionMatrix();
  hp = 100;
  ammo = 12;
  wave = 1;
  pick.visible = true;
  waveStart();
}
async function play() {
  if (lockPending) return;
  lockPending = true;
  sound.start();
  try {
    await canvas.requestPointerLock();
    if (document.pointerLockElement !== canvas) throw Error();
    if (mode !== "paused") reset();
    mode = "active";
    uiError = "";
    updateHUD();
  } catch {
    uiError =
      "Mouse capture was blocked. Click again, or open the game in its own browser tab.";
  } finally {
    lockPending = false;
    updateHUD();
  }
}
document.addEventListener("pointerlockchange", () => {
  if (mode === "active" && document.pointerLockElement !== canvas)
    menu("paused");
});
addEventListener("blur", () => {
  if (mode === "active") menu("paused");
});
addEventListener("mousemove", (e) => {
  if (mode === "active") {
    yaw -= e.movementX * 0.0022 * (1 - 0.46 * ads);
    pitch = T.MathUtils.clamp(
      pitch - e.movementY * 0.0022 * (1 - 0.46 * ads),
      -1.47,
      1.47,
    );
  }
});
addEventListener("keydown", (e) => {
  if (mode !== "active") return;
  if (["Space", "Tab", "ArrowUp", "ArrowDown"].includes(e.code))
    e.preventDefault();
  if (e.code === "Escape") {
    menu("paused");
    return;
  }
  keys.add(e.code);
  if (e.repeat) return;
  if (["Digit1", "Digit2", "Digit3"].includes(e.code))
    switchTo(Number(e.code.slice(-1)) - 1);
  if (e.code === "KeyG" && grenades > 0) {
    look();
    const v = camera.getWorldDirection(new T.Vector3());
    launch(
      camera.position.clone().addScaledVector(v, 0.4),
      v.multiplyScalar(16).add(new T.Vector3(0, 4, 0)),
      true,
    );
    grenades--;
    sound.tone(410, 730, 0.09, 0.09);
  }
  if (e.code === "KeyM") {
    music = !music;
    announce(music ? "SOUNDTRACK ON" : "SOUNDTRACK OFF");
  }
  if (e.code === "Space") jump = true;
  if (e.code === "KeyR" && !reload && ammo < weapons[slot].capacity) {
    reload = weapons[slot].reload;
    sound.tone(310, 120, 0.07, 0.09, "triangle");
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
function look() {
  camera.position.copy(player);
  camera.position.y += 1.58 - 0.82 * stance;
  camera.rotation.order = "YXZ";
  camera.rotation.set(pitch, yaw, 0);
}
function fire() {
  if (mode !== "active" || reload || draw > 0 || cooldown > 0) return;
  if (!ammo) {
    if (!held || slot !== 1) sound.tone(180, 80, 0.04, 0.07, "square");
    return;
  }
  ammo--;
  shots++;
  kick = 1;
  cooldown = weapons[slot].interval;
  look();
  sound.fire();
  if (slot)
    sound.tone(
      slot === 1 ? 620 : 105,
      slot === 1 ? 160 : 31,
      slot === 1 ? 0.08 : 0.31,
      0.16,
      "triangle",
    );
  const phase = clock % beatLength,
    onBeat = Math.min(phase, beatLength - phase) < 0.095;
  let landed = false;
  for (let i = 0; i < weapons[slot].pellets; i++) {
    camera.getWorldDirection(dir);
    if (i) {
      const spread = (ads ? 0.045 : 0.085) * Math.sqrt(i / 6),
        angle = i * 2.4;
      dir
        .add(
          new T.Vector3(
            Math.cos(angle) * spread,
            Math.sin(angle) * spread,
            0,
          ).applyQuaternion(camera.quaternion),
        )
        .normalize();
    }
    ray.set(camera.position, dir);
    let nearest = 85,
      enemy: Drone | undefined;
    for (const b of bounds)
      if (ray.intersectBox(b, tmp))
        nearest = Math.min(nearest, tmp.distanceTo(ray.origin));
    for (const a of enemies) {
      a.root.updateMatrixWorld(true);
      const contact = new T.Raycaster(
        ray.origin,
        dir,
        0,
        nearest,
      ).intersectObject(a.root, true)[0];
      if (contact && contact.distance < nearest) {
        nearest = contact.distance;
        enemy = a;
      }
    }
    if (i === 0) {
      const start = camera.position
        .clone()
        .add(
          new T.Vector3(0.13 * (1 - ads), -0.11, -0.48).applyQuaternion(
            camera.quaternion,
          ),
        );
      const end = ray.at(nearest, new T.Vector3());
      const line = new T.Line(
        new T.BufferGeometry().setFromPoints([start, end]),
        traceMaterials[slot],
      );
      scene.add(line);
      traces.push({ line, time: 0.045 });
    }
    if (nearest < 85) explode(ray.at(nearest, tmp), enemy ? 3 : 1);
    if (enemy) {
      landed = true;
      strike(enemy, 1);
    }
  }
  if (landed) {
    hits++;
    hit = 0.16;
    chain = onBeat ? Math.min(12, chain + 1) : 0;
    if (onBeat) score += chain * 10;
    sound.tone(onBeat ? 1220 : 930, 530, 0.075, 0.065, "triangle");
  } else chain = 0;
  updateHUD();
}
function strike(a: Drone, n: number) {
  a.health -= n;
  a.blink = 0.14;
  if (a.health > 0) return;
  score += a.walker ? 190 : a.heavy ? 260 : 100;
  explode(a.root.position, 14);
  scene.remove(a.root);
  enemies.splice(enemies.indexOf(a), 1);
}
function launch(pos: T.Vector3, velocity: T.Vector3, grenade: boolean) {
  const mesh = new T.Mesh(
    projectileShape,
    metal(grenade ? "#82ffe7" : "#ff44ae", true),
  );
  mesh.scale.setScalar(grenade ? 0.19 : 0.135);
  mesh.position.copy(pos);
  scene.add(mesh);
  projectiles.push({ mesh, velocity, time: grenade ? 1.18 : 3.5, grenade });
}
function stepProjectiles(dt: number) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i],
      pos = p.mesh.position;
    const next = pos.clone().addScaledVector(p.velocity, dt);
    if (p.grenade) {
      p.velocity.y -= 13 * dt;
      if (next.y < 0.16) {
        next.y = 0.16;
        p.velocity.y = Math.abs(p.velocity.y) * 0.36;
        p.velocity.x *= 0.84;
        p.velocity.z *= 0.84;
      }
    }
    const wall = bounds.some((b) => b.containsPoint(next));
    if (!wall) pos.copy(next);
    else if (p.grenade) {
      p.velocity.multiplyScalar(-0.32);
    } else p.time = 0;
    if (
      !p.grenade &&
      Math.hypot(pos.x - player.x, pos.z - player.z) < 0.48 &&
      pos.y >= player.y &&
      pos.y < camera.position.y + 0.16
    ) {
      damage(8);
      p.time = 0;
    }
    p.time -= dt;
    if (p.time > 0) continue;
    if (p.grenade) {
      sound.tone(150, 25, 0.5, 0.36, "sawtooth");
      explode(pos, 48);
      const blast = new T.Mesh(projectileShape, blastMaterial);
      blast.position.copy(pos);
      scene.add(blast);
      rings.push({ mesh: blast, age: 0 });
      for (const a of [...enemies]) {
        const d = pos.distanceTo(a.root.position);
        if (d < 7.5) strike(a, d < 4.5 ? 8 : 3);
      }
    }
    scene.remove(p.mesh);
    projectiles.splice(i, 1);
  }
}
const blastMaterial = new T.MeshBasicMaterial({
  color: 0x7effe6,
  wireframe: true,
  transparent: true,
  opacity: 0.34,
});
const rings: { mesh: T.Mesh; age: number }[] = [];
canvas.onmousedown = (e) => {
  if (mode !== "active") return;
  if (e.button === 2) aim = true;
  if (e.button === 0) {
    held = true;
    fire();
  }
};
addEventListener("mouseup", (e) => {
  if (e.button === 2) aim = false;
  if (e.button === 0) held = false;
});
canvas.oncontextmenu = (e) => e.preventDefault();
function over(x: number, z: number, r: number, b: (typeof blocks)[number]) {
  return Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r;
}
function move(dt: number) {
  let x = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
    z = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
  const len = Math.hypot(x, z);
  if (len) {
    x /= len;
    z /= len;
  }
  moving = !!len;
  stance = T.MathUtils.damp(
    stance,
    keys.has("KeyC") || keys.has("ControlLeft") ? 1 : 0,
    15,
    dt,
  );
  ads = T.MathUtils.damp(ads, aim && !reload ? 1 : 0, 17, dt);
  const speed =
      stance > 0.3
        ? 3.1
        : ads > 0.4
          ? 4
          : keys.has("ShiftLeft") || keys.has("ShiftRight")
            ? 9.3
            : 6.3,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  if (jump && grounded) {
    vy = 7.95;
    grounded = false;
  }
  jump = false;
  if (len && grounded) stride += dt * speed * 1.65;
  const dx = (x * c + z * s) * speed * dt,
    dz = (-x * s + z * c) * speed * dt;
  function clear(x: number, z: number) {
    if (
      sector < route.length - 1 &&
      !campaign.passable() &&
      Math.abs(x - route[sector].exitX) < 2.12 &&
      Math.abs(z - gateZ) < 0.45
    )
      return false;
    return !blocks.some((b) => b.h > player.y + 0.015 && over(x, z, 0.28, b));
  }
  const nx = T.MathUtils.clamp(player.x + dx, -19.7, 19.7),
    nz = T.MathUtils.clamp(player.z + dz, -18.6, 31.5);
  if (clear(nx, player.z)) player.x = nx;
  if (clear(player.x, nz)) player.z = nz;
  let floor = 0;
  for (const b of blocks)
    if (b.h <= player.y + 0.02 && over(player.x, player.z, 0.275, b))
      floor = Math.max(floor, b.h);
  vy -= 20 * dt;
  player.y += vy * dt;
  if (player.y <= floor) {
    player.y = floor;
    vy = 0;
    grounded = true;
  } else grounded = false;
  look();
}
function spawn() {
  const heavy = wave >= 2 && (spawned + wave) % 3 === 0,
    walker = !heavy && (sector === 1 ? spawned % 2 === 0 : spawned % 3 === 1),
    model = walker ? walkerModel() : droneModel(heavy),
    [x, z] = gates[gate];
  model.root.position.set(x, walker ? 0.96 : 1.58, z);
  scene.add(model.root);
  enemies.push({
    ...model,
    walker,
    destination: new T.Vector2(x, z),
    pathTime: 0,
    heavy,
    health: walker ? 4 : heavy ? 5 : 2,
    state: "hunt",
    timer: 0,
    dx: 0,
    dz: 0,
    phase: Math.random() * 6,
    blink: 0,
  });
  queued--;
  spawned++;
  gate = (gate + 1) % gates.length;
  spawnTimer = Math.max(1.1, 3.1 - wave * 0.32);
}
function damage(n: number) {
  hp = Math.max(0, hp - n);
  hurt = 0.8;
  sound.tone(103, 38, 0.19, 0.18, "triangle");
  if (hp === 0) menu("dead");
}
function drones(dt: number) {
  for (const a of enemies) {
    const p = a.root.position,
      dx = player.x - p.x,
      dz = player.z - p.z,
      d = Math.hypot(dx, dz) || 0.001;
    a.timer -= dt;
    a.blink -= dt;
    a.animate(clock * (a.walker ? 5 : 8) + a.phase);
    if (a.walker) {
      a.root.rotation.y = Math.atan2(dx, dz);
      const origin = p.clone();
      origin.y += 0.35;
      const target = camera.position.clone().sub(origin),
        range = target.length();
      target.normalize();
      ray.set(origin, target);
      const visible = !bounds.some(
        (b) => ray.intersectBox(b, tmp) && tmp.distanceTo(origin) < range,
      );
      if (a.state === "warn" && a.timer <= 0) {
        const targetBolt = new T.Vector3(
          a.dx,
          a.root.userData.elevation,
          a.dz,
        ).multiplyScalar(10.5);
        launch(origin, targetBolt, false);
        if (sector === 2) {
          const up = new T.Vector3(0, 1, 0);
          for (const angle of [-0.16, 0.16])
            launch(origin, targetBolt.clone().applyAxisAngle(up, angle), false);
        }
        a.state = "recover";
        a.timer = 1.7;
      } else if (a.state === "recover" && a.timer <= 0) {
        a.state = "hunt";
      } else if (a.state === "hunt" && visible && range < 22 && a.timer <= 0) {
        a.dx = target.x;
        a.dz = target.z;
        a.root.userData.elevation = target.y;
        a.state = "warn";
        a.timer = 0.62;
        sound.tone(270, 470, 0.14, 0.045);
      }
      if (a.state === "hunt" && (!visible || range > 13)) {
        a.pathTime -= dt;
        if (a.pathTime <= 0) {
          a.destination.copy(nextFootstep(p, player));
          a.pathTime = 0.32;
        }
        const vx = a.destination.x - p.x,
          vz = a.destination.y - p.z,
          dist = Math.hypot(vx, vz);
        if (dist > 0.04) {
          const step = Math.min(dist, dt * 2.7);
          p.x += (vx / dist) * step;
          p.z += (vz / dist) * step;
        }
      }
      p.y = 0.96 + 0.035 * Math.sin(clock * 8 + a.phase);
      for (const e of a.eyes)
        e.material = metal(
          a.blink > 0 ? "#ffffff" : a.state === "warn" ? "#fff1af" : "#ff47ae",
          true,
        );
      continue;
    }
    let vx = 0,
      vz = 0;
    if (a.state === "hunt") {
      a.root.rotation.y = Math.atan2(dx, dz);
      if (a.heavy && d < 9 && a.timer <= 0) {
        a.state = "warn";
        a.timer = 0.82;
        a.dx = dx / d;
        a.dz = dz / d;
        sound.tone(320, 740, 0.32, 0.065, "sawtooth");
      } else {
        const speed = a.heavy ? 1.95 : 2.9 + wave * 0.21;
        vx = (dx / d) * speed;
        vz = (dz / d) * speed;
        if (
          !a.heavy &&
          d < 1.1 &&
          Math.abs(p.y - player.y - 1.3) < 1.35 &&
          a.timer <= 0
        ) {
          damage(9);
          a.timer = 1.1;
          if (mode !== "active") return;
        }
      }
    } else if (a.state === "warn" && a.timer <= 0) {
      a.state = "charge";
      a.timer = 0.69;
    } else if (a.state === "charge") {
      vx = a.dx * 16;
      vz = a.dz * 16;
      if (d < 1.3 && Math.abs(p.y - player.y - 1.3) < 1.3) {
        damage(22);
        a.timer = 0;
        if (mode !== "active") return;
      }
      if (
        a.timer <= 0 ||
        blocks.some(
          (b) => b.h > p.y - 0.2 && over(p.x + vx * dt, p.z + vz * dt, 0.45, b),
        ) ||
        Math.abs(p.x + vx * dt) > 20 ||
        p.z + vz * dt < -19 ||
        p.z + vz * dt > 32
      ) {
        a.state = "recover";
        a.timer = 1.55;
        vx = vz = 0;
      }
    } else if (a.state === "recover" && a.timer <= 0) {
      a.state = "hunt";
      a.timer = 1.4;
    }
    let target = player.y + 1.5 + Math.sin(clock * 3 + a.phase) * 0.14;
    if (a.state === "hunt") {
      for (const b of blocks) {
        if (
          over(p.x + vx * 0.4, p.z + vz * 0.4, 0.55, b) ||
          over(p.x, p.z, 0.5, b)
        )
          target = Math.max(target, b.h + 0.8);
        if (b.h + 0.45 > p.y && over(p.x + vx * dt, p.z + vz * dt, 0.48, b)) {
          vx = vz = 0;
        }
      }
      for (const other of enemies) {
        if (other === a) continue;
        let sx = p.x - other.root.position.x,
          sz = p.z - other.root.position.z,
          dd = Math.hypot(sx, sz);
        if (dd > 0 && dd < 1.25) {
          vx += (sx / dd) * (1.25 - dd) * 2;
          vz += (sz / dd) * (1.25 - dd) * 2;
        }
      }
    }
    p.x = T.MathUtils.clamp(p.x + vx * dt, -20, 20);
    p.z = T.MathUtils.clamp(p.z + vz * dt, -19, 32);
    p.y = T.MathUtils.damp(p.y, target, 4, dt);
    for (const eye of a.eyes)
      eye.material = metal(
        a.blink > 0
          ? "#ffffff"
          : a.state === "warn"
            ? Math.sin(clock * 35) > 0
              ? "#fff6a7"
              : "#e76a00"
            : a.state === "recover"
              ? "#5ae7ec"
              : a.heavy
                ? "#ffb53b"
                : "#ff433e",
        true,
      );
    a.root.rotation.z =
      a.state === "recover" ? 0.3 : Math.sin(clock * 4 + a.phase) * 0.035;
  }
}
const traceMaterials = ["#ffe5a9", "#73eeff", "#ffc592"].map(
  (color) =>
    new T.LineBasicMaterial({ color, transparent: true, opacity: 0.58 }),
);
const traces: { line: T.Line; time: number }[] = [];
function clearTrace(i: number) {
  const { line } = traces[i];
  scene.remove(line);
  line.geometry.dispose();
  traces.splice(i, 1);
}
function tick(dt: number) {
  for (let i = traces.length - 1; i >= 0; i--)
    if ((traces[i].time -= dt) <= 0) clearTrace(i);
  clock += dt;
  const lastZ = player.z;
  campaign.animate(exitOpen, dt);
  move(dt);
  if (
    exitOpen &&
    campaign.passable() &&
    Math.abs(player.x - route[sector].exitX) < 1.65 &&
    lastZ !== player.z &&
    (lastZ - gateZ) * (player.z - gateZ) <= 0
  ) {
    enterNextSector();
    return;
  }
  cooldown = Math.max(0, cooldown - dt);
  draw = Math.max(0, draw - dt);
  if (held && slot === 1 && ammo > 0) fire();
  stepProjectiles(dt);
  if (mode !== "active") return;
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.age += dt;
    r.mesh.scale.setScalar(0.3 + r.age * 32);
    if (r.age > 0.23) {
      scene.remove(r.mesh);
      rings.splice(i, 1);
    }
  }
  const pulse = Math.floor(clock / beatLength);
  if (pulse !== beat) {
    beat = pulse;
    if (music) {
      sound.tone(beat % 4 === 0 ? 95 : 69, 36, 0.14, 0.1);
      if (beat % 2) sound.tone(390, 135, 0.055, 0.045, "triangle");
      sound.tone(
        [110, 110, 131, 98][Math.floor(beat / 2) % 4],
        55,
        0.18,
        0.045,
        "triangle",
      );
    }
  }
  muzzleLight.position.copy(camera.position);
  muzzleLight.intensity = kick * kick * 3;
  camera.fov = 72 - ads * 21;
  camera.updateProjectionMatrix();
  kick = Math.max(0, kick - dt * 7.5);
  hit -= dt;
  hurt = Math.max(0, hurt - dt * 2.2);
  noticeTime -= dt;
  if (reload) {
    reload = Math.max(0, reload - dt);
    if (!reload) {
      ammo = weapons[slot].capacity;
      sound.tone(630, 220, 0.06, 0.09, "triangle");
    }
  }
  if (queued) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) spawn();
  }
  drones(dt);
  if (mode !== "active") return;
  if (!queued && !enemies.length) {
    if (wave === 5) {
      menu("won");
      return;
    }
    if (wave === route[sector].lastWave) {
      if (!exitOpen) {
        exitOpen = true;
        pickTimer = 0;
        pick.visible = true;
        sound.tone(330, 740, 0.45, 0.12, "triangle");
      }
    } else if (!breather) {
      breather = 4;
      pickTimer = 0;
      pick.visible = true;
    } else if ((breather -= dt) <= 0) {
      wave++;
      waveStart();
    }
  }
  if (pickTimer > 0) {
    pickTimer -= dt;
    pick.visible = pickTimer <= 0;
  }
  pick.rotation.y = clock;
  pick.position.y = 0.76 + Math.sin(clock * 2) * 0.1;
  if (pick.visible && hp < 100 && player.distanceTo(pick.position) < 1.7) {
    hp = Math.min(100, hp + 45);
    pick.visible = false;
    pickTimer = 17;
    announce("+45   /   MEDICAL SUPPLY");
    sound.tone(460, 860, 0.19, 0.13);
  }
  for (const [i, l] of lamps.entries())
    l.visible = !!queued && i === gate && Math.sin(clock * 15) > -0.3;
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.life -= dt;
    p.mesh.position.addScaledVector(p.v, dt);
    p.v.y -= 12 * dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      sparks.splice(i, 1);
    }
  }
}
let prev = performance.now(),
  acc = 0;
function frame(now: number) {
  const dt = Math.min(0.12, (now - prev) / 1000);
  prev = now;
  if (mode === "active") {
    acc += dt;
    while (acc >= 1 / 120 && mode === "active") {
      tick(1 / 120);
      acc -= 1 / 120;
    }
    updateHUD();
  } else acc = 0;
  patrol.root.visible = escort.root.visible = mode === "menu";
  if (mode === "menu") {
    escort.root.position.y = 2.8 + Math.sin(now * 0.0019) * 0.18;
    escort.root.rotation.z = Math.cos(now * 0.0014) * 0.1;
    escort.animate(now * 0.008);
    patrol.animate(Math.sin(now * 0.0009) * 0.3);
    camera.position.set(-3.7, 2.8, 13.5);
    camera.lookAt(4, 2, -9);
  }
  rain(mode === "menu" ? now / 1000 : clock);
  renderer.clear();
  renderer.render(scene, camera);
  if (mode === "active" || mode === "paused") {
    const load = reload
      ? Math.sin(Math.PI * (1 - reload / weapons[slot].reload))
      : 0;
    const bob = moving && grounded ? (1 - ads) * 0.013 : 0;
    gun.position.set(
      0.245 * (1 - ads) + Math.sin(stride) * bob,
      -0.216 +
        ads * (slot ? 0.09 : 0.112) -
        load * 0.14 -
        draw * 0.61 +
        Math.cos(stride * 2) * bob,
      -0.485 + kick * 0.055 - ads * 0.06,
    );
    gun.rotation.set(
      kick * 0.22 - load * 0.54,
      0.21 * (1 - ads),
      load * -0.73 - draw * 0.9,
    );
    slide.position.z = kick * 0.055;
    mag.position.y = -load * 0.23;
    flash.visible = kick > 0.69;
    flash.rotation.z = clock * 9;
    renderer.clearDepth();
    renderer.render(view, gunCam);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Read-only development telemetry for reproducible movement and encounter checks.
export function snapshot() {
  return {
    mode,
    sector,
    exitOpen,
    player: player.toArray(),
    yaw,
    pitch,
    slot,
    grenades,
    stance,
    ads,
    projectiles: projectiles.length,
    grounded,
    ammo,
    reload,
    hp,
    wave,
    score,
    shots,
    hits,
    queued,
    breather,
    best,
    enemies: enemies.map((a) => ({
      p: a.root.position.toArray(),
      state: a.state,
      heavy: a.heavy,
      walker: a.walker,
    })),
  };
}

updateHUD();
