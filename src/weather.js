import * as T from "three/webgpu";
import {
  positionLocal,
  positionWorld,
  positionViewDirection,
  normalView,
  vec2,
  vec3,
  sin,
  fract,
  smoothstep,
  attribute,
  color,
} from "three/tsl";
import { Batch, V, tint, rand, blob, tube, clock } from "./geometry.js";
import { pathZ, ground, height } from "./terrain.js";
import { smokeAt } from "./forest.js";
import { pose } from "./figures.js";

export function water(scene, stones) {
  const g = new Batch(),
    c = tint("#779c99");
  for (const [x, offset, length, width] of [
    [-4.02, 0.4, 1.03, 0.25],
    [-1.35, -0.02, 0.92, 0.31],
    [1.5, -0.1, 0.97, 0.27],
    [4.63, 0.32, 0.68, 0.22],
  ]) {
    const z = pathZ(x) + offset,
      p = ground(x, z, 0.049),
      mid = g.v(p, c),
      rings = [];
    for (let j = 1; j <= 4; j++) {
      const row = [];
      for (let k = 0; k < 42; k++) {
        const a = (k / 42) * Math.PI * 2,
          r = (j / 4) * (1 + 0.08 * Math.sin(a * 5) + 0.055 * Math.cos(3 * a)),
          dx = length * r * Math.cos(a),
          dz = width * r * Math.sin(a);
        row.push(g.v(ground(x + dx, z + dz, 0.051), c));
      }
      rings.push(row);
    }
    for (let k = 0; k < 42; k++) {
      const n = (k + 1) % 42;
      g.face(mid, rings[0][n], rings[0][k]);
      for (let j = 1; j < 4; j++)
        g.quad(rings[j - 1][k], rings[j - 1][n], rings[j][n], rings[j][k]);
    }
    for (let k = 0; k < 25; k++) {
      const a = rand(0, 6.28),
        r = rand(0, 0.89),
        px = x + Math.cos(a) * length * r,
        pz = z + Math.sin(a) * width * r;
      blob(
        stones,
        ground(px, pz, 0.028),
        V(0.065, 0.03, 0.046),
        tint(k % 2 ? "#9c997d" : "#536158"),
        { n: 6, rings: 2 },
      );
    }
  }
  const m = new T.MeshStandardNodeMaterial({
    transparent: true,
    opacity: 0.64,
    roughness: 0.13,
    metalness: 0.24,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const p = positionWorld,
    phase = p.x
      .mul(22)
      .add(sin(p.z.mul(19).add(clock.mul(1.6))).mul(2.2))
      .add(clock.mul(0.77));
  const fringe = vec3(
    smoothstep(0.84, 1, sin(phase)),
    smoothstep(0.84, 1, sin(phase.add(0.075))),
    smoothstep(0.84, 1, sin(phase.add(0.16))),
  );
  // Offset concentric impacts within each cell and fade them before the cell edge.
  const tile = p.xz.mul(2.8);
  const seed = fract(sin(tile.floor().dot(vec2(12.7, 37.1))).mul(437.53));
  const center = vec2(
    seed.mul(0.2).add(0.4),
    fract(seed.mul(17)).mul(0.2).add(0.4),
  );
  const radius = fract(tile).sub(center).length();
  const age = fract(clock.mul(1.17).add(seed));
  const distance = radius.sub(age.mul(0.4));
  const ring = smoothstep(0.005, 0.045, distance.abs())
    .oneMinus()
    .mul(smoothstep(0.04, 0.2, age))
    .mul(age.oneMinus());
  const sky = normalView.dot(positionViewDirection).abs().oneMinus().pow(2);
  m.colorNode = color("#476e68").add(fringe.mul(0.055));
  m.emissiveNode = color("#c1e1da").mul(sky.mul(0.28).add(ring.mul(0.5)));
  scene.add(g.mesh(m));
}
function cloudMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const cx = c.getContext("2d");
  for (let i = 0; i < 48; i++) {
    const x = rand(27, 69),
      y = rand(29, 67),
      r = rand(9, 26),
      grad = cx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,.18)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = grad;
    cx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return new T.CanvasTexture(c);
}
export function effects(scene, units, sound) {
  const cloud = cloudMap(),
    dummy = new T.Object3D(),
    up = V(0, 1, 0);
  function pool(geom, material, n) {
    const m = new T.InstancedMesh(geom, material, n);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);
    return m;
  }
  function save(m, i, p, s, q) {
    dummy.position.copy(p);
    dummy.scale.copy(s);
    if (q) dummy.quaternion.copy(q);
    else dummy.quaternion.identity();
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
  }
  const smoke = pool(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: cloud,
      transparent: true,
      opacity: 0.44,
      color: 0xacc1a2,
      depthWrite: false,
    }),
    26,
  );
  const mist = pool(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: cloud,
      transparent: true,
      opacity: 0.105,
      color: 0xe4e7c2,
      depthWrite: false,
    }),
    14,
  );
  const mists = Array.from({ length: 14 }, () =>
    V(rand(-5.8, 5.8), rand(0.8, 4.8), rand(-4, 4)),
  );
  const gas = pool(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: cloud,
      transparent: true,
      opacity: 0.44,
      color: 0xd4ceb4,
      depthWrite: false,
    }),
    16,
  );
  const spark = pool(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffe6a3, toneMapped: false }),
    8,
  );
  const trace = pool(
    new T.CylinderGeometry(0.011, 0.016, 1, 5),
    new T.MeshBasicMaterial({ color: 0xffc265, toneMapped: false }),
    8,
  );
  const debris = pool(
    new T.TetrahedronGeometry(1),
    new T.MeshStandardMaterial({ color: 0xffffff }),
    80,
  );
  for (let i = 0; i < 80; i++)
    debris.setColorAt(
      i,
      tint(["#955236", "#caac68", "#798546", "#6a4731"][i % 4]),
    );
  // Feather the shafts across their width and at both ends.
  const shaftGeo = new T.BufferGeometry(),
    pp = [],
    cc = [],
    indices = [];
  for (const [x, z] of [
    [-3.4, -2],
    [-1.82, -2.3],
    [2.4, -3.8],
    [3.22, -3.7],
    [5.4, -3.2],
  ]) {
    const end = ground(x, z, 0.13),
      start = end.clone().add(V(-2.8, 5.9, -1.23)),
      side = V(0.54, -0.02, -0.34);
    const first = pp.length / 3;
    for (let j = 0; j <= 6; j++)
      for (let k = 0; k <= 8; k++) {
        const v = j / 6,
          u = k / 8,
          p = start
            .clone()
            .lerp(end, v)
            .addScaledVector(side, (u - 0.5) * (1 + 1.4 * v));
        pp.push(p.x, p.y, p.z);
        const alpha =
          Math.sin(u * Math.PI) ** 2 * Math.sin(v * Math.PI) * 0.105;
        cc.push(0.92, 0.94, 0.69, alpha);
      }
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 8; k++) {
        const a = first + j * 9 + k;
        indices.push(a, a + 1, a + 9, a + 1, a + 10, a + 9);
      }
  }
  shaftGeo.setAttribute("position", new T.Float32BufferAttribute(pp, 3));
  shaftGeo.setAttribute("color", new T.Float32BufferAttribute(cc, 4));
  shaftGeo.setIndex(indices);
  scene.add(
    new T.Mesh(
      shaftGeo,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    ),
  );
  const rainP = [];
  for (let j = 0; j < 660; j++) {
    let x = rand(-6.6, 6.6),
      y = rand(0, 9),
      z = rand(-6.1, 6.1);
    rainP.push(x, y, z, x - 0.035, y + 0.19, z - 0.018);
  }
  const rg = new T.BufferGeometry();
  rg.setAttribute("position", new T.Float32BufferAttribute(rainP, 3));
  const rm = new T.LineBasicNodeMaterial({
    color: 0xd4e5df,
    opacity: 0.2,
    transparent: true,
    depthWrite: false,
  });
  // Wrap both endpoints together so no long vertical segments appear at the seam.
  const phaseY = [];
  for (let j = 0; j < rainP.length; j += 6)
    phaseY.push(rainP[j + 1], rainP[j + 1]);
  rg.setAttribute("startY", new T.Float32BufferAttribute(phaseY, 1));
  const startY = attribute("startY", "float"),
    fall = fract(startY.sub(clock.mul(6.4)).div(8)).mul(8);
  rm.positionNode = positionLocal.add(
    vec3(fall.negate().add(8).mul(0.12), fall.sub(startY).add(0.28), 0),
  );
  const rain = new T.LineSegments(rg, rm);
  rain.frustumCulled = false;
  scene.add(rain);
  const state = units.map((u, i) => ({
    next: i * 0.31 + 0.68,
    age: 10,
    origin: V(),
    hit: V(),
    dir: V(),
    rise: rand(0.36, 0.73),
    settle: rand(0.34, 0.68),
    burst: 0,
  }));
  const position = V(),
    scale = V(),
    direction = V(),
    rotation = new T.Quaternion(),
    vel = Array.from({ length: 80 }, () =>
      V(rand(-1, 1), rand(0.7, 2), rand(-1, 1)),
    );
  return function update(t, dt, camera) {
    spark.count = trace.count = gas.count = debris.count = 0;
    for (let i = 0; i < smoke.count; i++) {
      const a = (t * 0.34 + i / smoke.count) % 1,
        s = (0.2 + 1.46 * a) * Math.sin(Math.PI * a) ** 0.47,
        p = position
          .set(
            0.96 * a + 0.18 * a * Math.sin(i * 2 + t),
            1.89 * a,
            0.23 * a * Math.sin(i + t * 0.7),
          )
          .add(smokeAt);
      save(smoke, i, p, scale.set(s, s, 1), camera.quaternion);
    }
    mists.forEach((p, i) => {
      save(
        mist,
        i,
        position
          .set(Math.sin(t * 0.12 + i) * 0.5, 0.09 * Math.cos(t * 0.21 + i), 0)
          .add(p),
        scale.set(3.4, 1.25, 1),
        camera.quaternion,
      );
    });
    units.forEach((unit, i) => {
      const e = state[i];
      e.age += dt;
      const fired = dt > 0 && t >= e.next;
      if (fired) {
        e.age = 0;
        e.next =
          t + (unit.heavy && e.burst++ % 4 !== 3 ? 0.19 : rand(2.25, 4.15));
      }
      const ready = 1 - T.MathUtils.smoothstep(e.next - t, 0, e.rise);
      const recover = 1 - T.MathUtils.smoothstep(e.age, 0.26, 0.26 + e.settle);
      const kick =
        Math.exp(-e.age * (unit.heavy ? 14 : 18)) * Math.cos(17 * e.age);
      pose(unit, i, t, Math.max(ready, recover), kick);
      if (fired) {
        unit.muzzle.getWorldPosition(e.origin);
        const dir = unit.muzzle.getWorldDirection(direction);
        e.hit.copy(e.origin).addScaledVector(dir, rand(3.1, 5.2));
        e.hit.x += rand(-0.26, 0.26);
        e.hit.y = height(e.hit.x, e.hit.z) + 0.065;
        e.dir.copy(e.hit).sub(e.origin).normalize();
        sound.shot(unit.root.position.x, unit.heavy);
      }
      const age = e.age;
      if (age < 0.075) {
        unit.muzzle.getWorldPosition(position);
        unit.muzzle.getWorldDirection(direction);
        position.addScaledVector(direction, 0.13);
        save(
          spark,
          spark.count++,
          position,
          scale.set(0.068, 0.18, 0.073),
          rotation.setFromUnitVectors(up, direction),
        );
      }
      if (age < 0.15) {
        position.copy(e.origin).lerp(e.hit, age / 0.17);
        save(
          trace,
          trace.count++,
          position,
          scale.set(1, 1.14, 1),
          rotation.setFromUnitVectors(up, e.dir),
        );
      }
      for (let j = 0; age < 0.68 && j < 2; j++) {
        const a = age - 0.018 * j,
          sz =
            a >= 0 && a < 0.65
              ? (0.14 + a * 0.88) * Math.sin((Math.PI * a) / 0.65)
              : 0;
        if (sz <= 0) continue;
        save(
          gas,
          gas.count++,
          position
            .copy(e.origin)
            .addScaledVector(e.dir, 0.14 + a * 0.5)
            .add(scale.set(0.07 * j, Math.max(0, a) * 0.43, 0)),
          scale.set(sz, sz, 1),
          camera.quaternion,
        );
      }
      for (let j = 0; age > 0.15 && age < 0.69 && j < 10; j++) {
        const a = age - 0.15,
          idx = i * 10 + j,
          p = position.copy(e.hit).addScaledVector(vel[idx], a);
        p.y -= 3.1 * a * a;
        save(debris, debris.count++, p, scale.set(0.026, 0.021, 0.048));
      }
      if (age >= 0.16 && age - dt < 0.16)
        sound.pulse(1400 + i * 110, 0.09, 0.065, e.hit.x / 8, true, true);
    });
    for (const m of [spark, trace, gas, debris, smoke, mist]) {
      m.visible = m.count > 0;
      if (m.visible) m.instanceMatrix.needsUpdate = true;
    }
    sound.tick(t, dt);
  };
}
