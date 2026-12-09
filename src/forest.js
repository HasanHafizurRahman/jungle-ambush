import { V, tint, rand, pick, tube, blob, leaf, box } from "./geometry.js";
import { ground, pathZ } from "./terrain.js";
const greens = [
  "#305c48",
  "#507b4b",
  "#78984f",
  "#387962",
  "#8ca559",
  "#255644",
];
const green = () => tint(pick(greens)),
  bark = tint("#6c6150");
function vine(g, start, end, sag, col, width) {
  let a = start;
  for (let j = 1; j <= 9; j++) {
    const f = j / 9,
      b = start.clone().lerp(end, f);
    b.y -= sag * Math.sin(Math.PI * f);
    b.x += 0.07 * Math.sin(f * 6);
    tube(g, a, b, width, width * 0.92, col, 5);
    a = b;
  }
}
function hardwood(g, f, x, z, h, r, banyan) {
  const p = ground(x, z, -0.08),
    mid = p.clone().add(V(0.13, h * 0.55, 0.07)),
    crown = p.clone().add(V(-0.27, h, 0.12));
  tube(g, p, mid, r, r * 0.72, bark, 11);
  tube(g, mid, crown, r * 0.73, r * 0.29, bark, 10);
  for (let j = 0; j < 10; j++) {
    const a = j * 0.628 + rand(-0.21, 0.21),
      dir = V(Math.cos(a), 0, Math.sin(a)),
      extent = rand(0.64, 1.22),
      base = ground(x + dir.x * extent, z + dir.z * extent, -0.025),
      up = p.clone().addScaledVector(dir, r * 0.67);
    up.y += rand(0.52, 1.25);
    const side = V(-dir.z, 0, dir.x),
      left = p
        .clone()
        .addScaledVector(dir, r * 0.82)
        .addScaledVector(side, 0.15),
      right = left.clone().addScaledVector(side, -0.3);
    const c = bark.clone().multiplyScalar(rand(0.68, 1.12)),
      v = [base, left, right, up].map((v) => g.v(v, c));
    g.face(v[0], v[1], v[3]);
    g.face(v[0], v[3], v[2]);
    tube(
      g,
      base,
      ground(x + dir.x * (extent + 0.28), z + dir.z * (extent + 0.28)),
      0.054,
      0.013,
      c,
      5,
    );
    const a1 = p.clone().addScaledVector(dir, r * 0.96),
      a2 = mid.clone().addScaledVector(dir, r * 0.71);
    tube(g, a1, a2, 0.018, 0.009, tint("#4e4c3b"), 4);
  }
  const ends = [];
  for (let k = 0; k < 7; k++) {
    const a = k * 2.399 + rand(-0.23, 0.23),
      from = mid.clone().lerp(crown, rand(0.02, 0.73)),
      end = crown
        .clone()
        .add(
          V(
            Math.cos(a) * rand(0.8, 1.65),
            rand(-0.6, 0.38),
            Math.sin(a) * rand(0.8, 1.65),
          ),
        );
    tube(g, from, end, r * 0.39, 0.057, bark, 7);
    ends.push(end);
    for (let j = 0; j < 4; j++) {
      const angle = a + j * 1.42,
        tip = end
          .clone()
          .add(
            V(Math.cos(angle) * 0.63, rand(0.05, 0.48), Math.sin(angle) * 0.63),
          );
      tube(g, end, tip, 0.055, 0.012, bark, 5);
      for (let k = 0; k < 12; k++) {
        const t = rand(0, 6.283),
          base = tip
            .clone()
            .add(V(rand(-0.43, 0.43), rand(-0.16, 0.18), rand(-0.43, 0.43)));
        leaf(
          f,
          base,
          V(Math.cos(t), rand(-0.43, 0.27), Math.sin(t)).normalize(),
          rand(0.4, 0.83),
          rand(0.13, 0.24),
          green(),
          0.1,
          0.07,
        );
      }
    }
    if (banyan && k % 2 === 0) {
      const low = end.clone().add(V(0.21, -rand(1.5, 2.6), 0.22));
      vine(g, end, low, 0.1, tint("#535638"), 0.021);
    }
  }
  vine(g, ends[1], ends[4], 1.26, tint("#5c5b3b"), 0.032);
}
function bamboo(g, f, x, z, h) {
  const group = ground(x, z, -0.07);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.399,
      lean = V(Math.cos(a), 0, Math.sin(a)),
      base = group.clone().addScaledVector(lean, rand(0.08, 0.35)),
      length = h * rand(0.59, 1.08),
      spread = rand(0.17, 0.96),
      broken = i === 2;
    const c = tint(pick(["#819350", "#86915a", "#728155", "#a19b5a"]));
    let prev = base;
    for (let j = 1; j <= 8; j++) {
      const v = j / 8,
        next = base.clone().addScaledVector(lean, spread * v * v);
      next.y += length * v;
      const r = 0.058 * (1 - 0.49 * v);
      tube(g, prev, next, r + 0.003, r, c, 6);
      tube(
        g,
        next.clone().add(V(0, -0.045, 0)),
        next,
        r + 0.009,
        r + 0.008,
        tint("#546a42"),
        6,
      );
      if (j >= 4 && (!broken || j === 4)) {
        const t = a + rand(-1.5, 1.5),
          dir = V(Math.cos(t), rand(0.1, 0.35), Math.sin(t)),
          tip = next.clone().addScaledVector(dir, rand(0.38, 0.79));
        tube(g, next, tip, 0.018, 0.004, c, 4);
        for (let s = 0; s < 9; s++) {
          let q = t + rand(-1, 1);
          leaf(
            f,
            next.clone().lerp(tip, s / 9),
            V(Math.cos(q), rand(-0.52, 0.24), Math.sin(q)),
            rand(0.24, 0.52),
            0.029,
            green(),
            0.08,
            0.065,
          );
        }
      }
      prev = next;
      if (broken && j === 4) {
        tube(
          g,
          next,
          next.clone().add(V(0.05, 0.19, 0.02)),
          0.033,
          0.003,
          tint("#d0b87c"),
          4,
        );
        break;
      }
    }
  }
}
function fern(f, p, scale) {
  const col = green();
  for (let k = 0; k < 7; k++) {
    const a = k * 0.898 + rand(-0.25, 0.25),
      dir = V(Math.cos(a), 0, Math.sin(a)),
      side = V(-dir.z, 0, dir.x),
      len = scale * rand(0.67, 1);
    const on = (t) => {
      const v = p.clone().addScaledVector(dir, t * len * 0.8);
      v.y += len * (0.64 * t + 0.31 * Math.sin(Math.PI * t));
      return v;
    };
    const b = on(0.54);
    // A two-sided ribbon is enough for these hairline stems at diorama scale.
    const end = on(1);
    const edges = [p, b, end].map((v, i) => {
      const width = (0.012 - i * 0.004) * scale;
      return [-1, 1].map((sign) =>
        f.v(v.clone().addScaledVector(side, width * sign), col, 0.012 * i),
      );
    });
    f.quad(edges[0][0], edges[1][0], edges[1][1], edges[0][1]);
    f.quad(edges[1][0], edges[2][0], edges[2][1], edges[1][1]);
    for (let j = 1; j < 7; j++) {
      let t = j / 7;
      for (let sign of [-1, 1]) {
        const d = dir
          .clone()
          .multiplyScalar(0.41)
          .addScaledVector(side, sign * 0.75);
        d.y = 0.14;
        const start = on(t),
          end = start
            .clone()
            .addScaledVector(
              d,
              len * (0.12 + 0.115 * Math.sin(t * Math.PI)) * (1 - 0.46 * t),
            );
        const w = 0.035 * scale,
          m = start.clone().lerp(end, 0.45),
          i = f.v(start, col),
          l = f.v(m.clone().addScaledVector(dir, w), col, 0.016),
          r = f.v(m.clone().addScaledVector(dir, -w), col, 0.016),
          tip = f.v(end, col.clone().multiplyScalar(1.13), 0.031);
        f.quad(i, l, tip, r);
      }
    }
  }
}
function taro(g, f, p, s) {
  for (let j = 0; j < 6; j++) {
    const a = j * 1.047 + rand(-0.3, 0.3),
      d = V(Math.cos(a), 0, Math.sin(a)),
      base = p.clone().addScaledVector(d, s * 0.29);
    base.y += s * rand(0.45, 0.86);
    tube(g, p, base, 0.015, 0.012, tint("#768b49"), 5);
    const len = s * rand(0.34, 0.69),
      col = green();
    d.y = -0.38;
    leaf(f, base, d, len, len * 0.37, col, len * 0.19, 0.055);
    for (let k of [-1, 1]) {
      let l = V(
        -d.x * 0.52 + d.z * k * 0.54,
        0.08,
        -d.z * 0.52 - d.x * k * 0.54,
      );
      leaf(f, base, l, len * 0.38, len * 0.15, col, 0.05, 0.04);
    }
  }
}
export const soldiers = [
  [-3.35, 0.26],
  [0.42, 0.65],
  [3.83, 0.37],
];
export const ridge = [
  [-4.85, -2.43],
  [-2.41, -2.79],
  [0.27, -2.76],
  [2.92, -2.56],
  [5.01, -2.26],
];
export const smokeAt = ground(2.35, pathZ(2.35) + 0.76, 0.09);
export function forest(g, f, props) {
  for (const [x, z, h, r, b] of [
    [-5.33, -2.87, 4.65, 0.31, true],
    [3.75, -4.99, 4.55, 0.33, true],
    [-1.84, -5.19, 3.75, 0.24, false],
    [-5.81, 4.26, 2.75, 0.25, false],
  ])
    hardwood(g, f, x, z, h, r, b);
  for (const [x, z, h] of [
    [-5.86, -0.27, 3.3],
    [-3.79, -4.92, 3.65],
    [0.08, -5.18, 4.3],
    [5.74, -3.52, 4],
    [5.59, 2.47, 2.7],
    [-5.47, 5.4, 1.83],
  ])
    bamboo(g, f, x, z, h);
  for (let i = 0; i < 148; i++) {
    const x = rand(-6.32, 6.32),
      z = rand(-5.9, 5.9);
    if (Math.abs(z - pathZ(x)) < 1.48) continue;
    const p = ground(x, z);
    if (i % 4 === 0) taro(g, f, p, rand(0.69, 1.24));
    else fern(f, p, rand(0.48, 1.12));
  }
  for (const [cx, d] of ridge) {
    for (let j = 0; j < 6; j++) {
      const x = cx + rand(-0.74, 0.77),
        z = pathZ(cx) + d + rand(-0.62, 0.5);
      if (j % 3 === 0) taro(g, f, ground(x, z), rand(0.72, 1.05));
      else fern(f, ground(x, z), rand(0.63, 1.16));
    }
  }
  for (let i = 0; i < 155; i++) {
    const x = rand(-6.43, 6.43),
      z = rand(-5.97, 5.97);
    if (Math.abs(z - pathZ(x)) < 1.22) continue;
    const p = ground(x, z);
    for (let k = 0; k < 5; k++) {
      const a = rand(0, 6.28);
      leaf(
        f,
        p,
        V(Math.cos(a) * 0.43, 0.73, Math.sin(a) * 0.43),
        rand(0.22, 0.48),
        0.021,
        green(),
        0.06,
        0.025,
      );
    }
  }
  const logCenter = ground(-3.46, pathZ(-3.46) - 0.47, 0.24),
    a = logCenter.clone().add(V(-1.18, -0.11, -0.23)),
    b = logCenter.clone().add(V(1.23, 0.11, 0.23));
  tube(g, a, b, 0.266, 0.224, tint("#504331"), 14);
  for (let i = 0; i < 19; i++) {
    const ang = i * 0.3307,
      dy = Math.cos(ang),
      dz = Math.sin(ang),
      start = a.clone().add(V(0, 0.264 * dy, 0.264 * dz)),
      end = b.clone().add(V(0, 0.224 * dy, 0.224 * dz));
    const c = tint(
        dy > 0.34 ? pick(["#748047", "#506135", "#88774b"]) : "#6b5037",
      ),
      mid = start
        .clone()
        .lerp(end, rand(0.33, 0.72))
        .add(V(0, rand(-0.035, 0.035), rand(-0.024, 0.024)));
    tube(g, start, mid, 0.012, 0.021, c, 4);
    tube(g, mid, end, 0.021, 0.005, c, 4);
  }
  for (let j = 0; j < 6; j++) {
    const p = b.clone().add(V(0.003 + j * 0.003, 0, 0));
    tube(
      g,
      p,
      p.clone().add(V(0.003, 0.0004, 0.0006)),
      0.211 - j * 0.032,
      0.211 - j * 0.032,
      tint(j % 2 ? "#96754d" : "#bd9d6b"),
      16,
    );
  }
  tube(
    g,
    logCenter,
    logCenter.clone().add(V(-0.23, 0.56, 0.18)),
    0.11,
    0.052,
    bark,
    6,
  );
  for (let [cx, d, s] of [
    [0.02, -0.38, 0.96],
    [3.95, -1.1, 0.57],
    [3.67, -3.85, 0.94],
    [-4.42, -3.56, 0.66],
    [5.13, -2.89, 0.76],
  ]) {
    for (let j = 0; j < 5; j++) {
      const x = cx + rand(-0.55, 0.55),
        z = pathZ(cx) + d + rand(-0.29, 0.29),
        r = s * rand(0.4, 1),
        p = ground(x, z, 0.15 * r);
      const firstStoneVertex = g.w.length;
      blob(
        g,
        p,
        V(r, r * 0.77, r * 0.72),
        tint(pick(["#626b61", "#788071", "#586357"])),
        { n: 8, rings: 4, rough: 0.21 },
      );
      g.w.fill(0.84, firstStoneVertex);
      blob(
        g,
        p.clone().add(V(0, r * 0.53, 0)),
        V(r * 0.66, r * 0.18, r * 0.54),
        tint("#77804c"),
        { n: 7, rings: 3, rough: 0.13 },
      );
    }
  }
  const root = ground(3.98, pathZ(3.98) - 0.45, 0.57);
  blob(
    g,
    root.clone().add(V(-0.12, -0.31, -0.14)),
    V(0.92, 0.49, 0.39),
    tint("#634534"),
    { n: 10, rings: 4, rough: 0.12 },
  );
  for (let j = 0; j < 9; j++) {
    const end = ground(root.x + rand(-0.95, 0.95), root.z + rand(-0.7, 0.7));
    vine(g, root, end, -0.1, bark, rand(0.031, 0.094));
  }
  const post = ground(-4.85, pathZ(-4.85) + 1.1);
  tube(g, post, post.clone().add(V(0.07, 1.31, 0.09)), 0.081, 0.066, bark, 6);
  box(
    g,
    post.clone().add(V(0.06, 1.15, 0.09)),
    V(0.81, 0.16, 0.08),
    tint("#908465"),
    -0.14,
  );
  const radio = ground(-0.87, pathZ(-0.87) + 0.82, 0.12);
  box(props, radio, V(0.17, 0.24, 0.1), tint("#344638"), 0.2);
  tube(
    props,
    radio,
    radio.clone().add(V(0.03, 0.4, 0.01)),
    0.011,
    0.004,
    tint("#292e24"),
    5,
  );
  box(
    props,
    radio.clone().add(V(0.24, -0.03, 0.08)),
    V(0.22, 0.16, 0.16),
    tint("#716648"),
    -0.18,
  );
  tube(
    props,
    smokeAt.clone().add(V(0, -0.08, 0)),
    smokeAt.clone().add(V(0, 0.11, 0)),
    0.072,
    0.065,
    tint("#7f8164"),
    10,
  );
  // Fill the open band between trunks and forest floor with drooping, split blades.
  // Each blade is one folded strip; the gaps along its margins are cut into the silhouette.
  for (const [x, z, h] of [
    [-5.7, -4.6, 2.6],
    [-4.5, -2.3, 1.9],
    [-2.9, -4.3, 2.8],
    [-0.65, -4.45, 2.3],
    [1.9, -4.6, 3.0],
    [4.9, -4.3, 2.5],
    [5.75, -1.5, 2.25],
    [-5.85, 2.5, 1.72],
    [5.55, 4.15, 1.38],
    [-3.7, 4.72, 1.15],
    [0.5, 4.72, 1.1],
    [2.7, 3.9, 0.95],
  ]) {
    const base = ground(x, z),
      crown = base.clone().add(V(0.1, h * 0.55, -0.08));
    tube(g, base, crown, 0.065 * h, 0.034 * h, tint("#586641"), 6);
    const offset = rand(0, 6.28);
    for (let j = 0; j < 8; j++) {
      const angle = offset + j * 2.4,
        dir = V(Math.cos(angle), 0, Math.sin(angle));
      const side = V(-dir.z, 0, dir.x),
        span = h * rand(0.49, 0.83),
        c = green();
      const stem = crown.clone().addScaledVector(dir, 0.2 * span);
      stem.y += rand(0.02, 0.21) * h;
      tube(g, crown, stem, 0.021, 0.012, c, 4);
      let prev;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8,
          mid = stem.clone().addScaledVector(dir, t * span);
        mid.y += span * (0.43 * Math.sin(t * Math.PI) - 0.36 * t * t);
        const w = span * 0.15 * Math.sin(t * Math.PI) ** 0.68;
        const l = mid
          .clone()
          .addScaledVector(side, -w * (k === 5 && j % 3 === 0 ? 0.21 : 1));
        const r = mid
          .clone()
          .addScaledVector(side, w * (k === 6 && j % 2 === 0 ? 0.25 : 1));
        l.y -= w * 0.6;
        r.y -= w * 0.42;
        // Ridged lateral veins break the highlight across each waxy blade.
        const rib = k % 2 === 0 ? 1 : 0.89;
        l.y -= w * (1 - rib);
        r.y -= w * (1 - rib);
        const row = [
          f.v(l, c.clone().multiplyScalar(rib), t * 0.07),
          f.v(mid, c.clone().multiplyScalar(1.23), t * 0.08),
          f.v(r, c.clone().multiplyScalar(0.76 * rib), t * 0.07),
        ];
        if (prev) {
          f.quad(prev[0], row[0], row[1], prev[1]);
          f.quad(prev[1], row[1], row[2], prev[2]);
        }
        prev = row;
      }
    }
  }
  // Climbing aroids cover stems at eye level while leaving the trail readable.
  for (const [x, z, h] of [
    [-5.33, -2.87, 3.8],
    [3.75, -4.99, 4.3],
    [-1.84, -5.19, 3.0],
    [-5.81, 4.26, 2.25],
  ]) {
    const base = ground(x, z);
    let last = base;
    for (let k = 1; k <= 26; k++) {
      const t = k / 26,
        a = t * 12,
        dir = V(Math.cos(a), 0, Math.sin(a)),
        p = base.clone().addScaledVector(dir, 0.27);
      p.y += t * h;
      tube(g, last, p, 0.021, 0.017, tint("#57623d"), 4);
      dir.y = -0.53;
      leaf(f, p, dir, 0.32 + 0.29 * t, 0.12 + 0.075 * t, green(), 0.14, 0.035);
      last = p;
    }
  }
  // Pendulous leaf chains connect the canopy islands above the open trail.
  for (const [x1, z1, h1, x2, z2, h2, sag] of [
    [-5.33, -2.87, 4.1, -1.84, -5.19, 3.2, 1.14],
    [-1.84, -5.19, 3.45, 3.75, -4.99, 3.77, 1.82],
    [3.75, -4.99, 3.85, 5.74, -3.52, 2.92, 0.83],
  ]) {
    const a = ground(x1, z1, h1),
      b = ground(x2, z2, h2);
    vine(g, a, b, sag, tint("#445a3c"), 0.023);
    for (let i = 1; i < 22; i++) {
      const t = i / 22,
        p = a.clone().lerp(b, t);
      p.y -= sag * Math.sin(Math.PI * t);
      p.x += 0.07 * Math.sin(t * 6);
      leaf(
        f,
        p,
        V(i % 2 ? 0.41 : -0.41, -0.72, 0.27),
        rand(0.23, 0.42),
        rand(0.06, 0.11),
        green(),
        0.065,
        0.031,
      );
    }
  }
}
