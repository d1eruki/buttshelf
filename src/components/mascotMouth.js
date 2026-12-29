import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const { lerp, smoothstep } = MathUtils;

function makeTeeth(parent, upper) {
  const row = new Group();
  const enamel = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
  });
  const toothHeight = upper ? 0.179 : 0.116;
  let offset = 0;
  for (const width of upper ? [0.175, 0.14, 0.121] : [0.125, 0.121, 0.112]) {
    const x = offset + width / 2;
    const shape = new RoundedBoxGeometry(
      width + 0.004,
      toothHeight,
      0.078,
      3,
      0.026,
    );
    const positions = shape.attributes.position;
    const colors = [];
    for (let i = 0; i < positions.count; i++) {
      const height = (upper ? 1 : -1) * positions.getY(i);
      const tint = new Color(upper ? 0xfff6eb : 0xf3daca);
      tint.multiplyScalar(
        (1 - 1.56 * x * x) * (1 - 0.72 * smoothstep(height, -0.067, 0.07)),
      );
      colors.push(...tint.toArray());
    }
    shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
    for (const side of [-1, 1]) {
      const tooth = new Mesh(shape, enamel);
      tooth.position.set(
        side * x,
        ((upper ? 1 : -1) * toothHeight) / 2,
        1.996 - 0.46 * x * x,
      );
      tooth.rotation.y = side * x * 0.92;
      row.add(tooth);
    }
    offset += width;
  }
  parent.add(row);
  return row;
}

// Rings run from the root inside the mouth to the rounded tip.
function makeTongue(parent) {
  const geometry = new BufferGeometry();
  const rings = 32,
    sides = 40;
  const position = new Float32BufferAttribute(
    new Float32Array((rings + 1) * sides * 3),
    3,
  );
  const indices = [],
    colors = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      if (i < rings) indices.push(a, b, a + sides, b, b + sides, a + sides);
      const angle = (2 * Math.PI * j) / sides;
      const groove = Math.exp(-((Math.cos(angle) / 0.1) ** 2));
      const tint = new Color(0xfa6682).lerp(
        new Color(0x8a153c),
        0.6 * (1 - i / rings) ** 2 +
          0.16 * groove +
          0.19 * Math.max(0, -Math.sin(angle)),
      );
      colors.push(...tint.toArray());
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const tongue = new Mesh(
    geometry,
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.235,
      side: DoubleSide,
    }),
  );
  tongue.frustumCulled = false;
  parent.add(tongue);
  let resting = false;
  return (open, lick, out, sweep) => {
    const reach = smoothstep(lick + out, 0, 1);
    tongue.visible = open > 0;
    if (!tongue.visible || (resting && reach === 0)) return;
    resting = reach === 0;
    // Keep the tip inside the mouth until it passes the incisors.
    tongue.material.color.setScalar(lerp(0.32, 1, reach));
    const lift = smoothstep(reach, 0.36, 1);
    const elevation = 1.905 + 0.053 * smoothstep(reach, 0, 0.43);
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const round = Math.sqrt(1 - t ** 3.5);
      const bend = Math.max(0, (t - 0.28) / 0.72) ** 1.45;
      const angle = (lick * 1.15 - out * 1.42) * smoothstep(t, 0.23, 0.88);
      for (let j = 0; j < sides; j++) {
        const a = (2 * Math.PI * j) / sides,
          u = Math.cos(a);
        const h =
          (0.117 * Math.sin(a) - 0.026 * Math.exp(-((u / 0.11) ** 2))) *
          round *
          (0.62 + 0.38 * reach);
        position.setXYZ(
          i * sides + j,
          u * round * (0.333 - 0.068 * lick) +
            reach * t * t * lick * (0.235 + 0.21 * sweep),
          elevation +
            lift * (lick * 0.342 - out * 0.625) * bend +
            h * Math.cos(angle),
          1.875 +
            (0.115 + reach * (0.455 + 0.12 * out)) *
              Math.sin(t * Math.PI * 0.51) -
            h * Math.sin(angle),
        );
      }
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

// Keep the gloss attached to the same surface coordinates through all lip shapes.
export function makeMouth(root) {
  const pieces = [];
  const cols = 96,
    rows = 36;
  for (const sign of [1, -1]) {
    const geometry = new BufferGeometry(),
      indices = [],
      colors = [];
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) {
        const u = (i * 2) / cols - 1,
          t = j / rows;
        const color = new Color(sign === 1 ? 0xf45a89 : 0xff729f);
        color.multiplyScalar(0.54 + 0.46 * Math.sin(t * Math.PI) ** 0.38);
        const reflected = (x, y, w, h) =>
          Math.exp(-(((u - x) / w) ** 2 + ((t - y) / h) ** 2));
        const side = Math.abs(u);
        const gloss =
          sign === 1
            ? reflected(Math.sign(u) * 0.14, 0.7 + side * 0.19, 0.103, 0.061) +
              reflected(0.46, 0.6, 0.038, 0.052)
            : reflected(
                Math.sign(u) * 0.257,
                0.415 - side * 0.57,
                0.089,
                0.082,
              ) +
              reflected(Math.sign(u) * 0.104, 0.396, 0.025, 0.075) +
              reflected(0.41, 0.21, 0.027, 0.052);
        colors.push(
          ...color
            .lerp(new Color(0xfff9ff), Math.min(1, gloss * 1.46))
            .toArray(),
        );
        if (i === cols || j === rows) continue;
        const a = i * (rows + 1) + j,
          b = a + rows + 1;
        if (sign > 0) indices.push(a, b, a + 1, b, b + 1, a + 1);
        else indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    geometry.setIndex(indices);
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    function surface(kiss, smile, bite = 0, smirk = 0, lick = 0, tongue = 0) {
      const xyz = [];
      for (let i = 0; i <= cols; i++) {
        const u = (i * 2) / cols - 1,
          f = 1 - u * u;
        const center = Math.exp((-u * u) / 0.046);
        // Match both contours at the commissure, including their depth.
        const corner = smoothstep(Math.abs(u), 0.76, 1);
        const pinch =
          (1 - corner) * bite * Math.exp(-(((u - 0.26) / 0.43) ** 4));
        const opening =
          f ** 1.6 *
          (bite * (0.18 - 0.13 * u) +
            smirk * (0.116 + 0.14 * u) +
            lick * 0.27 +
            tongue * 0.33);
        const gap = Math.max(0, opening);
        const base =
          1.953 +
          smirk *
            (0.265 * ((u + 1) / 2) ** 3 -
              0.037 * Math.max(0, u) ** 10 -
              0.065 * f) +
          0.018 * pinch -
          0.1 * kiss +
          0.036 * u * (1 - kiss) +
          0.126 * smile * ((u + 1) / 2) ** 3 -
          0.057 * smile * f;
        const side = Math.abs(u);
        const seam =
          base +
          sign * gap * 0.5 +
          (sign < 0 ? Math.min(gap, 0.099 * pinch) : 0) +
          f *
            lerp(
              0.052 - 0.037 * center,
              0.033 * Math.sin(2 * Math.PI * side) - 0.031 * center,
              kiss,
            );
        const crown = f ** 1.87 * (1.09 + 2.56 * u * u - 0.22 * center);
        const pout =
          f * (0.49 - 0.068 * Math.exp(-side * 9) + 0.245 * side * f);
        const contour =
          base +
          (sign < 0 ? 0.118 * pinch : 0) +
          sign * gap * 0.28 +
          (sign > 0
            ? lerp(0.346 * crown, pout, kiss)
            : -lerp(0.348 * f ** 0.73, 0.521 * (1 - side ** 2.35), kiss));
        const edge = lerp(contour, seam + sign * 0.21 * f ** 0.72, corner);
        for (let j = 0; j <= rows; j++) {
          const t = j / rows;
          const bulge =
            Math.sin(t * Math.PI) ** 0.64 * f ** (0.51 + 0.46 * corner);
          const fold =
            sign > 0
              ? 0.038 * Math.exp(-(((side - 0.12 - 0.38 * t) / 0.065) ** 2))
              : 0.029 * Math.exp(-((u / 0.09) ** 2));
          const volume =
            0.24 + (sign > 0 ? 0.058 * center : 0) - fold * (1 - t);
          xyz.push(
            u * (lerp(0.673, 0.615, kiss) + 0.062 * smirk),
            lerp(seam, edge, t),
            1.932 +
              (0.142 + 0.097 * kiss) * f +
              (lerp(0.158, volume, kiss) - (sign < 0 ? 0.125 * pinch : 0)) *
                bulge -
              0.081 * t * t * f -
              0.019 * kiss * center * f -
              (sign < 0 ? 0.043 * pinch * (1 - t) : 0),
          );
        }
      }
      return new Float32BufferAttribute(xyz, 3);
    }
    const [base, ...targets] = [
      surface(0, 0),
      surface(1, 0),
      surface(0, 1),
      surface(0, 0, 1),
      surface(0, 0, 0, 1),
      surface(0, 0, 0, 0, 1),
      surface(0, 0, 0, 0, 0, 1),
    ];
    geometry.morphAttributes.normal = targets.map((target) => {
      geometry.setAttribute("position", target);
      geometry.computeVertexNormals();
      return geometry.attributes.normal.clone();
    });
    geometry.setAttribute("position", base);
    geometry.computeVertexNormals();
    geometry.morphAttributes.position = targets;
    const lip = new Mesh(
      geometry,
      new MeshStandardMaterial({
        roughness: 0.255,
        vertexColors: true,
        side: DoubleSide,
      }),
    );
    root.add(lip);
    pieces.push(lip);
  }
  const inside = new Mesh(
    new SphereGeometry(1, 40, 20),
    new MeshBasicMaterial({ color: 0x5b102a }),
  );
  inside.position.set(0, 1.985, 1.904);
  inside.scale.set(0.577, 0.216, 0.053);
  root.add(inside);
  const upper = makeTeeth(root, true),
    lower = makeTeeth(root, false);
  const tongue = makeTongue(root);
  const center = (cols / 2) * (rows + 1);
  const bottom = new Vector3();
  function mouthPosition(target) {
    pieces[0].getVertexPosition(center, target);
    pieces[1].getVertexPosition(center, bottom);
    return target.lerp(bottom, 0.5).applyMatrix4(pieces[0].matrixWorld);
  }
  function pose(kiss, wink, bite, smirk, lick, out, sweep) {
    for (const lip of pieces) {
      const weights = lip.morphTargetInfluences;
      weights[0] = kiss;
      weights[1] = wink;
      weights[2] = bite;
      weights[3] = smirk;
      weights[4] = lick;
      weights[5] = out;
    }
    const open = bite + smirk + lick + out;
    inside.visible = upper.visible = lower.visible = open > 0;
    inside.rotation.z = 0.05 + smirk * 0.17;
    upper.position.y =
      1.999 - 0.016 * bite + 0.031 * out + 0.009 * lick - 0.048 * smirk;
    lower.position.y = 1.956 - 0.116 * out - 0.084 * lick - 0.098 * smirk;
    upper.rotation.z = lower.rotation.z = 0.04 + 0.154 * smirk - 0.056 * bite;
    tongue(open, lick, out, sweep);
  }
  return { pose, mouthPosition };
}
