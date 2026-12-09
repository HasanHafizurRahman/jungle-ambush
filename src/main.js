import * as T from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Batch, V, surface, clock } from "./geometry.js";
import { terrain, ground, pathZ } from "./terrain.js";
import { forest } from "./forest.js";
import { cast } from "./figures.js";
import { effects, water } from "./weather.js";
import { Soundscape } from "./sound.js";

async function mount() {
  const host = document.querySelector("#viewport"),
    status = document.querySelector("#status");
  const renderer = new T.WebGPURenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  await renderer.init();
  host.appendChild(renderer.domElement);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.11;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.1, 150);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.minDistance = 4;
  orbit.maxDistance = 145;
  orbit.minPolarAngle = 0.29;
  orbit.maxPolarAngle = Math.PI * 0.54;
  orbit.zoomSpeed = 0.78;
  const key = new T.DirectionalLight(0xf4f0d8, 2.18);
  key.position.set(-7, 13, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, {
    left: -10,
    right: 10,
    top: 11,
    bottom: -10,
    near: 0.1,
    far: 35,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.021;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  scene.add(key, new T.HemisphereLight(0xe1f3ed, 0x8a7158, 1.38));
  const rim = new T.DirectionalLight(0xcadfdb, 0.88);
  rim.position.set(5, 6, 9);
  scene.add(rim);
  const earth = new Batch(),
    leaves = new Batch(),
    rock = new Batch(),
    metal = new Batch();
  terrain(earth, leaves, rock, metal);
  forest(earth, leaves, metal);
  water(scene, earth);
  for (const [g, m] of [
    [earth, surface({ wetGround: true })],
    [leaves, surface({ wind: true })],
    [rock, surface({ roughness: 0.27 })],
    [metal, surface({ roughness: 0.49, metalness: 0.17 })],
  ]) {
    const mesh = g.mesh(m);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const units = cast(scene),
    sound = new Soundscape(),
    animateFx = effects(scene, units, sound);
  // A single soft studio shadow is generated once and remains independent of orbit.
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 96;
  const ctx = sheet.getContext("2d"),
    grad = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
  grad.addColorStop(0, "rgba(45,55,39,.40)");
  grad.addColorStop(0.5, "rgba(45,55,39,.19)");
  grad.addColorStop(1, "rgba(45,55,39,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(22, 18),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(sheet),
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.2, -3.67, 0.18);
  scene.add(shadow);
  const views = [
    [V(0.02, 1.63, 0), V(15.5, 11.2, 21.7), 1],
    [ground(-1.4, pathZ(-1.4), 0.63), V(5.0, 3.8, 8.4), 0.9],
    [ground(0.14, -2.21, 1), V(7.1, 4.1, 9.8), 0.95],
    [V(0.92, -0.37, 3.64), V(6.9, 2.4, 13.8), 1],
  ];
  let shot = 0,
    transition = null,
    playing = true,
    time = 0.23,
    prev = performance.now(),
    dirty = true;
  orbit.addEventListener("change", () => {
    dirty = true;
  });
  function setShot(i, immediate = false) {
    dirty = true;
    shot = i;
    const [to, offset, scale] = views[i],
      asp = camera.aspect;
    const distanceScale =
      i === 0 ? Math.max(1.61, 2.24 / asp) : Math.max(1, 1.35 / asp);
    const pos = to.clone().addScaledVector(offset, distanceScale * scale);
    if (immediate) {
      camera.position.copy(pos);
      orbit.target.copy(to);
      orbit.update();
      transition = null;
    } else
      transition = {
        start: performance.now(),
        from: camera.position.clone(),
        target: orbit.target.clone(),
        pos,
        to,
      };
    document.querySelectorAll("[data-shot]").forEach((b, k) => {
      b.classList.toggle("active", k === i);
      b.setAttribute("aria-pressed", String(k === i));
    });
  }
  orbit.addEventListener("start", () => (transition = null));
  function resize() {
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    setShot(shot, true);
  }
  resize();
  window.addEventListener("resize", resize);
  document
    .querySelectorAll("[data-shot]")
    .forEach((b) => (b.onclick = () => setShot(Number(b.dataset.shot))));
  const play = document.querySelector("#play"),
    audio = document.querySelector("#audio");
  play.onclick = () => {
    playing = !playing;
    sound.playing = playing;
    sound.level();
    play.title = playing ? "Pause animation" : "Resume animation";
    play.setAttribute("aria-label", play.title);
    play
      .querySelector("path")
      .setAttribute("d", playing ? "M8 5v14M16 5v14" : "M8 5l11 7-11 7z");
  };
  audio.onclick = async () => {
    audio.disabled = true;
    let on;
    try {
      on = await sound.toggle();
    } catch (error) {
      console.error(error);
      audio.querySelector("span").textContent = "Retry sound";
      audio.setAttribute("aria-label", "Retry loading sound");
      return;
    } finally {
      audio.disabled = false;
    }
    audio.querySelector("span").textContent = on ? "Sound on" : "Sound off";
    audio.setAttribute("aria-pressed", String(on));
    audio.setAttribute("aria-label", on ? "Mute sound" : "Enable sound");
    audio
      .querySelector("path")
      .setAttribute(
        "d",
        on
          ? "M3 10h4l5-4v12l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"
          : "M3 10h4l5-4v12l-5-4H3zM16 9l5 6m0-6-5 6",
      );
  };
  let sampledFrames = 0,
    sampledDuration = 0;
  const frame = () => {
    const now = performance.now(),
      dt = playing ? Math.min(0.09, (now - prev) / 1000) : 0;
    prev = now;
    if (playing && dt > 0 && !document.hidden) {
      sampledFrames++;
      sampledDuration += dt;
      if (sampledFrames === 60) {
        const average = sampledDuration / sampledFrames;
        const ratio = renderer.getPixelRatio();
        if (average > 0.033 && ratio > 0.75) {
          renderer.setPixelRatio(Math.max(0.75, ratio - 0.25));
        }
        sampledFrames = 0;
        sampledDuration = 0;
      }
    }
    time += dt;
    clock.value = time;
    if (transition) {
      const { start, from, target, pos, to } = transition,
        f = Math.min(1, (now - start) / 850),
        s = f * f * (3 - 2 * f);
      camera.position.lerpVectors(from, pos, s);
      orbit.target.lerpVectors(target, to, s);
      if (f === 1) transition = null;
    }
    orbit.update();
    if (dt === 0 && !dirty) return;
    animateFx(time, dt, camera);
    renderer.render(scene, camera);
    dirty = false;
  };
  frame();
  status.hidden = true;
  window.__STAGE__ = {
    getRenderer: () => renderer,
    getCanvas: () => renderer.domElement,
    setShot: (i) => setShot(i, true),
    getTime: () => time,
  };
  renderer.setAnimationLoop(frame);
}
mount().catch((err) => {
  console.error(err);
  document.querySelector("#status").textContent =
    "Unable to start the 3D renderer. " + err.message;
});
