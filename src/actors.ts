import * as T from "three";
import { box, metal } from "./yard";
export function gunModel() {
  const gun = new T.Group(),
    slide = new T.Group(),
    mag = new T.Group();
  gun.add(slide, mag);
  box(gun, 0, 0, 0, 0.123, 0.081, 0.37, "#39444b");
  box(slide, 0, 0.064, -0.018, 0.132, 0.088, 0.404, "#61717a");
  box(slide, 0, 0.111, -0.035, 0.091, 0.012, 0.364, "#788993");
  const grip = box(gun, 0, -0.117, 0.107, 0.112, 0.218, 0.128, "#292e31");
  grip.rotation.x = -0.19;
  box(mag, 0, -0.233, 0.129, 0.128, 0.028, 0.135, "#5d6568");
  box(gun, 0, -0.088, -0.011, 0.039, 0.026, 0.124, "#414c50");
  box(gun, 0, -0.045, -0.073, 0.041, 0.102, 0.026, "#444f54");
  for (let i = 0; i < 7; i++)
    for (const side of [-1, 1])
      box(
        slide,
        side * 0.067,
        0.059,
        0.06 + i * 0.016,
        0.005,
        0.064,
        0.005,
        "#34414a",
      );
  box(slide, 0, 0.125, -0.184, 0.016, 0.025, 0.024, "#bdeed0", true);
  for (const s of [-1, 1])
    box(slide, s * 0.044, 0.12, 0.15, 0.022, 0.023, 0.024, "#34414a");
  box(slide, 0, 0.071, -0.223, 0.066, 0.047, 0.012, "#1a2228");
  const hand = box(gun, 0.032, -0.126, 0.152, 0.155, 0.118, 0.158, "#4d5958");
  hand.rotation.x = -0.22;
  for (let i = 0; i < 3; i++)
    box(gun, -0.025, -0.089 - i * 0.034, 0.065, 0.128, 0.031, 0.05, "#3d4949");
  const sleeve = box(gun, 0.07, -0.205, 0.32, 0.178, 0.155, 0.36, "#354852");
  sleeve.rotation.x = 0.3;
  sleeve.rotation.y = 0.18;
  const flash = new T.Mesh(new T.OctahedronGeometry(1), metal("#ffe8a3", true));
  flash.position.set(0, 0.062, -0.32);
  flash.scale.set(0.09, 0.094, 0.17);
  gun.add(flash);
  flash.visible = false;
  return { gun, slide, mag, flash };
}
const orb = new T.SphereGeometry(1, 12, 8),
  ring = new T.TorusGeometry(1, 0.11, 5, 14);
export function droneModel(heavy: boolean) {
  const root = new T.Group(),
    body = new T.Mesh(orb, metal(heavy ? "#ac7743" : "#a2b4b9"));
  body.scale.set(heavy ? 0.78 : 0.46, heavy ? 0.47 : 0.27, heavy ? 0.64 : 0.43);
  root.add(body);
  const eyes: T.Mesh[] = [],
    blades: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    box(
      root,
      s * (heavy ? 0.63 : 0.39),
      0.07,
      0,
      heavy ? 0.8 : 0.6,
      0.09,
      0.12,
      "#536370",
    );
    for (const t of [-1, 1]) {
      const rotor = new T.Mesh(ring, metal("#687c86"));
      const size = heavy ? 0.38 : 0.26;
      rotor.scale.setScalar(size);
      rotor.rotation.x = Math.PI / 2;
      rotor.position.set(s * (heavy ? 0.81 : 0.55), 0.14, t * 0.31);
      root.add(rotor);
      blades.push(
        box(
          root,
          rotor.position.x,
          0.14,
          t * 0.31,
          size * 1.65,
          0.025,
          0.085,
          "#9aa9a9",
        ),
      );
      eyes.push(
        box(
          root,
          rotor.position.x,
          0.18,
          t * 0.31,
          0.12,
          0.06,
          0.09,
          heavy ? "#ffb53b" : "#ff433e",
          true,
        ),
      );
    }
  }
  const eye = box(
    root,
    0,
    0.02,
    heavy ? 0.6 : 0.39,
    heavy ? 0.85 : 0.53,
    0.14,
    0.1,
    heavy ? "#ffb53b" : "#ff433e",
    true,
  );
  eyes.push(eye);
  box(root, 0, -0.18, 0, 0.22, 0.16, 0.33, "#39434a");
  return {
    root,
    eyes,
    animate: (t: number) =>
      blades.forEach((b, i) => (b.rotation.y = t * 9 * (i % 2 ? 1 : -1))),
  };
}
export class Sound {
  ctx?: AudioContext;
  noise?: AudioBuffer;
  start() {
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume().catch(() => {});
      if (!this.noise) {
        this.noise = this.ctx.createBuffer(
          1,
          Math.ceil(this.ctx.sampleRate * 0.2),
          this.ctx.sampleRate,
        );
        const a = this.noise.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
    } catch {}
  }
  tone(
    f: number,
    end: number,
    d: number,
    vol: number,
    type: OscillatorType = "sine",
  ) {
    const c = this.ctx;
    if (!c) return;
    const o = c.createOscillator(),
      v = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(end, c.currentTime + d);
    v.gain.setValueAtTime(vol, c.currentTime);
    v.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d);
    o.connect(v).connect(c.destination);
    o.start();
    o.stop(c.currentTime + d);
  }
  fire() {
    const c = this.ctx;
    if (!c || !this.noise) return;
    const b = c.createBufferSource(),
      v = c.createGain(),
      f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(9300, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(600, c.currentTime + 0.11);
    v.gain.setValueAtTime(0.52, c.currentTime);
    v.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
    b.buffer = this.noise;
    b.connect(f).connect(v).connect(c.destination);
    b.start();
    this.tone(175, 42, 0.14, 0.33);
  }
}
