import {
  Batch,
  V,
  tint,
  noise,
  rand,
  pick,
  tube,
  blob,
  leaf,
  box,
} from "./geometry.js";
export const W = 13.4,
  D = 12.4,
  front = D / 2,
  bed = -2.85;
export const pathZ = (x) => 1.05 + 0.84 * Math.sin(x * 0.47 + 0.2) - 0.16 * x;
export function height(x, z) {
  const d = z - pathZ(x),
    ridge = 2.6 / (1 + Math.exp((d + 2.05) * 2.2)),
    frontBank = 0.59 / (1 + Math.exp(-(d - 1.55) * 3));
  return (
    0.58 +
    0.095 * x +
    ridge +
    frontBank +
    0.09 * Math.sin(z + x * 0.8) +
    0.29 * (noise(x * 0.75, z * 0.75) - 0.5) +
    0.095 * (noise(2 * x, 2 * z) - 0.5) -
    0.085 * Math.exp(-((Math.abs(d) - 0.57) ** 2) / 0.053)
  );
}
export const ground = (x, z, dy = 0) => V(x, height(x, z) + dy, z);
const strata = ["#453a24", "#ac5334", "#977051", "#546969", "#515258"].map(
  (c) => tint(c),
);
function level(x, z, l) {
  const h = height(x, z),
    t = [1, 0.922, 0.685, 0.485, 0.285, 0][l],
    wave =
      l === 0 || l === 5
        ? 0
        : 0.1 * Math.sin(x * 1.24 + z * 0.77 + l) +
          0.075 * (noise(x * 1.1 + l, z) - 0.5);
  return bed + (h - bed) * t + wave;
}
const mouth = 1.75,
  cy = -1.49,
  cr = 0.44;
function cut(x, y) {
  return (
    y > cy - 0.26 &&
    Math.abs(x - mouth) < cr + 0.015 &&
    y < cy + Math.sqrt(Math.max(0, cr * cr - (x - mouth) ** 2))
  );
}
export function terrain(g, flora, wet, brass) {
  const nx = 88,
    nz = 80,
    rows = [];
  for (let j = 0; j <= nz; j++) {
    let row = [];
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * W,
        z = (j / nz - 0.5) * D,
        d = Math.abs(z - pathZ(x)),
        n = noise(x * 1.9, z * 1.9);
      const trail = tint("#995638")
        .lerp(tint("#c08053"), n)
        .multiplyScalar(0.78 + 0.22 * noise(x * 4, z * 3));
      const moss = tint("#3d4931")
        .lerp(tint("#78744b"), noise(x * 0.63, z * 0.82))
        .multiplyScalar(0.76 + n * 0.39);
      row.push(
        g.v(
          ground(x, z),
          trail.lerp(
            moss,
            Math.min(1, Math.max(0, (d - 0.79) * 1.45 + n * 0.35)),
          ),
          // Pooled moisture gathers in the ruts. Vertical exposures retain their dry finish.
          Math.min(
            1,
            0.19 + 0.59 * Math.exp(-((d - 0.55) ** 2) / 0.16) + 0.23 * n,
          ),
        ),
      );
    }
    rows.push(row);
  }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      g.quad(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1]);
  // Stratified vertical exposures. Grid boundaries share the surface-height function.
  for (let side = 0; side < 4; side++) {
    const horizontal = side % 2 === 0,
      length = horizontal ? W : D,
      n = horizontal ? nx : nz;
    const point = (t, out = 0) =>
      horizontal
        ? V((t - 0.5) * length, 0, (side === 0 ? 1 : -1) * (D / 2 + out))
        : V((side === 1 ? 1 : -1) * (W / 2 + out), 0, (t - 0.5) * length);
    for (let l = 0; l < 5; l++) {
      const section = [],
        ny = l === 0 ? 3 : l === 3 ? 10 : 6;
      for (let j = 0; j <= ny; j++) {
        const row = [];
        for (let i = 0; i <= n; i++) {
          const p = point(i / n),
            a = level(p.x, p.z, l),
            b = level(p.x, p.z, l + 1),
            f = j / ny;
          p.y = a + (b - a) * f;
          const n1 = noise(i * 0.18, l * 9 + j * 0.7),
            n2 = noise(i * 0.39, j * 1.8);
          row.push(
            g.v(
              p,
              strata[l]
                .clone()
                .multiplyScalar(
                  0.68 +
                    0.38 * n1 +
                    0.24 * n2 +
                    0.12 * (1 - f) -
                    0.15 * (j === ny),
                ),
            ),
          );
        }
        section.push(row);
      }
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < n; i++) {
          const p = point((i + 0.5) / n);
          let f = (j + 0.5) / ny;
          if (
            side === 0 &&
            cut(p.x, level(p.x, p.z, l) * (1 - f) + level(p.x, p.z, l + 1) * f)
          )
            continue;
          const ids = [
            section[j][i],
            section[j][i + 1],
            section[j + 1][i + 1],
            section[j + 1][i],
          ];
          g.quad(
            ...(side < 2 === (side === 0 || side === 3) ? ids.reverse() : ids),
          );
        }
    }
    for (let i = 0; i < 430; i++) {
      const f = rand(0.006, 0.994),
        p = point(f, 0.006),
        l = pick([0, 1, 1, 2, 2, 3, 4, 4]),
        top = level(p.x, p.z, l),
        bottom = level(p.x, p.z, l + 1);
      p.y = rand(bottom + 0.03, top - 0.03);
      if (
        side === 0 &&
        Math.abs(p.x - mouth) < 0.64 &&
        Math.abs(p.y - cy) < 0.67
      )
        continue;
      const length = rand(0.025, l === 4 ? 0.32 : 0.14),
        thickness = rand(0.008, l === 2 ? 0.072 : 0.036);
      const q = point(f, 0.012);
      q.y = p.y;
      blob(
        g,
        q,
        horizontal ? V(length, thickness, 0.023) : V(0.023, thickness, length),
        strata[l].clone().multiplyScalar(rand(0.55, 1.45)),
        { n: 5, rings: 2, rough: 0.19 },
      );
    }
    // Fine shale bedding breaks at offset joints; dark seams taper to zero.
    for (let vein = 0; vein < 64; vein++) {
      let f = rand(0.006, 0.97),
        depth = rand(0.06, 0.94),
        p = point(f, 0.01),
        fraction = rand(0.018, 0.084);
      let a, b;
      for (let k = 0; k < 5; k++) {
        const u = Math.min(0.999, f + (fraction * k) / 4),
          v = point(u, 0.013);
        v.y =
          bed +
          (level(v.x, v.z, 4) - bed) * depth +
          0.025 * Math.sin(vein + k * 0.7) +
          0.015 * k;
        const c = strata[4]
            .clone()
            .multiplyScalar(vein % 4 === 0 ? 1.46 : 0.59),
          i = g.v(v, c),
          j = g.v(
            v.clone().add(V(0, 0.015 * Math.sin((k * Math.PI) / 4), 0)),
            c,
          );
        if (k) g.quad(a, b, j, i);
        a = i;
        b = j;
      }
    }
    for (let i = 0; i < 70; i++) {
      const f = rand(0.01, 0.99),
        p = point(f, 0.018);
      p.y = height(p.x, p.z);
      let a = p;
      for (let k = 0; k < 3; k++) {
        const b = point(f + rand(-0.012, 0.012), 0.02);
        b.y = a.y - rand(0.05, 0.22);
        tube(g, a, b, 0.013 / (k + 1), 0.009 / (k + 1), tint("#423722"), 4);
        a = b;
      }
    }
  }
  box(g, V(0, bed - 0.012, 0), V(W, 0.024, D), tint("#454b42"));
  // Dark interior and wedge-shaped masonry around the tunnel mouth.
  const stone = tint("#8c917e");
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 13 + 0.009,
      b = ((i + 1) * Math.PI) / 13 - 0.009,
      ids = [];
    for (const z of [front + 0.072, front - 0.5])
      for (const [r, t] of [
        [cr, a],
        [cr + 0.18, a],
        [cr + 0.18, b],
        [cr, b],
      ])
        ids.push(
          g.v(
            V(mouth + r * Math.cos(t), cy + r * Math.sin(t), z),
            stone.clone().multiplyScalar(rand(0.78, 1.11)),
          ),
        );
    g.quad(...ids.slice(0, 4));
    g.quad(ids[0], ids[3], ids[7], ids[4]);
    g.quad(ids[1], ids[5], ids[6], ids[2]);
  }
  for (const sign of [-1, 1])
    box(
      g,
      V(mouth + sign * (cr + 0.09), cy - 0.13, front - 0.17),
      V(0.18, 0.27, 0.51),
      stone,
    );
  box(
    g,
    V(mouth, cy + 0.014, front - 0.49),
    V(cr * 2, 0.81, 0.03),
    tint("#202b29"),
  );
  for (let i = 0; i < 5; i++) {
    const x = mouth + rand(-0.32, 0.32);
    let a = V(x, cy - 0.2, front + 0.033);
    for (let j = 0; j < 7; j++) {
      const b = a.clone().add(V(rand(-0.045, 0.045), -0.15, 0.006));
      tube(wet, a, b, 0.014, 0.009, tint("#a3bfb1"), 4);
      a = b;
    }
  }
  // Wet boot impressions, leaf fragments, pebbles and brass.
  for (let i = 0; i < 55; i++) {
    const x = -6.4 + i * 0.237,
      z = pathZ(x) + Math.sin((i * Math.PI) / 2) * 0.21 + 0.29;
    blob(g, ground(x, z, 0.009), V(0.125, 0.019, 0.057), tint("#643b2c"), {
      n: 8,
      rings: 2,
      angle: Math.sin(i) * 0.22,
    });
  }
  for (let i = 0; i < 1450; i++) {
    const x = rand(-6.65, 6.65),
      z = rand(-6.15, 6.15),
      d = Math.abs(z - pathZ(x)),
      p = ground(x, z, 0.017),
      s = rand(0.035, 0.14);
    if (d < 1.05 || i % 5 === 0)
      blob(
        g,
        p,
        V(s, 0.36 * s, s * 0.69),
        tint(pick(["#705b43", "#98917a", "#493e2c", "#ba9265"])),
        { n: 5, rings: 2, rough: 0.16 },
      );
    else
      leaf(
        flora,
        p,
        V(rand(-1, 1), 0.03, rand(-1, 1)).normalize(),
        s * 1.6,
        0.026,
        tint(pick(["#6d5831", "#b28e4d", "#968044", "#46522d"])),
        0.012,
        0.002,
      );
  }
  for (const [cx, cz] of [
    [-2.1, pathZ(-2.1)],
    [0.9, pathZ(0.9)],
    [3.6, pathZ(3.6)],
  ]) {
    for (let i = 0; i < 14; i++) {
      const x = cx + rand(-0.52, 0.52),
        z = cz + rand(-0.47, 0.47),
        a = ground(x, z, 0.039);
      tube(
        brass,
        a,
        a.clone().add(V(rand(-0.046, 0.046), 0.008, 0.053)),
        0.012,
        0.012,
        tint("#d4a652"),
        6,
      );
    }
  }
}
