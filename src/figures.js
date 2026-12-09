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
function figure(army, heavy, variant, mat, origin, yaw) {
  const lower = new Batch(),
    g = new Batch(),
    uniform = army ? cloth : tint(variant % 2 ? "#73745b" : "#86785b");
  // Bind the full figure as one mesh. Separate rigid groups retain the modeled
  // seams of sleeves, boots and kit without per-frame vertex updates.
  const bones = [],
    joints = [],
    lowerIndices = [],
    upperIndices = [];
  function bone(name, p, parent = null) {
    const b = new T.Bone();
    b.name = name;
    b.position.copy(p);
    if (parent) parent.add(b);
    bones.push(b);
    return b;
  }
  const fixed = bone("Ground", V()),
    hips = bone("Pelvis", V(0, 0.68, 0), fixed);
  const chest = bone("Spine", V(0, 0.13, 0), hips);
  const head = bone("Neck", V(0, 0.37, 0.02), chest);
  const arms = bone("Shoulders", V(0, 0.29, 0.02), chest);
  function bindRange(g, indices, joint) {
    const id = bones.indexOf(joint);
    while (indices.length < g.p.length / 3) indices.push(id);
  }
  for (const side of [-1, 1]) {
    const x = side * 0.123,
      a = V(x, 0.68, 0),
      k = V(x * 1.23, 0.38, side === 1 ? 0.26 : -0.1),
      b = V(x * (1.36 + 0.08 * (variant % 3)), 0.12, side === 1 ? 0.16 : -0.31);
    const world = b
      .clone()
      .applyAxisAngle(V(0, 1, 0), yaw)
      .add(origin);
    b.y += ground(world.x, world.z).y - origin.y - 0.012;
    k.y += (b.y - 0.12) * 0.44;
    const thigh = bone("Thigh" + side, a, fixed),
      shin = bone("Calf" + side, k, fixed);
    const upperAxis = k.clone().sub(a),
      lowerAxis = b.clone().sub(k);
    joints.push({
      thigh,
      shin,
      hip: a,
      foot: b,
      upperLength: upperAxis.length(),
      lowerLength: lowerAxis.length(),
      upperAxis: upperAxis.normalize(),
      lowerAxis: lowerAxis.normalize(),
      side,
    });
    const start = lower.c.length;
    tube(lower, a, k, 0.113, 0.105, uniform, 9);
    bindRange(lower, lowerIndices, thigh);
    tube(lower, k, b, 0.099, 0.073, uniform, 8);
    bindRange(lower, lowerIndices, shin);
    if (army) camo(lower, start);
    blob(
      lower,
      b.clone().add(V(0, -0.028, 0.065)),
      V(0.091, 0.086, 0.163),
      boots,
    );
    bindRange(lower, lowerIndices, fixed);
    blob(lower, k.clone().add(V(0, 0, 0.056)), V(0.084, 0.094, 0.045), vest);
    bindRange(lower, lowerIndices, shin);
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
    bindRange(lower, lowerIndices, fixed);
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
  bindRange(g, upperIndices, chest);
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
  bindRange(g, upperIndices, head);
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
  bindRange(g, upperIndices, arms);
  const parts = [lower.mesh(mat).geometry, g.mesh(mat).geometry];
  const geom = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  const ids = lowerIndices.concat(upperIndices);
  const skinIndex = new Uint16Array(ids.length * 4),
    skinWeight = new Float32Array(ids.length * 4);
  ids.forEach((id, i) => {
    skinIndex[4 * i] = id;
    skinWeight[4 * i] = 1;
  });
  geom.setAttribute("skinIndex", new T.Uint16BufferAttribute(skinIndex, 4));
  geom.setAttribute("skinWeight", new T.Float32BufferAttribute(skinWeight, 4));
  const root = new T.SkinnedMesh(geom, mat);
  root.add(fixed);
  root.updateMatrixWorld(true);
  root.bind(new T.Skeleton(bones));
  root.castShadow = root.receiveShadow = true;
  root.position.copy(origin);
  root.rotation.y = yaw;
  const muzzle = new T.Object3D();
  muzzle.position.set(0.077, 0.015, end - 0.02);
  arms.add(muzzle);
  return { root, hips, chest, head, arms, joints, muzzle, heavy };
}

const axis = V(),
  bend = V(),
  knee = V(),
  legDirection = V();
export function pose(unit, index, time, peek, kick) {
  const { hips, chest, head, arms } = unit;
  const side = [-1, 1, -1, 1, -1, 1, -1, 1][index];
  const breath = Math.sin(time * 2.3 + index * 1.7);
  const tuck = 1 - peek;
  hips.position.set(
    side * (0.025 + 0.053 * peek),
    0.68 - (index < 3 ? 0.22 : 0.12) - 0.13 * tuck + 0.008 * breath,
    -0.03 * tuck - 0.026 * kick,
  );
  chest.rotation.set(
    0.08 + 0.34 * tuck - 0.055 * kick,
    side * (0.05 + 0.12 * tuck),
    side * (0.08 + 0.19 * peek),
  );
  head.rotation.set(
    -0.1 - 0.18 * tuck + 0.047 * kick,
    side * (-0.11 * tuck + 0.036 * breath),
    -0.07 * side,
  );
  arms.rotation.set(
    -0.07 + 0.17 * tuck - 0.068 * kick,
    -0.055 * side * tuck,
    0.028 * side * kick,
  );
  arms.position.z = 0.02 - 0.028 * kick;
  // Solve the two leg segments from the moving pelvis to the planted ankle.
  for (const j of unit.joints) {
    const h = j.thigh.position.copy(hips.position);
    h.x += j.hip.x;
    axis.subVectors(j.foot, h);
    const length = Math.max(0.001, axis.length());
    axis.divideScalar(length);
    const along =
      (j.upperLength ** 2 - j.lowerLength ** 2 + length ** 2) / (2 * length);
    bend.set(0.27 * j.side, 0, 1);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    knee
      .copy(h)
      .addScaledVector(axis, along)
      .addScaledVector(
        bend,
        Math.sqrt(Math.max(0, j.upperLength ** 2 - along ** 2)),
      );
    j.thigh.quaternion.setFromUnitVectors(
      j.upperAxis,
      legDirection.subVectors(knee, h).normalize(),
    );
    j.shin.position.copy(knee);
    j.shin.quaternion.setFromUnitVectors(
      j.lowerAxis,
      legDirection.subVectors(j.foot, knee).normalize(),
    );
  }
}
export function cast(scene) {
  const mat = surface({ cloth: true });
  return [...soldiers, ...ridge].map(([x, d], i) => {
    const origin = ground(x, pathZ(x) + d, -0.025);
    const yaw =
      (i < 3 ? Math.PI : 0) +
      [0.31, -0.24, 0.35, 0.29, -0.28, 0.34, -0.22, -0.41][i];
    const unit = figure(i < 3, i === 6, i, mat, origin, yaw);
    scene.add(unit.root);
    return unit;
  });
}
