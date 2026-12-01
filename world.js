/** Build a self-contained industrial facility. All dimensions are in world units. */
export function createWorld(THREE, scene) {
  const colliders = [];
  const collectibles = [];
  const spawn = new THREE.Vector3(-43, 0, 42);

  scene.background = new THREE.Color(0x101a20);
  scene.fog = new THREE.Fog(0x101a20, 45, 115);
  scene.add(new THREE.HemisphereLight(0x9ec9db, 0x30302b, 1.25));
  const fill = new THREE.DirectionalLight(0xa6c0cd, 1.1);
  fill.position.set(-20, 45, 10);
  scene.add(fill);
  const warmLight = new THREE.PointLight(0xffbd72, 48, 45, 2);
  warmLight.position.set(-22, 8, 8);
  scene.add(warmLight);
  const coolLight = new THREE.PointLight(0x77dfff, 48, 45, 2);
  coolLight.position.set(25, 8, -20);
  scene.add(coolLight);

  const mat = {
    floor: new THREE.MeshStandardMaterial({ color: 0x36464b, roughness: 0.94 }),
    floorDark: new THREE.MeshStandardMaterial({ color: 0x27373c, roughness: 0.9 }),
    wall: new THREE.MeshStandardMaterial({ color: 0x26373e, roughness: 0.85, metalness: 0.2 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x52636a, roughness: 0.65, metalness: 0.55 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x192a30, roughness: 0.68, metalness: 0.5 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xa86831, roughness: 0.7, metalness: 0.25 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe7b941, roughness: 0.75 }),
    crate: new THREE.MeshStandardMaterial({ color: 0x87694b, roughness: 0.9 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x315b68, roughness: 0.6, metalness: 0.5 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xd7efff, emissive: 0x91d5ff, emissiveIntensity: 1.5, roughness: 0.4 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xffc15e, emissive: 0xff8a26, emissiveIntensity: 1.1 }),
    green: new THREE.MeshStandardMaterial({ color: 0x72ffd3, emissive: 0x22db99, emissiveIntensity: 1.5 }),
  };

  // One draw call per material for the static boxwork, even for hundreds of details.
  const batches = new Map();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  function box(material, x, y, z, w, h, d) {
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push([x, y, z, w, h, d]);
  }
  function solid(x, z, w, d, height) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, height });
  }

  // Broad concrete floor, expansion joints, and subtle inset service lanes.
  box(mat.floor, 0, -0.25, 0, 100, 0.5, 100);
  for (let n = -40; n <= 40; n += 10) {
    box(mat.floorDark, n, 0.006, 0, 0.07, 0.012, 99);
    box(mat.floorDark, 0, 0.006, n, 99, 0.012, 0.07);
  }
  for (let z = -44; z <= 44; z += 8) {
    box(mat.yellow, -39, 0.015, z, 0.12, 0.025, 3.2);
    box(mat.yellow, 31, 0.015, z, 0.12, 0.025, 3.2);
  }

  // Sealed perimeter. Colliders match the wall footprints, leaving the interior open.
  for (const [x, z, w, d] of [[0, -50, 102, 2], [0, 50, 102, 2], [-50, 0, 2, 100], [50, 0, 2, 100]]) {
    box(mat.wall, x, 4.5, z, w, 9, d);
    solid(x, z, w, d, 9);
  }
  for (let p = -44; p <= 44; p += 8) {
    for (const z of [-48.9, 48.9]) {
      box(mat.steel, p, 4.4, z, 0.45, 8.8, 0.35);
      box(mat.dark, p, 1.1, z, 7.5, 1.7, 0.2);
      box(mat.yellow, p, 2.05, z, 7.4, 0.08, 0.22);
    }
    for (const x of [-48.9, 48.9]) {
      box(mat.steel, x, 4.4, p, 0.35, 8.8, 0.45);
      box(mat.dark, x, 1.1, p, 0.2, 1.7, 7.5);
      box(mat.yellow, x, 2.05, p, 0.22, 0.08, 7.4);
    }
  }
  // Overhead beams and emissive fixtures; the room stays visible without costly shadow maps.
  for (const z of [-38, -18, 2, 22, 42]) {
    box(mat.dark, 0, 8.8, z, 98, 0.4, 0.55);
    for (const x of [-36, -12, 12, 36]) {
      box(mat.steel, x, 8.25, z, 5, 0.24, 1.15);
      box(mat.lamp, x, 8.1, z, 4.5, 0.08, 0.62);
    }
  }

  // Warehouse shelving: independent rows with wide cross-aisles between them.
  function shelf(x, z, variant) {
    const width = 2.8, depth = 14, height = 5.3;
    solid(x, z, width, depth, height);
    for (const dx of [-1.25, 1.25]) {
      for (const dz of [-6.8, 0, 6.8]) {
        box(mat.orange, x + dx, 2.65, z + dz, 0.22, 5.3, 0.22);
      }
      for (const y of [0.35, 2.05, 3.8, 5.15]) {
        box(mat.orange, x + dx, y, z, 0.16, 0.18, depth);
      }
    }
    for (const y of [0.42, 2.12, 3.87]) {
      box(mat.steel, x, y, z, 2.6, 0.12, 13.7);
      for (let i = 0; i < 5; i++) {
        if ((i + Math.round(y) + variant) % 4 === 0) continue;
        const dz = -5.3 + i * 2.6;
        const tall = ((i + variant) % 2) ? 1.1 : 1.35;
        box((i + variant) % 3 === 0 ? mat.blue : mat.crate, x, y + 0.06 + tall / 2, z + dz, 2.05, tall, 2.05);
        box(mat.dark, x + 1.03, y + 0.18 + tall / 2, z + dz, 0.025, 0.05, 1.95);
      }
    }
    for (const dz of [-6.65, 6.65]) {
      box(mat.yellow, x, 0.18, z + dz, 2.7, 0.16, 0.22);
    }
  }
  for (const x of [-30, -13, 5, 22, 37]) {
    for (const z of [-25, 0, 25]) shelf(x, z, Math.abs(x + z));
  }

  // Solid freestanding objects between the rows, never closing the aisles.
  function crateStack(x, z, w, d, height) {
    solid(x, z, w, d, height);
    box(mat.crate, x, height / 2, z, w, height, d);
    for (const dx of [-w * 0.36, w * 0.36]) box(mat.dark, x + dx, height / 2, z - d / 2 - 0.01, 0.1, height * 0.92, 0.04);
    box(mat.dark, x, height * 0.75, z - d / 2 - 0.02, w * 0.9, 0.1, 0.04);
    box(mat.yellow, x, height + 0.02, z, w * 0.8, 0.04, 0.1);
  }
  crateStack(-22, -39, 3.2, 3, 2.4);
  crateStack(12, -38, 3.5, 3, 2.8);
  crateStack(-21, 12, 3.1, 3.2, 2.2);
  crateStack(13, 14, 3, 3, 2.5);
  crateStack(30, 40, 3, 3, 2);

  function machine(x, z, w, d) {
    solid(x, z, w, d, 3.4);
    box(mat.dark, x, 0.25, z, w, 0.5, d);
    box(mat.blue, x, 1.55, z, w - 0.3, 2.6, d - 0.3);
    box(mat.steel, x, 2.95, z, w, 0.25, d);
    box(mat.dark, x, 1.75, z - d / 2 - 0.02, w * 0.7, 1.25, 0.08);
    for (let i = -2; i <= 2; i++) box(mat.steel, x + i * w * 0.1, 1.75, z - d / 2 - 0.08, 0.06, 0.95, 0.04);
    box(mat.amber, x + w * 0.28, 2.65, z - d / 2 - 0.07, 0.25, 0.18, 0.07);
    box(mat.steel, x - w * 0.25, 3.2, z, 0.65, 0.45, 0.65);
  }
  machine(-42, -8, 4, 5);
  machine(-4, -39, 4, 4);
  machine(31, 11, 4, 4);
  machine(-21, 39, 4, 4);

  // Low raised decks are decorative, not invisible collision barriers.
  for (const [x, z] of [[-42, 42], [42, -42], [-3, 12]]) {
    box(mat.steel, x, 0.04, z, 5, 0.08, 5);
    box(mat.dark, x, 0.09, z, 4.65, 0.04, 4.65);
    for (let i = -2; i <= 2; i++) box(mat.yellow, x + i * 0.85, 0.12, z - 2.1, 0.4, 0.025, 0.12);
  }

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  for (const [material, entries] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, material, entries.length);
    for (let i = 0; i < entries.length; i++) {
      const [x, y, z, w, h, d] = entries[i];
      matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }

  // The returned collectible mesh is the entire removable object, including its halo.
  const coreGeometry = new THREE.OctahedronGeometry(0.65, 0);
  const haloGeometry = new THREE.TorusGeometry(1.05, 0.055, 6, 24);
  const baseGeometry = new THREE.CylinderGeometry(0.75, 0.9, 0.18, 12);
  const coreMaterial = new THREE.MeshStandardMaterial({ color: 0xffe39a, emissive: 0xffa52f, emissiveIntensity: 2, metalness: 0.25, roughness: 0.3 });
  const haloMaterial = new THREE.MeshBasicMaterial({ color: 0xffd164 });
  const animatedItems = [];
  for (const [x, z, label] of [[-38, -31, 'Núcleo térmico'], [-3, 12, 'Núcleo de energía'], [35, -13, 'Núcleo de control']]) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const base = new THREE.Mesh(baseGeometry, mat.dark);
    base.position.y = 0.16;
    group.add(base);
    const floating = new THREE.Group();
    floating.position.y = 1.65;
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    const halo = new THREE.Mesh(haloGeometry, haloMaterial);
    halo.rotation.x = Math.PI / 2;
    floating.add(core, halo);
    group.add(floating);
    scene.add(group);
    collectibles.push({ mesh: group, collected: false, label });
    animatedItems.push(floating);
  }

  // The exit has no collider: the caller can test distance to its position.
  const exitPosition = new THREE.Vector3(42, 0, -42);
  const exitMesh = new THREE.Group();
  exitMesh.position.copy(exitPosition);
  function exitPart(material, x, y, z, w, h, d) {
    const part = new THREE.Mesh(unitBox, material);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    exitMesh.add(part);
  }
  exitPart(mat.dark, 0, 2.5, -2.1, 5.8, 5, 0.45);
  exitPart(mat.steel, -2.55, 2.55, -1.75, 0.4, 5.1, 0.6);
  exitPart(mat.steel, 2.55, 2.55, -1.75, 0.4, 5.1, 0.6);
  exitPart(mat.steel, 0, 5, -1.75, 5.5, 0.4, 0.6);
  exitPart(mat.green, -2.2, 2.4, -1.65, 0.12, 4.2, 0.12);
  exitPart(mat.green, 2.2, 2.4, -1.65, 0.12, 4.2, 0.12);
  exitPart(mat.green, 0, 4.5, -1.65, 4.5, 0.15, 0.12);
  exitPart(mat.green, 0, 5.55, -1.8, 2.6, 0.45, 0.3);
  scene.add(exitMesh);
  const exit = { mesh: exitMesh, position: exitPosition };

  function update(dt, time) {
    const t = Number.isFinite(time) ? time : 0;
    for (let i = 0; i < animatedItems.length; i++) {
      if (collectibles[i].collected) continue;
      animatedItems[i].position.y = 1.65 + Math.sin(t * 2 + i * 1.7) * 0.18;
      animatedItems[i].rotation.y += dt * 0.9;
    }
    mat.green.emissiveIntensity = 1.3 + Math.sin(t * 2) * 0.3;
  }

  return { colliders, collectibles, exit, update, spawn };
}
