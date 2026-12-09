import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  Batch,
  V,
  tint,
  rand,
  noise,
  tube,
  blob,
  box,
  surface,
} from "./geometry.js";
import { ground, pathZ } from "./terrain.js";
import { soldiers, ridge } from "./forest.js";

const cloth = tint("#68704e"),
  boots = tint("#423d31"),
  vest = tint("#575b3d"),
  straps = tint("#8a855a"),
  skin = tint("#a77554"),
  steel = tint("#38413e"),
  wood = tint("#785436");
function shape(g, x, y, z, w, h, d, c, opts) {
  blob(g, V(x, y, z), V(w, h, d), c, opts);
}
function piece(g, x, y, z, w, h, d, c) {
  box(g, V(x, y, z), V(w, h, d), c);
}
function camo(g, from) {
  for (let i = from; i < g.c.length; i += 3) {
    const [x, y, z] = g.p.slice(i, i + 3),
      s = noise(x * 15 + y * 5, z * 17 + y * 13),
      c = s > 0.61 ? tint("#414d37") : s < 0.4 ? tint("#8c8857") : cloth;
    g.w[i / 3] = 0.81;
    g.c[i] = c.r;
    g.c[i + 1] = c.g;
    g.c[i + 2] = c.b;
  }
}
function figure(army, heavy, variant, mat) {
  const lower = new Batch(),
    g = new Batch(),
    uniform = army ? cloth : tint(variant % 2 ? "#73745b" : "#86785b");
  for (const side of [-1, 1]) {
    const x = side * 0.123,
      a = V(x, 0.68, 0),
      k = V(x * 1.23, 0.38, side === 1 ? 0.26 : -0.1),
      b = V(x * 1.36, 0.12, side === 1 ? 0.16 : -0.31);
    const start = lower.c.length;
    tube(lower, a, k, 0.113, 0.105, uniform, 9);
    tube(lower, k, b, 0.099, 0.073, uniform, 8);
    if (army) camo(lower, start);
    blob(
      lower,
      b.clone().add(V(0, -0.028, 0.065)),
      V(0.091, 0.086, 0.163),
      boots,
    );
    blob(lower, k.clone().add(V(0, 0, 0.056)), V(0.084, 0.094, 0.045), vest);
    for (let j = 0; j < 3; j++)
      piece(
        lower,
        b.x,
        b.y + 0.019,
        b.z + 0.063 + j * 0.028,
        0.088,
        0.021,
        0.011,
        straps,
      );
  }
  shape(g, 0, 0.82, 0, 0.232, 0.245, 0.137, uniform);
  if (army) camo(g, 0);
  shape(g, 0, 0.96, 0.003, 0.239, 0.212, 0.148, vest);
  piece(g, 0, 0.743, 0, 0.399, 0.058, 0.249, boots);
  piece(g, 0, 1.0, -0.146, 0.316, 0.334, 0.176, tint("#596145"));
  piece(g, 0.001, 1.037, -0.246, 0.237, 0.118, 0.044, uniform);
  for (let i of [-1, 1]) {
    tube(
      g,
      V(i * 0.172, 1.135, 0.034),
      V(i * 0.129, 0.828, 0.145),
      0.043,
      0.032,
      straps,
      6,
    );
    for (let j = 0; j < 2; j++) {
      const x = i * (0.061 + j * 0.097);
      piece(g, x, 0.882, 0.143, 0.086, 0.151, 0.074, uniform);
      piece(g, x, 0.926, 0.186, 0.088, 0.033, 0.015, straps);
    }
  }
  shape(g, 0, 1.186, 0.021, 0.066, 0.083, 0.065, skin);
  shape(g, 0, 1.298, 0.048, 0.107, 0.134, 0.103, skin);
  shape(g, 0, 1.315, 0.147, 0.026, 0.036, 0.032, skin);
  for (const i of [-1, 1]) {
    shape(g, i * 0.103, 1.289, 0.037, 0.022, 0.036, 0.024, skin);
    piece(g, i * 0.047, 1.333, 0.137, 0.044, 0.011, 0.012, boots);
    tube(
      g,
      V(i * 0.1, 1.345, 0.062),
      V(i * 0.073, 1.218, 0.09),
      0.01,
      0.009,
      boots,
      5,
    );
  }
  const start = g.c.length;
  shape(
    g,
    0,
    1.402,
    0.024,
    0.142,
    0.108,
    0.151,
    army ? cloth : tint("#5b4d3a"),
  );
  if (army) {
    shape(g, 0, 1.374, 0.039, 0.15, 0.029, 0.16, cloth);
    camo(g, start);
  } else {
    shape(
      g,
      0,
      1.369,
      0.029,
      0.126,
      0.028,
      0.128,
      tint(variant % 2 ? "#804e40" : "#928461"),
    );
    piece(g, 0.085, 1.286, -0.063, 0.048, 0.157, 0.027, tint("#776444"));
  }
  for (const side of [-1, 1]) {
    const elbow = V(side * 0.255, 0.937, side === -1 ? 0.19 : 0.1),
      palm = V(0.074, 1.052, side === -1 ? 0.464 : 0.289);
    const s = g.c.length;
    tube(g, V(side * 0.181, 1.118, 0.023), elbow, 0.097, 0.078, uniform, 9);
    if (army) camo(g, s);
    tube(g, elbow, palm, 0.063, 0.042, skin, 8);
    blob(g, palm, V(0.05, 0.047, 0.059), skin);
  }
  piece(g, 0.077, 1.09, 0.147, 0.069, 0.082, 0.19, wood);
  piece(g, 0.077, 1.1, 0.314, 0.069, 0.079, 0.194, steel);
  piece(
    g,
    0.077,
    1.027,
    0.362,
    heavy ? 0.13 : 0.052,
    0.13,
    0.077,
    heavy ? vest : steel,
  );
  tube(
    g,
    V(0.077, 1.115, 0.395),
    V(0.077, 1.115, 0.562),
    0.038,
    0.033,
    wood,
    7,
  );
  const end = heavy ? 0.85 : 0.736;
  tube(g, V(0.077, 1.115, 0.544), V(0.077, 1.115, end), 0.017, 0.014, steel, 7);
  piece(g, 0.077, 1.146, 0.632, 0.018, 0.049, 0.025, steel);
  const root = new T.Group(),
    base = lower.mesh(mat),
    upper = g.mesh(mat);
  base.receiveShadow =
    upper.receiveShadow =
    base.castShadow =
    upper.castShadow =
      true;
  root.add(base, upper);
  return { root, upper, muzzle: V(0.077, 1.115, end), heavy };
}
export function cast(scene) {
  const mat = surface({ cloth: true }),
    legs = [],
    members = [...soldiers, ...ridge].map(([x, d], i) => {
      const z = pathZ(x) + d,
        unit = figure(i < 3, i === 6, i, mat);
      unit.root.position.copy(ground(x, z, -0.025));
      unit.root.rotation.y =
        (i < 3 ? Math.PI : 0) +
        [0.31, -0.24, 0.35, 0.29, -0.28, 0.34, -0.22, -0.41][i];
      const base = unit.root.children[0],
        points = base.geometry.attributes.position;
      // Conform each boot to its own patch of the uneven slope and retain the hip attachment.
      for (let k = 0; k < points.count; k++) {
        const x = points.getX(k),
          side = x > 0 ? 1 : -1,
          localFoot = V(side * 0.167, 0, side === 1 ? 0.22 : -0.245)
            .applyAxisAngle(V(0, 1, 0), unit.root.rotation.y)
            .add(unit.root.position);
        const lift =
            ground(localFoot.x, localFoot.z).y - unit.root.position.y - 0.012,
          y = points.getY(k);
        points.setY(k, y + lift * Math.max(0, Math.min(1, (0.65 - y) / 0.52)));
      }
      base.geometry.computeVertexNormals();
      unit.root.updateMatrix();
      base.geometry.applyMatrix4(unit.root.matrix);
      legs.push(base.geometry);
      unit.root.remove(base);
      scene.add(unit.root);
      return unit;
    });
  const lower = new T.Mesh(mergeGeometries(legs), mat);
  lower.castShadow = lower.receiveShadow = true;
  scene.add(lower);
  legs.forEach((g) => g.dispose());
  return members;
}
