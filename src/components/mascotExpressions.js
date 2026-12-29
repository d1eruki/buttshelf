import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  QuadraticBezierCurve3,
  Color,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";

const { lerp, degToRad } = MathUtils;

function mesh(parent, geometry, material) {
  const part = new Mesh(geometry, material);
  parent.add(part);
  return part;
}

// Two staggered rows follow the tapered elliptical waistband of the GLB.
function addCrystals(root) {
  const count = 56;
  const stones = new InstancedMesh(
    new IcosahedronGeometry(0.059, 0),
    new MeshStandardMaterial({
      color: 0xfff7ff,
      flatShading: true,
      roughness: 0.17,
      metalness: 0.23,
    }),
    count * 2,
  );
  const stone = new Object3D();
  for (let i = 0; i < count * 2; i++) {
    const row = i % 2;
    const angle = (Math.PI * 2 * i) / (count * 2);
    const c = Math.cos(angle);
    stone.position.set(
      (1.39 - row * 0.068) * Math.sin(angle),
      3.685 + row * 0.123 + 0.216 * c,
      (1.253 - row * 0.066) * c - 0.154,
    );
    stone.rotation.set(0.22 * i, angle, i * 0.83);
    stone.updateMatrix();
    stones.setMatrixAt(i, stone.matrix);
  }
  root.add(stones);
}

// Sample both rims together so the tint follows the full curved visor, including the bridge.
function addGlasses(parent) {
  const root = new Group();
  root.position.y = 0.054;
  parent.add(root);
  const glass = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const frame = new MeshStandardMaterial({ color: 0xd02d51, roughness: 0.24 });
  const shine = new MeshBasicMaterial({ color: 0xffedea });
  const depth = (x) => 2.405 - 0.212 * x * x;
  const rim = new CatmullRomCurve3(
    [
      [0, 2.55],
      [0.098, 2.526],
      [0.278, 2.385],
      [0.52, 2.269],
      [0.87, 2.262],
      [1.185, 2.36],
      [1.454, 2.57],
      [1.577, 2.795],
      [1.59, 2.935],
    ].map(([x, y]) => new Vector3(x, y, 0)),
  );
  const colors = [
    new Color(0xff718e),
    new Color(0x8a102c),
    new Color(0xdc1646),
  ];
  const crystal = new MeshStandardMaterial({
    color: 0xfff4fb,
    roughness: 0.22,
    flatShading: true,
  });
  const gems = new InstancedMesh(new IcosahedronGeometry(0.033), crystal, 50);
  root.add(gems);
  const gem = new Object3D();
  let index = 0;
  const upper = [],
    lower = [],
    vertices = [],
    tint = [],
    indices = [];
  for (let i = 0; i <= 128; i++) {
    const { x: span, y } = rim.getPoint(Math.abs(i - 64) / 64);
    const x = i < 64 ? -span : span,
      z = depth(x);
    const top = 2.65 + 0.285 * (span / 1.59) ** 1.45;
    lower.push(new Vector3(x, y, z));
    upper.push(new Vector3(x, top, z));
    for (let j = 0; j < 3; j++) {
      vertices.push(x, lerp(y, top, j / 2), z);
      tint.push(...colors[j].toArray(), [0.66, 0.52, 0.62][j]);
      if (i && j) {
        const k = 3 * i + j;
        indices.push(k - 4, k - 1, k, k - 4, k, k - 3);
      }
    }
  }
  const surface = new BufferGeometry();
  surface.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  surface.setAttribute("color", new Float32BufferAttribute(tint, 4));
  surface.setIndex(indices);
  mesh(root, surface, glass);
  for (const edge of [upper, lower]) {
    const path = new CatmullRomCurve3(edge);
    mesh(
      root,
      new TubeGeometry(path, 144, edge === upper ? 0.023 : 0.017, 8),
      frame,
    );
    const reflection = new CatmullRomCurve3(
      edge.map((v) => v.clone().add(new Vector3(0, 0.008, 0.021))),
    );
    mesh(root, new TubeGeometry(reflection, 144, 0.0055, 5), shine);
  }
  // Crystal star hinges at the outer tips, as on the reference glasses.
  for (const sign of [-1, 1]) {
    const star = [];
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * i) / 5 + 0.15,
        r = i % 2 ? 0.102 : 0.215;
      const x = sign * (1.485 + r * Math.sin(angle));
      star.push(new Vector3(x, 2.766 + r * Math.cos(angle), depth(x) + 0.085));
    }
    const outline = new CatmullRomCurve3(star, true);
    mesh(root, new TubeGeometry(outline, 60, 0.022, 6), crystal);
    for (const v of outline.getSpacedPoints(25).slice(0, -1)) {
      gem.position.copy(v);
      gem.rotation.z = v.y * 32;
      gem.updateMatrix();
      gems.setMatrixAt(index++, gem.matrix);
    }
  }
}

// Keep the gloss attached to the same surface coordinates through both lip shapes.
function makeLips(root) {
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
    function surface(kiss, smile) {
      const xyz = [];
      for (let i = 0; i <= cols; i++) {
        const u = (i * 2) / cols - 1,
          f = 1 - u * u;
        const center = Math.exp((-u * u) / 0.046);
        const base =
          1.953 -
          0.1 * kiss +
          0.036 * u * (1 - kiss) +
          0.126 * smile * ((u + 1) / 2) ** 3 -
          0.057 * smile * f;
        const side = Math.abs(u);
        const seam =
          base +
          f *
            lerp(
              0.052 - 0.037 * center,
              0.033 * Math.sin(2 * Math.PI * side) - 0.031 * center,
              kiss,
            );
        const crown = f ** 1.87 * (1.09 + 2.56 * u * u - 0.22 * center);
        const pout =
          f * (0.49 - 0.068 * Math.exp(-side * 9) + 0.245 * side * f);
        const edge =
          base +
          (sign > 0
            ? lerp(0.346 * crown, pout, kiss)
            : -lerp(0.348 * f ** 0.73, 0.521 * (1 - side ** 2.35), kiss));
        for (let j = 0; j <= rows; j++) {
          const t = j / rows;
          const bulge = Math.sin(t * Math.PI) ** 0.64 * f ** 0.51;
          const fold =
            sign > 0
              ? 0.038 * Math.exp(-(((side - 0.12 - 0.38 * t) / 0.065) ** 2))
              : 0.029 * Math.exp(-((u / 0.09) ** 2));
          const volume =
            0.24 + (sign > 0 ? 0.058 * center : 0) - fold * (1 - t);
          xyz.push(
            u * lerp(0.673, 0.615, kiss),
            lerp(seam, edge, t),
            1.932 +
              (0.142 + 0.097 * kiss) * f +
              lerp(0.158, volume, kiss) * bulge -
              0.081 * t * t * f -
              0.019 * kiss * center,
          );
        }
      }
      return new Float32BufferAttribute(xyz, 3);
    }
    const [base, ...targets] = [surface(0, 0), surface(1, 0), surface(0, 1)];
    geometry.morphAttributes.normal = targets.map((target) => {
      geometry.setAttribute("position", target);
      geometry.computeVertexNormals();
      return geometry.attributes.normal.clone();
    });
    geometry.setAttribute("position", base);
    geometry.computeVertexNormals();
    geometry.morphAttributes.position = targets;
    pieces.push(
      mesh(
        root,
        geometry,
        new MeshStandardMaterial({
          roughness: 0.255,
          vertexColors: true,
          side: DoubleSide,
        }),
      ),
    );
  }
  // Both halves share the same seam at the first vertex of each column.
  const seamIndex = (cols / 2) * (rows + 1);
  function mouthPosition(target) {
    const lip = pieces[0];
    lip.getVertexPosition(seamIndex, target);
    return target.applyMatrix4(lip.matrixWorld);
  }
  function pose(kiss, wink) {
    for (const lip of pieces) {
      lip.morphTargetInfluences[0] = kiss;
      lip.morphTargetInfluences[1] = wink;
    }
  }
  return { pose, mouthPosition };
}

function taperedCurve(parent, material, start, control, end, width, taper) {
  const path = new QuadraticBezierCurve3(start, control, end);
  const geometry = new TubeGeometry(path, 18, width, 8);
  const positions = geometry.attributes.position;
  for (let i = 0; i <= 18; i++) {
    const t = i / 18,
      center = path.getPointAt(t);
    const factor = taper
      ? (1 - t) ** 0.72
      : (0.48 + 0.65 * t) * Math.sin(t * Math.PI) ** 0.19 * 1.18;
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j;
      const p = new Vector3()
        .fromBufferAttribute(positions, k)
        .sub(center)
        .multiplyScalar(factor)
        .add(center);
      positions.setXYZ(k, p.x, p.y, p.z);
    }
  }
  geometry.computeVertexNormals();
  return mesh(parent, geometry, material);
}

function makeIrisMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const iris = ctx.createLinearGradient(0, 0, 0, 128);
  iris.addColorStop(0, "#425875");
  iris.addColorStop(0.56, "#7894ad");
  iris.addColorStop(1, "#a9cee4");
  ctx.fillStyle = iris;
  ctx.fillRect(0, 0, 128, 128);

  function oval(x, y, width, height, angle, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  oval(64, 64, 40, 40, 0, "#020309");
  const sheen = ctx.createLinearGradient(0, 40, 0, 86);
  sheen.addColorStop(0, "rgba(204, 228, 255, 0.28)");
  sheen.addColorStop(1, "rgba(204, 228, 255, 0)");
  oval(61, 49, 52, 32, -0.16, sheen);
  oval(43, 67, 12, 8, -0.52, "#ffffff");
  oval(82, 87, 6, 6, 0, "#f1faff");
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const material = new MeshStandardMaterial({ map, roughness: 0.16 });
  material.addEventListener("dispose", () => map.dispose());
  return material;
}

function makeLidGeometry(sign) {
  const geometry = new SphereGeometry(
    1,
    36,
    18,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const positions = geometry.attributes.position;
  const colors = [];
  const silver = new Color(0x969ba6);
  const graphite = new Color(0x474956);
  const charcoal = new Color(0x100f16);
  const shade = new Color();
  for (let i = 0; i < positions.count; i++) {
    const outward = sign * positions.getX(i);
    const height = positions.getY(i);
    const corner = MathUtils.smoothstep(outward, 0, 0.88);
    const lash = 1 - MathUtils.smoothstep(height, 0, 0.43);
    shade
      .copy(graphite)
      .lerp(silver, 0.42 * MathUtils.smoothstep(height, 0.38, 1))
      .lerp(charcoal, 1 - (1 - corner) * (1 - 0.96 * lash));
    colors.push(...shade.toArray());
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

// Anchor the flecks to the lid and vary their shine with the viewing angle.
function shadeShimmer(shader) {
  shader.vertexShader =
    "varying vec2 lidCoord;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    lidCoord = position.xy;`,
    );
  shader.fragmentShader =
    "varying vec2 lidCoord;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    vec2 grid = lidCoord * 13.0;
    vec2 seed = fract(sin(mat2(127.1, 311.7, 269.5, 183.3) * floor(grid)) * 4375.54);
    float dist = length(fract(grid) - (0.22 + 0.56 * seed));
    float sparkle = smoothstep(0.36, 0.97, cos(6.28 * seed.x + 14.0 * normal.x + 9.0 * normal.y));
    float fleck = 1.0 - smoothstep(0.06, 0.24 + 0.25 * fwidth(dist), dist);
    vec2 offset = (lidCoord - vec2(0.0, 0.48)) * vec2(1.0, 1.35);
    float mask = 1.0 - smoothstep(0.12, 0.71, length(offset));
    outgoingLight += vec3(0.86, 0.92, 1.0) * mask * (0.078 + 1.15 * sparkle * fleck);
    #include <opaque_fragment>`,
    );
}

export function createExpressions(model) {
  const root = model.children[0];
  const parts = [...root.children];
  const find = (prefix) =>
    parts.find((p) => p.userData.name?.startsWith(prefix));
  for (const part of parts)
    if (/^(Smile|Lash|Brow|Spark)/.test(part.userData.name))
      part.visible = false;
  const liner = new MeshStandardMaterial({
    color: 0x160c13,
    roughness: 0.37,
    side: DoubleSide,
  });
  const browMaterial = liner.clone();
  browMaterial.color.setHex(0xb68e6b);
  const shadow = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    side: DoubleSide,
  });
  shadow.onBeforeCompile = shadeShimmer;
  addCrystals(root);
  addGlasses(root);
  const lips = makeLips(root);
  const irisMaterial = makeIrisMaterial();

  function createEye(side, sign) {
    const white = find("Eye." + side),
      pupil = find("Pupil." + side);
    const pivot = new Group();
    root.add(pivot);
    pivot.position.set(0.666 * sign, 0, 1.76);
    const eye = new Group();
    pivot.add(eye);
    eye.add(white, pupil);
    white.position.set(0, 0, 0);
    white.rotation.set(0, 0, 0);
    white.scale.set(0.478, 0.465, 0.247);
    pupil.scale.set(0.228, 0.248, 0.091);
    // Project onto the local eye plane so the iris turns with the pupil.
    const positions = pupil.geometry.attributes.position;
    const uv = new Float32BufferAttribute(
      new Float32Array(positions.count * 2),
      2,
    );
    for (let i = 0; i < positions.count; i++) {
      uv.setXY(i, (positions.getX(i) + 1) / 2, (positions.getY(i) + 1) / 2);
    }
    pupil.geometry.setAttribute("uv", uv);
    pupil.material = irisMaterial;
    const lid = new Group();
    pivot.add(lid);
    const dome = mesh(lid, makeLidGeometry(sign), shadow);
    // Cover the sclera even when the forward-set lid shifts in projection.
    const lidRadius = 0.526;
    dome.scale.set(lidRadius, 0.505, 0.106);
    const rim = new QuadraticBezierCurve3(
      new Vector3(-lidRadius, 0, 0.119),
      new Vector3(0, 0.04, 0.119),
      new Vector3(lidRadius, 0, 0.119),
    );
    const edge = new TubeGeometry(rim, 22, 0.035, 9);
    const arched = edge.attributes.position.clone();
    for (let i = 0; i < arched.count; i++) {
      const offset = arched.getX(i) / lidRadius;
      arched.setY(i, arched.getY(i) + 0.085 * (1 - offset * offset));
    }
    edge.morphAttributes.position = [arched];
    const linerEdge = mesh(lid, edge, liner);
    const lashes = new Group();
    lid.add(lashes);
    lashes.scale.x = sign;
    for (let i = 0; i < 8; i++) {
      const t = i / 7,
        x = 0.126 + t * 0.315;
      taperedCurve(
        lashes,
        liner,
        new Vector3(x, 0.009, 0.121),
        new Vector3(x + 0.117 + 0.26 * t, 0.03 + 0.03 * t, 0.164),
        new Vector3(
          x + 0.075 + 0.332 * t,
          0.196 + 0.225 * t + 0.055 * Math.sin(t * Math.PI),
          0.192,
        ),
        0.032 + 0.035 * t,
        true,
      );
    }
    const brow = taperedCurve(
      root,
      browMaterial,
      new Vector3(0.433 * sign, 0, -0.15),
      new Vector3(0.105 * sign, sign > 0 ? 0.321 : 0.163, 0.045),
      new Vector3(-0.433 * sign, 0, 0),
      0.069,
      false,
    );
    return (x, y, kiss, wink, blink, roll, squint) => {
      const right = sign > 0;
      const shut = Math.max(
        blink,
        right ? wink : 0,
        squint * (right ? 0.52 : 0.37),
      );
      const openness = 1 - shut;
      pivot.position.y = 2.987 + sign * 0.057 * (1 - kiss);
      pivot.rotation.z =
        sign * (0.081 + 0.207 * kiss + 0.042 * wink + 0.24 * squint);
      const lift =
        (0.045 - 0.053 * kiss + 0.055 * wink + 0.1 * roll) * openness;
      eye.visible = openness > 0.045;
      eye.scale.y = Math.max(0.001, openness);
      pupil.rotation.set(-y * 1.3, x * 1.67, 0.16);
      pupil.position.set(x, y, 0.23 - 0.62 * (x * x + y * y));
      lid.position.set(0, lift - 0.025 * shut, 0.332);
      linerEdge.morphTargetInfluences[0] = shut;
      lashes.position.y = 0.029 * shut;
      dome.scale.y = 0.505 - lift - 0.26 * shut;
      brow.position.set(
        0.704 * sign,
        (right ? 3.596 : 3.464) +
          kiss * (right ? -0.06 : 0.022) +
          wink * (right ? -0.08 : 0.065) +
          roll * 0.046 -
          squint * 0.05,
        1.72,
      );
      brow.rotation.z = right
        ? 0.321 - 0.059 * kiss - 0.69 * wink + 0.18 * squint
        : -0.137 - 0.206 * kiss - 0.159 * wink - 0.27 * squint;
    };
  }
  const left = createEye("L", -1),
    right = createEye("R", 1);
  function choose(preferred) {
    return preferred ?? (Math.random() < 0.5 ? "wink" : "kiss");
  }
  function pose(name, amount, gaze, blink, turn) {
    const kiss = name === "kiss" ? amount : 0,
      wink = name === "wink" ? amount : 0,
      roll = name === "roll" ? amount : 0,
      squint = name === "squint" ? amount : 0;
    const follow = degToRad(1) * (1 - amount);
    model.parent.rotation.set(
      -3 * turn.y * follow - 0.062 * kiss - 0.05 * roll,
      5 * turn.x * follow + 0.095 * kiss - 0.083 * wink,
      -1.5 * turn.x * follow + 0.021 * kiss - 0.144 * wink + 0.082 * squint,
      "ZXY",
    );
    const x = lerp(gaze.x, name === "wink" ? 0.137 : 0.092, amount);
    const y = lerp(gaze.y, name === "wink" ? 0.093 : 0.012, amount);
    const gazeX =
      x - 0.15 * roll + 0.105 * Math.sin(roll * Math.PI) - 0.21 * squint;
    const gazeY = y + 0.194 * roll - 0.048 * squint;
    left(gazeX, gazeY, kiss, wink, blink, roll, squint);
    right(gazeX, gazeY, kiss, wink, blink, roll, squint);
    lips.pose(kiss, wink);
  }
  return { choose, pose, mouthPosition: lips.mouthPosition };
}
