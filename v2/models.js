/* The medal and the passport as solid models, for browsers with 3D graphics. The medal is the app's own, exported from
   it; the passport is made here, with the app's pages, and its leaves bend as they turn. The rest of the site only
   knows `turn(0…1)`; a finger or the mouse can also turn them sideways. */
import * as THREE from "./three.module.min.js";

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const base = new URL(".", import.meta.url);
const bytes = async (name) => {
  const reply = await fetch(new URL(name, base));
  if (!reply.ok) throw new Error(name);
  return reply;
};
const picture = async (name, renderer) => {
  const image = await createImageBitmap(await (await bytes(name)).blob(), { imageOrientation: "flipY", premultiplyAlpha: "none" });
  const map = new THREE.Texture(image);
  map.flipY = false; // already turned over, by the line above
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  map.needsUpdate = true;
  return map;
};

/* A canvas larger than its figure, so nothing is cut at the figure's edges. `tall` is how much of the model's world
   the figure's height shows. */
const stand = (figure, tall, pose) => {
  const canvas = document.createElement("canvas");
  canvas.className = "solid";
  canvas.setAttribute("aria-hidden", "true");
  figure.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, .1, 60);
  let p = 0, drawn = -1, side = 0, speed = 0, held = null, running = false, lost = false;
  camera.position.z = tall * 3.4;

  const draw = () => {
    if (lost) return;
    pose(p, side);
    renderer.render(scene, camera);
  };
  // A turn given by hand goes on for a moment, then the model comes back to its place.
  const swing = () => {
    if (held === null) { side += speed; speed *= .94; side *= .965; }
    draw();
    running = held !== null || Math.abs(speed) > .0005 || Math.abs(side) > .002;
    if (running) requestAnimationFrame(swing); else { side = 0; draw(); }
  };
  figure.addEventListener("pointerdown", (e) => { held = e.clientX; speed = 0; figure.setPointerCapture(e.pointerId); if (!running) { running = true; requestAnimationFrame(swing); } });
  figure.addEventListener("pointermove", (e) => { if (held === null) return; speed = (e.clientX - held) * .011; side += speed; held = e.clientX; });
  for (const end of ["pointerup", "pointercancel"]) figure.addEventListener(end, () => { held = null; });

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = 2 * Math.atan(h / figure.clientHeight * tall / 2 / camera.position.z) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    drawn = -1;
  };
  return {
    renderer, scene, camera, canvas, size,
    turn(at) { p = at; if (Math.abs(p - drawn) > .0002) { drawn = p; if (!running) draw(); } },
    /* Everything is sent to the graphics card now, so the first turn has nothing to wait for. */
    async ready() {
      size();
      await renderer.compileAsync(scene, camera);
      draw();
      figure.classList.add("live");
    },
    whenLost(then) { canvas.addEventListener("webglcontextlost", () => { lost = true; figure.classList.remove("live"); canvas.remove(); then(); }); },
  };
};

/* The medal ---------------------------------------------------------------------------------------------------- */
export const medal = async (figure, lang) => {
  const [packed, { width, height }] = await Promise.all([bytes(`${lang}-medal.bin.gz`), { width: 512, height: 256 }]);
  const data = await new Response(packed.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const top = new Uint8Array(data).indexOf(10), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 0, top)));

  const body = new THREE.Group();
  const it = stand(figure, .148, (p, side) => {
    // In from its back, one turn and a half, then it rests facing you.
    body.rotation.set(.02, (1 - ease(p / .72)) * -Math.PI * 1.9 + Math.sin(clamp((p - .72) / .28) * Math.PI) * .22 + side, 0);
  });
  const { renderer, scene } = it;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  // The app's photo studio: soft boxes above and in front, a bright horizon, a dark floor.
  const room = Object.assign(document.createElement("canvas"), { width, height }), c = room.getContext("2d");
  const wall = c.createLinearGradient(0, 0, 0, height);
  for (const [at, white] of [[0, 1], [.38, .35], [.5, .95], [.75, .02]]) wall.addColorStop(at, `rgb(${[0, 0, 0].fill(Math.round(white * 255))})`);
  c.fillStyle = wall; c.fillRect(0, 0, width, height);
  c.fillStyle = "#fff";
  for (const [x, y, w, h] of [[200, 36, 110, 50], [40, 46, 70, 60], [400, 46, 60, 70]]) { c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); c.fill(); }
  const sky = new THREE.CanvasTexture(room);
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace;
  scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(sky).texture;
  scene.environmentIntensity = 1.25;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-.25, .35, .45);
  scene.add(sun, body);

  const cloth = await picture("ribbon.webp", renderer);
  let at = top + 1;
  for (const { finish, color, points, indices } of head.meshes) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int16Array(data, at, points * 4), 4), 3, 0, true)); at += points * 8;
    shape.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(data, at, points * 4), 4), 3, 0, true)); at += points * 4;
    if (finish === "ribbon") { shape.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(data, at, points * 2), 2, true)); at += points * 4; }
    shape.setIndex(new THREE.BufferAttribute(new Uint32Array(data, at, indices), 1)); at += indices * 4;
    const tint = new THREE.Color().setRGB(...color, THREE.SRGBColorSpace);
    const look = {
      body: { color: tint, metalness: 1, roughness: .42 },
      polish: { color: tint, metalness: 1, roughness: .16 },
      enamel: { color: tint, metalness: 0, roughness: .3, clearcoat: .8, clearcoatRoughness: .08 },
      ribbon: { map: cloth, metalness: 0, roughness: .8 },
    }[finish];
    const piece = new THREE.Mesh(shape, new THREE[finish === "enamel" ? "MeshPhysicalMaterial" : "MeshStandardMaterial"](look));
    piece.scale.setScalar(head.unit);
    piece.position.y = -.006; // with a little of its ribbon in the picture
    piece.frustumCulled = false;
    body.add(piece);
  }
  await it.ready();
  return it;
};

/* The passport ------------------------------------------------------------------------------------------------- */
const TALL = 1, WIDE = .7, COLUMNS = 28;

/* A leaf: a sheet with a front and a back, its columns laid one after the other, each at its own angle. */
const leaf = (front, back, rest, pages) => {
  const count = (COLUMNS + 1) * 2, place = new Float32Array(count * 3), normal = new Float32Array(count * 3), behind = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2), mirrored = new Float32Array(count * 2), index = [], turned = [];
  for (let i = 0; i <= COLUMNS; i++) for (let j = 0; j < 2; j++) {
    const k = i * 2 + j, u = i / COLUMNS;
    place[k * 3 + 1] = (j - .5) * TALL * .972;
    uv.set([u, j], k * 2); mirrored.set([1 - u, j], k * 2);
    if (i < COLUMNS && !j) { index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); turned.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const where = new THREE.BufferAttribute(place, 3).setUsage(THREE.DynamicDrawUsage), group = new THREE.Group(), faces = [];
  for (const [map, coordinates, order, normals] of [[front, uv, index, normal], [back, mirrored, turned, behind]]) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", where);
    shape.setAttribute("normal", new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
    shape.setAttribute("uv", new THREE.BufferAttribute(coordinates, 2));
    shape.setIndex(order);
    const face = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map, roughness: .92, alphaTest: .5 }));
    face.castShadow = face.receiveShadow = true; face.frustumCulled = false;
    group.add(face); faces.push(shape);
  }
  let last = -1;
  group.turn = (t) => {
    if (t === last) return;
    last = t;
    let x = .004, z = mix(pages - rest, rest + 1, ease(t)) * .0022;
    for (let i = 0; i <= COLUMNS; i++) {
      // The free edge goes first and pulls the rest of the page after it.
      const angle = Math.PI * ease(t * 1.5 - .5 * (1 - i / COLUMNS)), s = Math.sin(angle), c = Math.cos(angle);
      if (i) { x += c * WIDE * .985 / COLUMNS; z += s * WIDE * .985 / COLUMNS; }
      for (let j = 0; j < 2; j++) {
        const k = (i * 2 + j) * 3;
        place[k] = x; place[k + 2] = z;
        normal[k] = -s; normal[k + 2] = c; behind[k] = s; behind[k + 2] = -c;
      }
    }
    where.needsUpdate = true;
    for (const shape of faces) shape.attributes.normal.needsUpdate = true;
  };
  return group;
};

export const passport = async (figure, lang) => {
  const book = new THREE.Group(), leaves = [];
  let cover = null, room = 1;
  const it = stand(figure, 1.16, (p, side) => {
    const open = ease(p / .26);
    cover.rotation.y = -Math.PI * open;
    cover.position.z = mix(.011, -.0025, open); // over the pages while shut, under them once open
    leaves[0].turn(clamp((p - .3) / .26)); leaves[1].turn(clamp((p - .62) / .26));
    // Shut, it stands in the middle; open, its spine does.
    const scale = mix(1, room, open);
    book.position.set(-WIDE / 2 * scale * (1 - open), 0, 0);
    book.scale.setScalar(scale);
    book.rotation.set(mix(-.16, -.42, open), mix(.42, 0, open) + side * .5 + Math.sin(p * Math.PI * 2) * .05, mix(-.05, 0, open));
  });
  const { renderer, scene, size } = it;
  it.size = () => {
    size();
    // Open it is twice as wide: no wider than the screen, nor than the space beside the words.
    room = clamp(Math.min(innerWidth * .97, figure.clientWidth * 1.5) / (figure.clientHeight / 1.16 * WIDE * 2 * 1.06), .3, 1);
  };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-.7, 1.5, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0012; sun.shadow.normalBias = .004;
  Object.assign(sun.shadow.camera, { left: -1.1, right: 1.1, top: 1, bottom: -1, near: .5, far: 6 });
  scene.add(new THREE.HemisphereLight(0xfffaf2, 0xd6cdd8, 1.66), sun, book);

  const [front, inside, ...pages] = await Promise.all(["cover", 0, 1, 2, 3, 4, 5].map((n) => picture(`${lang}-pass-${n}.webp`, renderer)));

  // Night-blue leather boards, a little larger than the pages.
  const board = (shift) => {
    const r = .03, w = WIDE, h = TALL, s = new THREE.Shape();
    s.moveTo(0, -h / 2); s.lineTo(w - r, -h / 2); s.quadraticCurveTo(w, -h / 2, w, -h / 2 + r); s.lineTo(w, h / 2 - r); s.quadraticCurveTo(w, h / 2, w - r, h / 2); s.lineTo(0, h / 2); s.closePath();
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .009, bevelEnabled: false, curveSegments: 10 }), new THREE.MeshStandardMaterial({ color: 0x0b1430, roughness: .62 }));
    mesh.position.z = shift; mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const plate = (map, w, h, z, back = false) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: back ? .92 : .5, alphaTest: .5 }));
    mesh.position.set(w / 2 + (back ? .004 : 0), 0, z); mesh.receiveShadow = true;
    if (back) mesh.rotation.y = Math.PI;
    return mesh;
  };
  cover = new THREE.Group();
  cover.add(board(0), plate(front, WIDE, TALL, .0096), plate(inside, WIDE * .985, TALL * .972, -.0006, true));
  leaves.push(leaf(pages[0], pages[1], 0, 3), leaf(pages[2], pages[3], 1, 3));
  book.add(board(-.012), plate(pages[4], WIDE * .985, TALL * .972, .0012), ...leaves, cover);
  it.size();
  await it.ready();
  return it;
};
