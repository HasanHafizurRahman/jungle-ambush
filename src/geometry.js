import * as T from "three/webgpu";
import {
  attribute,
  positionLocal,
  positionWorld,
  normalView,
  positionViewDirection,
  vec3,
  vec2,
  sin,
  texture,
  vertexColor,
  uniform,
  smoothstep,
  color,
  mix as mixNode,
} from "three/tsl";

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clock = uniform(0);
let seed = 147903;
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return a + ((b - a) * seed) / 4294967296;
}
export function pick(a) {
  return a[Math.floor(rand(0, a.length))];
}
export const tint = (hex, k = 1) => new T.Color(hex).multiplyScalar(k);
export const mix = (a, b, t) => a.clone().lerp(b, t);
export function noise(x, z) {
  const hash = (a, b) => {
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const a = Math.floor(x),
    b = Math.floor(z);
  let u = x - a,
    v = z - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    (1 - u) * ((1 - v) * hash(a, b) + v * hash(a, b + 1)) +
    u * ((1 - v) * hash(a + 1, b) + v * hash(a + 1, b + 1))
  );
}
const texSize = 128,
  data = new Uint8Array(texSize * texSize * 4);
for (let z = 0; z < texSize; z++)
  for (let x = 0; x < texSize; x++) {
    const p = (z * texSize + x) * 4,
      n =
        27 +
        rand(0, 78) +
        74 * noise(x * 0.39, z * 0.39) +
        67 * noise(x * 0.09, z * 0.09) +
        17 * Math.sin(x * 0.27 + 4 * noise(x * 0.07, z * 0.19));
    data.set(
      [
        n,
        n,
        255 *
          (0.67 * noise(x * 0.083, z * 0.09) +
            0.33 * noise(x * 0.23, z * 0.21)),
        255,
      ],
      p,
    );
  }
const grain = new T.DataTexture(data, texSize, texSize);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.generateMipmaps = true;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.magFilter = T.LinearFilter;
grain.needsUpdate = true;

export function surface({
  wind = false,
  roughness = 0.84,
  metalness = 0,
  grainy = true,
  cloth = false,
  wetGround = false,
} = {}) {
  const m = new T.MeshStandardNodeMaterial({
    side: T.DoubleSide,
    roughness,
    metalness,
  });
  const p = positionWorld;
  m.colorNode = grainy
    ? vertexColor().rgb.mul(
        texture(
          grain,
          vec2(p.x.add(p.y.mul(0.47)), p.z.add(p.y.mul(0.82))).mul(0.76),
        )
          .r.mul(1.1)
          .add(0.48),
      )
    : vertexColor().rgb;
  if (wind || wetGround) {
    const wetness = wind ? uniform(0.77) : attribute("sway", "float");
    const grazing = normalView
      .dot(positionViewDirection)
      .abs()
      .oneMinus()
      .pow(3);
    m.roughnessNode = mixNode(roughness, 0.23, wetness);
    m.colorNode = m.colorNode.mul(wetness.mul(-0.25).add(1));
    // A cool reflection of the overcast sky using the surface normal; no reflection pass.
    m.emissiveNode = color("#adc9bf").mul(grazing.mul(wetness).mul(0.23));
  }
  if (cloth) {
    const uv = vec2(
      positionLocal.x.add(positionLocal.z.mul(0.68)),
      positionLocal.y.add(positionLocal.z.mul(0.44)),
    ).mul(1.93);
    const mottle = texture(grain, uv).b;
    const pattern = mixNode(
      mixNode(
        color("#4a573c"),
        color("#8c8755"),
        smoothstep(0.42, 0.47, mottle),
      ),
      color("#3a4536"),
      smoothstep(0.58, 0.62, mottle),
    );
    m.colorNode = mixNode(m.colorNode, pattern, attribute("sway", "float"));
  }
  if (wind) {
    const w = attribute("sway", "float"),
      phase = positionLocal.x
        .mul(0.86)
        .add(positionLocal.z.mul(0.61))
        .add(clock.mul(1.8));
    m.positionNode = positionLocal.add(
      vec3(
        sin(phase).mul(w),
        sin(phase.mul(1.34)).mul(w).mul(0.21),
        sin(phase.add(1.9)).mul(w).mul(0.46),
      ),
    );
  }
  return m;
}

// A bucket becomes one indexed mesh, regardless of how many forms it contains.
export class Batch {
  constructor() {
    this.p = [];
    this.c = [];
    this.w = [];
    this.i = [];
  }
  v(p, col, w = 0) {
    const i = this.p.length / 3;
    this.p.push(p.x, p.y, p.z);
    this.c.push(col.r, col.g, col.b);
    this.w.push(w);
    return i;
  }
  face(a, b, c) {
    this.i.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.i.push(a, b, d, b, c, d);
  }
  mesh(material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute("sway", new T.Float32BufferAttribute(this.w, 1));
    g.setIndex(this.i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return new T.Mesh(g, material);
  }
}
export function tube(g, a, b, r, s, col, n = 7, w = 0) {
  const axis = b.clone().sub(a).normalize(),
    u = V(Math.abs(axis.y) > 0.85 ? 1 : 0, Math.abs(axis.y) > 0.85 ? 0 : 1, 0)
      .cross(axis)
      .normalize(),
    v = axis.clone().cross(u);
  const bot = [],
    top = [];
  for (let j = 0; j < n; j++) {
    const t = (j * 2 * Math.PI) / n,
      d = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)),
      c = col.clone().multiplyScalar(0.91 + 0.09 * Math.cos(t));
    bot.push(g.v(a.clone().addScaledVector(d, r), c));
    top.push(g.v(b.clone().addScaledVector(d, s), c, w));
  }
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    g.quad(bot[j], bot[k], top[k], top[j]);
    if (r > 0.04 && j > 0 && j < n - 1) {
      g.face(top[0], top[j], top[k]);
      g.face(bot[0], bot[k], bot[j]);
    }
  }
}
export function blob(
  g,
  pos,
  sz,
  col,
  { n = 9, rings = 5, tilt = 0, angle = 0, rough = 0 } = {},
) {
  const rows = [];
  const rotate = new T.Euler(tilt, angle, 0, "YXZ");
  for (let j = 0; j <= rings; j++) {
    const lat = (j / rings - 0.5) * Math.PI,
      row = [];
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        q = 1 + rand(-rough, rough),
        v = V(
          Math.cos(a) * Math.cos(lat) * sz.x * q,
          Math.sin(lat) * sz.y * q,
          Math.sin(a) * Math.cos(lat) * sz.z * q,
        )
          .applyEuler(rotate)
          .add(pos);
      row.push(
        g.v(
          v,
          col
            .clone()
            .multiplyScalar((0.73 + (0.27 * j) / rings) * rand(0.97, 1.03)),
        ),
      );
    }
    rows.push(row);
  }
  for (let j = 1; j <= rings; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      if (j === 1) g.face(rows[0][i], rows[j][i], rows[j][k]);
      else if (j === rings) g.face(rows[j - 1][i], rows[j][i], rows[j - 1][k]);
      else g.quad(rows[j - 1][i], rows[j][i], rows[j][k], rows[j - 1][k]);
    }
}
export function box(g, p, s, col, rot = 0) {
  const verts = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ].map(([x, y, z]) =>
    V((x * s.x) / 2, (y * s.y) / 2, (z * s.z) / 2)
      .applyAxisAngle(V(0, 1, 0), rot)
      .add(p),
  );
  for (const face of [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 4, 7, 3],
    [1, 2, 6, 5],
    [3, 7, 6, 2],
    [0, 1, 5, 4],
  ])
    g.quad(...face.map((i) => g.v(verts[i], col)));
}
export function leaf(g, base, dir, len, width, col, bend = 0.15, sway = 0.04) {
  const side = V(dir.z, 0, -dir.x).normalize(),
    root = g.v(base, col),
    rows = [];
  if (width < 0.036) {
    const mid = base.clone().addScaledVector(dir, len * 0.44);
    mid.y += bend;
    const left = g.v(
      mid.clone().addScaledVector(side, -width),
      col,
      sway * 0.4,
    );
    const right = g.v(
      mid.addScaledVector(side, width),
      col.clone().multiplyScalar(0.83),
      sway * 0.4,
    );
    const tip = g.v(base.clone().addScaledVector(dir, len), col, sway);
    g.quad(root, left, tip, right);
    return;
  }
  for (const f of [0.32, 0.67]) {
    const w = Math.sin(Math.PI * f) ** 0.8 * width,
      mid = base.clone().addScaledVector(dir, len * f);
    mid.y += bend * Math.sin(Math.PI * f);
    const left = mid.clone().addScaledVector(side, -w),
      right = mid.clone().addScaledVector(side, w);
    left.y -= w * 0.3;
    right.y -= w * 0.5;
    rows.push([
      g.v(left, col.clone().multiplyScalar(0.72), sway * f),
      g.v(mid, col.clone().multiplyScalar(1.19), sway * f),
      g.v(right, col, sway * f),
    ]);
  }
  const [a, b] = rows,
    tip = g.v(base.clone().addScaledVector(dir, len), col, sway);
  g.face(root, a[0], a[1]);
  g.face(root, a[1], a[2]);
  g.quad(a[0], b[0], b[1], a[1]);
  g.quad(a[1], b[1], b[2], a[2]);
  g.face(b[0], tip, b[1]);
  g.face(b[1], tip, b[2]);
}
