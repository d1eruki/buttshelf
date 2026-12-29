<!-- Floating 3D guide for the workout, nutrition and FAQ sections. -->
<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Vector2,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createExpressions } from "./mascotExpressions.js";
import latex02 from "../../assets/audio/latex-02.wav?inline";
import latex03 from "../../assets/audio/latex-03.wav?inline";
import modelUrl from "../../assets/models/buttshelf.glb?url&inline";

const referenceWidth = 250;
const canvas = ref(null);
const ready = ref(false);
const failed = ref(false);
const playing = ref(false);
let renderer, scene, resize, visibility;
const events = new AbortController();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let inView = false;
let face;

const { tm } = useI18n();
const anchor = ref(null);
const guide = ref(null);
const speech = ref(null);
const section = ref("hero");
const docked = ref(false);
const message = ref("");
const editing = ref(false);
const visited = new Set();
const releaseMs = 280;
let idleTimer, sectionTimer, layoutFrame, layoutObserver;
let lastLine,
  lastSpeech = -Infinity;

function dismiss() {
  if (!message.value) return;
  message.value = "";
  face?.finishReaction();
}

const reactions = {
  back: "kiss",
  idle: "wink",
  rest: "kiss",
  "move-6": "squint",
  "move-12": "squint",
  "move-16": "squint",
  "move-19": "wink",
  "move-8": "wink",
  "move-13": "wink",
  upper: "kiss",
  variant: "squint",
  switching: "roll",
  splitSquats: "wink",
  quads: "wink",
};
const remaining = new Map();
function say(topic, volume = 0.125) {
  if (!ready.value || document.hidden || editing.value) return;
  clearTimeout(sectionTimer);
  let choices = remaining.get(topic);
  if (!choices?.length) {
    choices = [...tm("remarks." + topic)];
    remaining.set(topic, choices);
  }
  let index = Math.floor(Math.random() * choices.length);
  if (choices[index] === lastLine) index = (index + 1) % choices.length;
  lastLine = choices.splice(index, 1)[0];
  message.value = lastLine.text ?? lastLine;
  lastSpeech = performance.now();
  face.react(
    lastLine.reaction ?? reactions[topic],
    Math.min(4000, 2100 + message.value.length * 40),
    volume,
  );
}

const winkSound = new Audio(latex02);
const movementSound = new Audio(latex03);
function stopMovementSound() {
  winkSound.pause();
  movementSound.pause();
}
function playMovementSound(expression, volume) {
  const sound = expression === "wink" ? winkSound : movementSound;
  sound.volume = volume;
  // Skip the quiet lead-in so friction starts with the pose.
  sound.currentTime = sound === winkSound ? 0.08 : 0.1;
  sound.play().catch((error) => {
    if (error.name !== "AbortError" && error.name !== "NotAllowedError")
      console.warn("Could not play mascot sound", error);
  });
}

let lastTap = -Infinity;
function talk() {
  const now = performance.now();
  say(now - lastTap < 1300 ? "touch" : section.value, 0.25);
  lastTap = now;
}

let lastAction = -Infinity,
  lastChoice = -Infinity,
  changes = 0;
function respond(group, id) {
  const now = performance.now();
  let topic = id;
  if (group === "exercise" || group === "variant") {
    changes = now - lastChoice < 2400 ? changes + 1 : 1;
    lastChoice = now;
    if (changes === 3) topic = "switching";
    else if (id.startsWith("warmup-")) topic = "warmup";
    else if (id.startsWith("cardio-")) topic = "cardio";
    else if (!tm("remarks")[id]) {
      if (group !== "variant") return;
      topic = "variant";
    }
  } else {
    changes = 0;
    if (id.startsWith("restAfter")) topic = "rest";
  }
  if (topic !== "switching" && now - lastAction < 3200) return;
  lastAction = now;
  // Let the accordion finish restoring its scroll position before speaking.
  requestAnimationFrame(() => {
    if (lastAction === now && guide.value) say(topic);
  });
}
defineExpose({ respond });

function releaseBubble(element) {
  layoutObserver.unobserve(element);
  guide.value.style.setProperty("--bubble-height", "0px");
}

function startGuide() {
  const options = { signal: events.signal, passive: true };
  const sections = ["gym", "food", "faq"].map((id) =>
    document.getElementById(id),
  );
  function update() {
    layoutFrame = 0;
    if (document.hidden) return;
    const height = window.innerHeight;
    const next =
      sections.findLast(
        (node) => node.getBoundingClientRect().top < height * 0.56,
      )?.id ?? "hero";
    const slot = anchor.value.getBoundingClientRect();
    docked.value = next !== "hero" || slot.top < 0;
    const width = document.documentElement.clientWidth;
    const mobile = width <= 780;
    const dockedSize = mobile ? 140 : referenceWidth;
    const heroSize = mobile ? 112 : 168;
    const size = Math.min(
      slot.width * 0.91,
      docked.value ? dockedSize : heroSize,
    );
    const grid = sections[0].getBoundingClientRect();
    // Allow for the transparent canvas padding and the widest tilted pose.
    const inset = grid.left + size * 0.42;
    const bubbleHeight = speech.value.firstElementChild?.offsetHeight ?? 0;
    const style = guide.value.style;
    style.setProperty("--bubble-height", bubbleHeight + "px");
    if (!docked.value) {
      style.setProperty("--home", slot.top + slot.height / 2 + "px");
      style.setProperty("--home-x", slot.left + slot.width / 2 + "px");
    }
    style.setProperty("--slot", slot.width + "px");
    style.setProperty("--bubble-base-scale", slot.width / referenceWidth);
    style.setProperty("--inset", inset + "px");
    style.setProperty("--size", size + "px");
    style.setProperty("--scale", size / slot.width);
    if (next === section.value) return;
    section.value = next;
    clearTimeout(sectionTimer);
    const topic = next === "hero" ? "back" : next;
    if (visited.has(topic)) return;
    sectionTimer = setTimeout(
      () => {
        if (editing.value || document.hidden || !ready.value) return;
        visited.add(topic);
        say(topic);
      },
      Math.max(850, lastSpeech + 7000 - performance.now()),
    );
  }
  function scheduleLayout() {
    if (!layoutFrame) layoutFrame = requestAnimationFrame(update);
  }
  let lastActivity = 0;
  function resetIdle() {
    if (visited.has("idle")) return;
    const now = performance.now();
    if (!document.hidden && idleTimer && now - lastActivity < 1000) return;
    lastActivity = now;
    clearTimeout(idleTimer);
    idleTimer = null;
    if (!document.hidden)
      idleTimer = setTimeout(() => {
        if (editing.value || document.hidden) return;
        visited.add("idle");
        say("idle");
      }, 45000);
  }
  function focusChanged(event) {
    const target =
      event.type === "focusout" ? event.relatedTarget : event.target;
    editing.value = !!target?.matches?.("input, textarea, select");
    if (editing.value) dismiss();
  }
  window.addEventListener("scroll", scheduleLayout, options);
  window.addEventListener("resize", scheduleLayout, options);
  for (const event of ["scroll", "pointerdown", "keydown", "pointermove"]) {
    window.addEventListener(event, resetIdle, options);
  }
  document.addEventListener("focusin", focusChanged, options);
  document.addEventListener("focusout", focusChanged, options);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) dismiss();
      else scheduleLayout();
      resetIdle();
    },
    options,
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") dismiss();
    },
    options,
  );
  layoutObserver = new ResizeObserver(scheduleLayout);
  layoutObserver.observe(document.body);
  layoutObserver.observe(anchor.value);
  update();
  resetIdle();
}

function syncPlayback() {
  const active = inView && !document.hidden && !reducedMotion.matches;
  if (playing.value === active) {
    if (!inView || document.hidden) face.resetReaction();
    return;
  }
  playing.value = active;
  face.setPlaying(active);
}

// Build one inhaled pose in mesh space. Keep the bands and facial mounts fixed.
function addBreathTarget(part) {
  const { geometry } = part;
  const inhaled = geometry.clone();
  const positions = inhaled.attributes.position;
  const skin = part.material.name === "Bubblegum";
  const smooth = MathUtils.smoothstep;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    if (skin && y > 4.1) {
      const belly = smooth(y, 4.1, 4.65) * (1 - smooth(y, 4.65, 5.55));
      positions.setXYZ(
        i,
        x * (1 + 0.055 * belly),
        y,
        z + (z + 0.45) * 0.105 * belly,
      );
    } else if (skin) {
      const thigh = smooth(y, 0, 0.68) * (1 - smooth(y, 0.68, 1.24));
      positions.setXYZ(
        i,
        x * (1 + 0.026 * thigh),
        y,
        z + (z + 0.35) * 0.035 * thigh,
      );
    } else {
      const hip = smooth(y, 1.96, 2.53) * (1 - smooth(y, 2.53, 3.28));
      const side = smooth(Math.abs(x), 1.18, 1.9);
      const back = 1 - smooth(z, -1.4, 0);
      positions.setXYZ(
        i,
        x * (1 + 0.043 * hip * side),
        y,
        z * (1 + 0.066 * hip * back),
      );
    }
  }
  inhaled.computeVertexNormals();
  geometry.morphAttributes.position = [positions];
  geometry.morphAttributes.normal = [inhaled.attributes.normal];
  geometry.morphTargetsRelative = false;
  part.updateMorphTargets();
}

function setupFace(expressions, element, render, breathe) {
  const rest = new Vector2(0.169, 0.001);
  let current = null,
    amount = 0,
    sweep = 0,
    transition,
    reactionTimer;
  const gaze = rest.clone();
  const target = rest.clone();
  const turn = new Vector2();
  const turnTarget = new Vector2();
  const range = new Vector2(0.17, 0.105);
  let pointer, frame, timer, blinkStart, lastTime;
  let hover,
    facePending = false;
  function schedule() {
    if (!playing.value) return;
    if (transition || !reactionTimer) facePending = true;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    // CSS exposes linear progress. Match the smoothstep easing of hover-up.
    hover ??= element.getAnimations()[0];
    const progress = hover?.effect.getComputedTiming().progress ?? 0;
    const changed = breathe(MathUtils.smoothstep(progress, 0, 1));
    if (facePending) {
      facePending = false;
      update(now);
    } else if (changed) render();
  }
  function nextBlink() {
    timer = setTimeout(
      () => {
        blinkStart = performance.now();
        schedule();
      },
      3000 + Math.random() * 3000,
    );
  }
  function update(now) {
    if (transition) {
      const { start, from, next } = transition;
      const elapsed = Math.max(0, now - start);
      const release = from * (next ? 135 : releaseMs);
      if (elapsed < release) {
        amount = from * (1 - MathUtils.smoothstep(elapsed, 0, release));
      } else {
        if (next && transition.volume) {
          playMovementSound(next, transition.volume);
          transition.volume = 0;
        }
        current = next;
        amount = next ? MathUtils.smoothstep(elapsed - release, 0, 315) : 0;
        // Keep the tongue moving across the lip while the expression is held.
        sweep =
          next === "lick"
            ? 2 *
                MathUtils.smoothstep(
                  elapsed - release,
                  180,
                  transition.duration * 0.74 - release,
                ) -
              1
            : 0;
        if (!next || (amount === 1 && (next !== "lick" || sweep === 1)))
          transition = null;
      }
      expressions.pose(current, amount, gaze, 0, turn, sweep);
      render();
      if (transition) schedule();
      else if (!current) {
        nextBlink();
        schedule();
      }
      return;
    }
    if (pointer) {
      const rect = element.getBoundingClientRect();
      target.set(
        pointer.x - rect.left - rect.width / 2,
        rect.top + rect.height * 0.48 - pointer.y,
      );
      target
        .divideScalar(Math.max(rect.width, target.length()))
        .multiply(range);
    } else target.copy(rest);
    const elapsed = lastTime ? Math.min(now - lastTime, 50) : 16;
    lastTime = now;
    gaze.lerp(target, 1 - Math.exp(-elapsed / 75));
    if (pointer) turnTarget.copy(target).divide(range);
    else turnTarget.set(0, 0);
    turn.lerp(turnTarget, 1 - Math.exp(-elapsed / 180));
    if (turn.distanceTo(turnTarget) < 0.005) turn.copy(turnTarget);
    if (gaze.distanceTo(target) <= 0.001) gaze.copy(target);
    const moving = !gaze.equals(target) || !turn.equals(turnTarget);
    let closed = 0;
    if (blinkStart != null) {
      const ms = Math.max(0, now - blinkStart);
      if (ms >= 220) {
        blinkStart = null;
        nextBlink();
      } else closed = Math.min(ms / 80, 1, (220 - ms) / 105);
    }
    expressions.pose(null, 0, gaze, closed, turn);
    render();
    if (moving || blinkStart != null) schedule();
    else lastTime = 0;
  }
  function reset() {
    pointer = null;
    schedule();
  }
  const options = { signal: events.signal };
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!playing.value || event.pointerType === "touch") return;
      pointer = event;
      schedule();
    },
    options,
  );
  document.documentElement.addEventListener("pointerleave", reset, options);
  window.addEventListener("blur", reset, options);
  window.addEventListener(
    "scroll",
    () => {
      if (pointer) schedule();
    },
    options,
  );
  function pauseEyes() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    facePending = false;
    blinkStart = null;
  }
  function transitionTo(next, volume = 0, duration = 0) {
    stopMovementSound();
    if (playing.value) {
      transition = {
        start: performance.now(),
        from: amount,
        next,
        volume,
        duration,
      };
      schedule();
    } else {
      current = next;
      amount = next ? 1 : 0;
      expressions.pose(current, amount, gaze, 0, turn);
      render();
    }
  }
  function cancelReaction() {
    stopMovementSound();
    clearTimeout(reactionTimer);
    reactionTimer = null;
    transition = null;
    current = null;
    amount = 0;
  }
  function resetReaction() {
    if (!transition && !reactionTimer) return;
    cancelReaction();
    dismiss();
    expressions.pose(null, 0, gaze, 0, turn);
    render();
  }
  function react(preferred, duration, volume) {
    pauseEyes();
    clearTimeout(reactionTimer);
    transitionTo(expressions.choose(preferred), volume, duration);
    reactionTimer = setTimeout(dismiss, duration);
  }
  function finishReaction() {
    if (!reactionTimer) return;
    clearTimeout(reactionTimer);
    reactionTimer = null;
    transitionTo(null);
  }
  function setPlaying(active) {
    if (active) {
      hover = null;
      if (!reactionTimer) nextBlink();
      schedule();
      return;
    }
    pointer = null;
    if (reducedMotion.matches) breathe(0);
    pauseEyes();
    cancelReaction();
    dismiss();
    turn.set(0, 0);
    gaze.copy(rest);
    expressions.pose(null, 0, gaze, 0, turn);
    render();
  }
  events.signal.addEventListener("abort", () => {
    pauseEyes();
    clearTimeout(reactionTimer);
  });
  expressions.pose(null, 0, rest, 0, turn);
  return { react, setPlaying, resetReaction, finishReaction };
}

// Map the existing scene lighting to the illustrated skin palette.
function shadeSkin(shader) {
  shader.uniforms.skinShadow = { value: new Color(0xeea392) };
  shader.uniforms.skinLight = { value: new Color(0xffe4dc) };
  shader.fragmentShader =
    `
    uniform vec3 skinShadow;
    uniform vec3 skinLight;
  ` +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    outgoingLight = mix(skinShadow, skinLight, smoothstep(0.55, 1.20, outgoingLight.r));
    #include <opaque_fragment>
  `,
    );
}

// Reflections of two vertical softboxes in the orthographic camera's view.
function shadeLatex(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
    vec3 reflection = reflect(vec3(0.0, 0.0, -1.0), normal);
    float angle = atan(reflection.x, reflection.z);
    vec2 leftBox = vec2((angle + 1.83) / 0.19, (reflection.y - 0.28) / 0.52);
    vec2 rightBox = vec2((angle - 2.07) / 0.13, (reflection.y - 0.18) / 0.46);
    float d = min(dot(leftBox, leftBox), dot(rightBox, rightBox));
    float shine = 0.65 * exp(-2.6 * d) + 0.12 * exp(-0.32 * d);
    float edge = pow(1.0 - abs(normal.z), 4.0);
    outgoingLight += (shine + 0.16 * edge) * (1.0 - roughness) * vec3(1.0, 0.95, 0.98);
    #include <opaque_fragment>
  `,
  );
}

function disposeModel(model) {
  model.traverse((part) => {
    if (!part.isMesh) return;
    if (part.isInstancedMesh) part.dispose();
    part.geometry.dispose();
    for (const material of [part.material].flat()) material.dispose();
  });
}

onMounted(async () => {
  const element = canvas.value;
  const context = element.getContext("webgl2", {
    alpha: true,
    antialias: true,
  });
  if (!context) {
    failed.value = true;
    return;
  }
  renderer = new WebGLRenderer({ canvas: element, context, alpha: true });
  try {
    const { scene: model } = await new GLTFLoader().loadAsync(modelUrl);
    if (!canvas.value) return disposeModel(model);

    const accent = new Color(
      getComputedStyle(element).getPropertyValue("--color-accent").trim(),
    );
    model.traverse(({ material }) => {
      if (material?.name === "Bubblegum") {
        material.color.set(0xffffff);
        material.onBeforeCompile = shadeSkin;
      }
      if (
        material?.name === "Soft charcoal" ||
        material?.name === "Bound edge"
      ) {
        const trim = material.name === "Bound edge";
        material.color.setHex(trim ? 0x0c090f : 0x120f15);
        material.roughness = trim ? 0.52 : 0.24;
        material.onBeforeCompile = shadeLatex;
      }
      if (material?.name === "Rose") material.color.copy(accent);
    });
    scene = new Scene();
    const bounds = new Box3().setFromObject(model, true);
    // Measure depth in the unposed model, excluding the face and accessories.
    const shorts = model.children[0].children.find(
      (part) => part.material?.name === "Soft charcoal",
    );
    const bodyDepth = new Box3()
      .setFromObject(shorts, true)
      .getCenter(new Vector3()).z;
    model.position.sub(bounds.getCenter(new Vector3()));
    // Reserve room for the outer thigh when the body rolls.
    const radius = bounds.getSize(new Vector3()).y * 0.56;
    const camera = new OrthographicCamera(
      -radius,
      radius,
      radius,
      -radius,
      0.1,
      30,
    );
    camera.position.z = 10;
    const key = new DirectionalLight(0xfff7f2, 2.1);
    key.position.set(-3, 5, 5);
    const rim = new DirectionalLight(0xffdeed, 2.5);
    rim.position.set(4, 3, -3);
    const pivot = new Group();
    pivot.add(model);
    scene.add(pivot, key, rim, new HemisphereLight(0xffffff, 0xffdeeb, 1.9));

    const skin = model.children[0].children.find(
      (part) => part.material?.name === "Bubblegum",
    );
    addBreathTarget(skin);
    addBreathTarget(shorts);
    function breathe(phase) {
      // Skip subpixel changes while the face is idle.
      if (
        phase !== 0 &&
        phase !== 1 &&
        Math.abs(phase - skin.morphTargetInfluences[0]) < 0.012
      )
        return false;
      skin.morphTargetInfluences[0] = shorts.morphTargetInfluences[0] = phase;
      return true;
    }
    const expressions = createExpressions(model);
    const attachment = new Vector3();
    const render = () => {
      renderer.render(scene, camera);
      if (!speech.value) return;
      const style = speech.value.style;
      const height = model.worldToLocal(
        expressions.mouthPosition(attachment),
      ).y;
      // Project both corners so switching sides also works while motion is paused.
      // The canvas spans 108% of the slot and sits above the shadow.
      for (const side of [-1, 1]) {
        attachment.set((side * radius) / 1.08, height, bodyDepth);
        model.localToWorld(attachment).project(camera);
        const edge = side === 1 ? "right" : "left";
        style.setProperty(`--${edge}-x`, attachment.x * 0.54);
        style.setProperty(`--${edge}-y`, -0.0657 - attachment.y * 0.54);
      }
      style.setProperty("--tilt", -pivot.rotation.z * 0.42 + "rad");
    };
    face = setupFace(expressions, element, render, breathe);
    reducedMotion.addEventListener("change", syncPlayback, {
      signal: events.signal,
    });
    function draw() {
      const size = Math.round(
        element.clientWidth * Math.min(devicePixelRatio, 2),
      );
      if (!size) return;
      renderer.setSize(size, size, false);
      render();
      ready.value = true;
    }
    startGuide();
    resize = new ResizeObserver(draw);
    resize.observe(element);
    visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    visibility.observe(element.parentElement);
    document.addEventListener("visibilitychange", syncPlayback, {
      signal: events.signal,
    });
    element.addEventListener("webglcontextrestored", draw, {
      signal: events.signal,
    });
  } catch (error) {
    failed.value = true;
    console.error("Could not display mascot", error);
  }
});

onUnmounted(() => {
  stopMovementSound();
  clearTimeout(idleTimer);
  clearTimeout(sectionTimer);
  cancelAnimationFrame(layoutFrame);
  layoutObserver?.disconnect();
  resize?.disconnect();
  visibility?.disconnect();
  events.abort();
  if (scene) disposeModel(scene);
  renderer?.dispose();
});
</script>

<template>
  <div v-if="!failed" ref="anchor" class="guide-slot">
    <div
      ref="guide"
      class="guide"
      :class="{
        docked,
        left: section === 'gym' || section === 'faq',
      }"
    >
      <button
        type="button"
        :aria-label="$t('hero.mascot')"
        :disabled="!ready"
        @click="talk"
        class="mascot [-webkit-tap-highlight-color:transparent] cursor-pointer border-0 p-0 bg-transparent w-full"
        :class="{ invisible: !ready, playing }"
      >
        <canvas
          ref="canvas"
          class="block w-[108%] -m-[4%] aspect-square"
        ></canvas>
      </button>
      <div
        ref="speech"
        class="speech"
        :style="{ '--release': releaseMs + 'ms' }"
        role="status"
        aria-atomic="true"
      >
        <Transition
          name="remark"
          @enter="layoutObserver.observe($event)"
          @after-leave="releaseBubble"
        >
          <span v-if="message" class="bubble" @click="dismiss">{{
            message
          }}</span>
        </Transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
@property --mascot-scale {
  syntax: "<number>";
  inherits: true;
  initial-value: 1;
}
.guide-slot {
  position: absolute;
  left: max(-4vw, 50% - 87svh);
  bottom: max(-10vw, -15svh);
  width: min(33vw, 52svh);
  aspect-ratio: 1 / 1.13143;
}
.guide {
  position: fixed;
  z-index: 10;
  width: inherit;
  left: var(--home-x);
  top: var(--home);
  transform: translate(-50%, -50%);
  pointer-events: none;
  --radius: calc(var(--size) / 2);
  --mascot-scale: 1;
  --bubble-scale: calc(var(--bubble-base-scale) * var(--mascot-scale));
  --body-width: calc(var(--slot) * var(--mascot-scale));
}
.guide:not(.docked) {
  transform: translate(-50%, -50%) rotate(-8deg);
}
.guide:not(.docked):has(.bubble) {
  top: max(var(--home), var(--bubble-height) * var(--bubble-scale) + 24px);
}
.guide.docked {
  --mascot-scale: var(--scale);
  left: calc(100% - var(--inset));
  top: calc(100% - var(--radius) - 28px - env(safe-area-inset-bottom));
}
.guide.docked.left {
  left: var(--inset);
}
.mascot {
  display: block;
  pointer-events: auto;
  transform: scale(var(--mascot-scale));
}
.speech {
  position: absolute;
  inset: 0;
  --lift: calc(-0.0702 * var(--body-width));
}
.bubble {
  position: absolute;
  bottom: calc(50% - var(--right-y) * var(--body-width));
  left: calc(50% + var(--right-x) * var(--body-width));
  transform-origin: left bottom;
  transform: rotate(var(--angle, 0rad)) scale(var(--bubble-scale));
  width: max-content;
  max-width: 280px;
  border-radius: 22px 22px 22px 5px;
  padding: 13px 18px;
  background: var(--color-accent);
  color: white;
  font: italic 23px/1.17 var(--font-serif);
  letter-spacing: -0.02em;
  text-align: left;
  text-wrap: balance;
  overflow-wrap: anywhere;
  box-shadow: 0 5px 18px #47002624;
  pointer-events: auto;
  cursor: pointer;
}
.docked:not(.left) .bubble {
  transform-origin: right bottom;
  left: auto;
  right: calc(50% - var(--left-x) * var(--body-width));
  bottom: calc(50% - var(--left-y) * var(--body-width));
  border-radius: 22px 22px 5px 22px;
}
@media (max-width: 780px) {
  .guide-slot {
    width: min(46vw, 52svh);
    bottom: max(-13vw, -15svh);
  }
  .guide:not(.docked):has(.bubble) {
    left: calc(var(--gutter) + var(--radius));
    --mascot-scale: var(--scale);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .bubble {
    --angle: var(--tilt, 0rad);
  }
  .guide {
    transition:
      left 0.6s cubic-bezier(0.22, 1, 0.36, 1),
      top 0.55s ease,
      transform 0.55s ease,
      --mascot-scale 0.55s ease;
  }
  .remark-enter-active,
  .remark-leave-active {
    transition: opacity var(--release);
    pointer-events: none;
  }
  .remark-enter-from,
  .remark-leave-to {
    opacity: 0;
  }
}

.mascot::after {
  content: "";
  display: block;
  width: 78%;
  margin: 2% auto 0;
  aspect-ratio: 7;
  background: radial-gradient(
    ellipse closest-side,
    rgb(39 13 29 / 26%),
    transparent
  );
}
@media (prefers-reduced-motion: no-preference) {
  canvas,
  .speech,
  .mascot::after {
    animation: hover-up 2s cubic-bezier(0.333333, 0, 0.666667, 1) infinite
      alternate paused;
  }
  .mascot::after {
    animation-name: soften-shadow;
  }
  .playing + .speech,
  .playing canvas,
  .playing::after {
    animation-play-state: running;
  }
}
@keyframes hover-up {
  from {
    translate: 0 0;
  }
  to {
    translate: 0 var(--lift, -6.5%);
  }
}
@keyframes soften-shadow {
  to {
    transform: scale(0.72);
    opacity: 0.52;
  }
}
</style>
