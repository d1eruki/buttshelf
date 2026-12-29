import {
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import modelUrl from "../assets/models/buttshelf.glb?url";
import { createExpressions } from "./components/mascotExpressions.js";

const button = document.querySelector("button"),
  timeline = document.querySelector("input");
const views = Object.entries({
  wink: "Подмигивание",
  kiss: "Поцелуй",
  roll: "Закатывание глаз",
  squint: "Прищур",
  smirk: "Ухмылка",
  bite: "Прикус губы",
  lick: "Облизывание губы",
  tongue: "Высунутый язык",
}).map(([name, label], i) => {
  const figure = document.createElement("figure");
  const canvas = document.createElement("canvas");
  const caption = document.createElement("figcaption");
  const number = document.createElement("span");
  number.textContent = String(i + 1).padStart(2, "0");
  caption.append(label, number);
  figure.append(canvas, caption);
  document.querySelector("main").append(figure);
  return { name, ctx: canvas.getContext("2d", { alpha: false }) };
});

// Share one WebGL context and one rig across all eight views.
const renderer = new WebGLRenderer({ antialias: true });
renderer.setClearColor(0xffffff);
const { scene: model } = await new GLTFLoader().loadAsync(modelUrl);
model.traverse(({ material }) => {
  if (material?.name === "Soft charcoal" || material?.name === "Bound edge") {
    material.color.setHex(0x120f15);
    material.roughness = 0.24;
  }
  if (material?.name === "Bubblegum") material.color.setHex(0xffd2bc);
  if (material?.name === "Rose") material.color.setHex(0xec007e);
});
const scene = new Scene(),
  pivot = new Group();
model.position.sub(
  new Box3().setFromObject(model, true).getCenter(new Vector3()),
);
pivot.add(model);
const key = new DirectionalLight(0xfff7f2, 2.1),
  rim = new DirectionalLight(0xffdeed, 2.5);
key.position.set(-3, 5, 5);
rim.position.set(4, 3, -3);
scene.add(pivot, key, rim, new HemisphereLight(0xffffff, 0xffdeeb, 1.9));
const camera = new OrthographicCamera(-2.58, 2.58, 2.03, -2.03, 0.1, 30);
camera.position.z = 10;
const expressions = createExpressions(model);
const rest = { x: 0, y: 0 };
let phase = 0,
  playing = true,
  previous = performance.now();
function draw() {
  const amount =
    MathUtils.smoothstep(phase, 0, 0.32) *
    (1 - MathUtils.smoothstep(phase, 0.62, 0.93));
  const sweep = 2 * MathUtils.smoothstep(phase, 0.21, 0.71) - 1;
  for (const view of views) {
    const { name, ctx } = view;
    if (view.last === amount && (name !== "lick" || view.sweep === sweep))
      continue;
    expressions.pose(name, amount, rest, 0, rest, sweep);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0);
    view.last = amount;
    view.sweep = sweep;
  }
}
new ResizeObserver(() => {
  const width = Math.min(
    940,
    Math.round(views[0].ctx.canvas.clientWidth * Math.min(devicePixelRatio, 2)),
  );
  const height = Math.round(width / 1.27);
  renderer.setSize(width, height, false);
  for (const view of views) {
    view.ctx.canvas.width = width;
    view.ctx.canvas.height = height;
    view.last = null;
  }
  draw();
}).observe(views[0].ctx.canvas);
let animation;
function frame(now) {
  if (!playing) return;
  if (now - previous >= 1000 / 30) {
    phase = (phase + (now - previous) / 3300) % 1;
    previous = now;
    timeline.value = phase * 1000;
    draw();
  }
  animation = requestAnimationFrame(frame);
}
function setPlaying(value) {
  cancelAnimationFrame(animation);
  playing = value;
  button.textContent = playing ? "Пауза" : "Продолжить";
  previous = performance.now();
  if (playing) animation = requestAnimationFrame(frame);
}
button.addEventListener("click", () => setPlaying(!playing));
timeline.addEventListener("input", () => {
  setPlaying(false);
  phase = timeline.valueAsNumber / 1000;
  draw();
});
button.disabled = false;
setPlaying(true);
