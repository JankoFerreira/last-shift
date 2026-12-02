import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.095);
export function bevelPanels(model: T.Object3D) {
  model.traverse((o) => {
    if (o instanceof T.Mesh && o.geometry.type === "BoxGeometry")
      o.geometry = bevel;
  });
}

export function lightDepot(scene: T.Scene, view: T.Scene) {
  // An equirectangular dusk sky also supplies specular highlights on painted steel.
  const w = 512,
    h = 256,
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [p, color] of [
    [0, "#091627"],
    [0.32, "#233d59"],
    [0.49, "#947b75"],
    [0.55, "#455762"],
    [1, "#192831"],
  ] as const)
    g.addColorStop(p, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  let seed = 918;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 440; i++) {
    const x = rand() * w,
      y = 34 + rand() * 82;
    ctx.fillStyle = "rgba(25,39,58,.085)";
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + rand() * 52, 1 + rand() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = "rgba(221,230,247,.48)";
    ctx.fillRect(rand() * w, rand() * 65, 0.75, 0.75);
  }
  const sky = new T.CanvasTexture(c);
  sky.mapping = T.EquirectangularReflectionMapping;
  sky.colorSpace = T.SRGBColorSpace;
  scene.background = sky;
  scene.environment = sky;
  view.environment = sky;
  view.environmentIntensity = 1.3;
  const water = new Reflector(new T.PlaneGeometry(45, 55), {
    textureWidth: 384,
    textureHeight: 224,
    clipBias: 0.004,
    multisample: 0,
  });
  const mat = water.material as T.ShaderMaterial;
  mat.vertexShader =
    "varying vec2 slab;\n" +
    mat.vertexShader.replace("vUv =", "slab=position.xy;vUv =");
  mat.fragmentShader =
    "varying vec2 slab;\n" +
    mat.fragmentShader
      .replace(
        "vec4 base = texture2DProj( tDiffuse, vUv );",
        `vec2 uv=vUv.xy/vUv.w;
 float puddleMask=sin(slab.x*.82+sin(slab.y*.49))+sin(slab.y*1.15+slab.x*.3)+.45*sin(slab.x*3.5-slab.y*2.1);
 uv.y+=.0009*sin(slab.y*37.+slab.x*4.);vec4 base=texture2D(tDiffuse,uv);`,
      )
      .replace(
        "vec4( blendOverlay( base.rgb, color ), 1.0 )",
        "vec4(base.rgb, .035+.39*smoothstep(.3,1.5,puddleMask))",
      );
  mat.transparent = true;
  mat.depthWrite = false;
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.008, 6);
  scene.add(water);
}
