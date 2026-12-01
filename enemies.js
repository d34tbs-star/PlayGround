/**
 * Three unsettling, ground-based hunters. Coordinates and collider tests are in
 * the XZ plane. Colliders may be circles ({x, z, radius} or {position, radius})
 * or axis-aligned boxes ({minX, maxX, minZ, maxZ} or THREE.Box3).
 */
export function createEnemies(THREE, scene, colliders = []) {
  const shared = {
    sphere: new THREE.SphereGeometry(1, 10, 8),
    tuft: new THREE.ConeGeometry(1, 1, 5),
    tooth: new THREE.ConeGeometry(1, 1, 5),
  };
  const material = (color, extra = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 0.94, ...extra,
  });
  const palettes = [
    { fur: 0x403331, mane: 0x211c1c, face: 0x795b54, muzzle: 0x482f32, eye: 0xff532e, scar: 0x931f25 },
    { fur: 0x57534c, mane: 0x343032, face: 0x9b8279, muzzle: 0x644849, eye: 0xffbb60, scar: 0x85252e },
    { fur: 0x292c2c, mane: 0x171b1b, face: 0x705459, muzzle: 0x382a2e, eye: 0xe72720, scar: 0xc34643 },
  ];

  function buildBaboon(palette, variant) {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const mats = {
      fur: material(palette.fur), mane: material(palette.mane),
      face: material(palette.face), muzzle: material(palette.muzzle),
      dark: material(0x171317), tooth: material(0xbdb7a5),
      scar: material(palette.scar),
      eye: material(palette.eye, { emissive: palette.eye, emissiveIntensity: 1.8, roughness: 0.35 }),
    };
    function blob(parent, mat, x, y, z, sx, sy, sz) {
      const mesh = new THREE.Mesh(shared.sphere, mat);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function spike(parent, mat, x, y, z, sx, sy, sz, angle = 0) {
      const mesh = new THREE.Mesh(shared.tuft, mat);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.z = angle;
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    }
    // Long torso, high shoulders, and low hips give the silhouette a hunched gait.
    blob(body, mats.fur, 0, 1.22, -0.08, 0.65, 0.58, 1.05);
    blob(body, mats.mane, 0, 1.48, 0.53, 0.79, 0.71, 0.68);
    blob(body, mats.fur, 0, 1.10, -0.82, 0.53, 0.48, 0.46);
    for (let i = 0; i < 13; i++) {
      const z = -0.32 + (i % 5) * 0.25;
      const x = ((i * 7) % 5 - 2) * 0.24;
      spike(body, i % 3 === 0 ? mats.fur : mats.mane, x, 1.98 - Math.abs(x) * 0.28, z,
        0.11, 0.28 + (i % 3) * 0.07, 0.10, (i % 2 ? 1 : -1) * 0.25);
    }
    // Head is independently animated. The long snout projects forward (+Z).
    const head = new THREE.Group();
    head.position.set(0, 1.60, 0.85);
    body.add(head);
    blob(head, mats.mane, 0, 0.10, 0.15, 0.58, 0.57, 0.53);
    blob(head, mats.face, 0, -0.02, 0.48, 0.40, 0.39, 0.23);
    blob(head, mats.muzzle, 0, -0.20, 0.78, 0.31, 0.23, 0.53);
    blob(head, mats.dark, 0, -0.08, 1.17, 0.24, 0.13, 0.16);
    blob(head, mats.dark, 0, -0.33, 0.89, 0.28, 0.075, 0.40);
    for (const side of [-1, 1]) {
      blob(head, mats.mane, side * 0.47, 0.24, 0.14, 0.19, 0.24, 0.14);
      blob(head, mats.face, side * 0.48, 0.24, 0.21, 0.105, 0.14, 0.06);
      blob(head, mats.dark, side * 0.20, 0.13, 0.66, 0.16, 0.12, 0.10);
      blob(head, mats.eye, side * 0.20, 0.14, 0.74, 0.065, 0.055, 0.045);
      blob(head, mats.mane, side * 0.21, 0.25, 0.65, 0.20, 0.075, 0.11).rotation.z = -side * 0.24;
      blob(head, mats.scar, side * 0.25, -0.11, 0.79, 0.055, 0.075, 0.28);
      const fang = new THREE.Mesh(shared.tooth, mats.tooth);
      fang.position.set(side * 0.18, -0.39, 1.03);
      fang.scale.set(0.055, 0.21, 0.055);
      fang.rotation.z = Math.PI;
      head.add(fang);
      for (let i = 0; i < 3; i++) {
        spike(head, mats.mane, side * (0.44 + i * 0.035), 0.05 - i * 0.18, 0.15,
          0.11, 0.35, 0.10, side * 0.9);
      }
    }
    if (variant === 1) {
      // A broken stripe across the pale animal's face.
      blob(head, mats.scar, 0.12, 0.32, 0.60, 0.035, 0.24, 0.025).rotation.z = -0.65;
    } else if (variant === 2) {
      spike(head, mats.mane, 0, 0.69, 0.06, 0.17, 0.46, 0.14, 0.22);
    }
    const limbs = [];
    for (const front of [true, false]) {
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(side * (front ? 0.56 : 0.44), front ? 1.38 : 1.05, front ? 0.55 : -0.70);
        body.add(pivot);
        const length = front ? 1.28 : 0.95;
        blob(pivot, front ? mats.mane : mats.fur, 0, -length * 0.34, 0, front ? 0.24 : 0.22, length * 0.48, 0.24);
        blob(pivot, mats.fur, 0, -length * 0.73, 0.08, 0.15, length * 0.38, 0.16);
        blob(pivot, mats.dark, 0, -length, 0.19, 0.21, 0.10, 0.28);
        for (let toe = -1; toe <= 1; toe++) {
          blob(pivot, mats.dark, toe * 0.11, -length - 0.02, 0.36, 0.045, 0.045, 0.10);
        }
        limbs.push({ pivot, phase: (side === -1 ? 0 : Math.PI) + (front ? 0 : Math.PI) });
      }
    }
    // Short, crooked tail; the end is visible above the rear of the body.
    const tail = new THREE.Group();
    tail.position.set(0, 1.35, -1.02);
    body.add(tail);
    const tailBase = blob(tail, mats.fur, 0, 0.14, -0.28, 0.105, 0.12, 0.38);
    tailBase.rotation.x = -0.38;
    const tailEnd = blob(tail, mats.mane, 0, 0.27, -0.62, 0.12, 0.12, 0.28);
    tailEnd.rotation.x = 0.35;
    return { root, body, head, limbs, tail };
  }

  const starts = [
    { x: 23, z: -26, route: [[23, -26], [5, -34], [4, -12], [30, -10]] },
    { x: -18, z: -29, route: [[-18, -29], [-34, -22], [-25, -5], [-8, -11]] },
    { x: 27, z: 22, route: [[27, 22], [8, 26], [5, 6], [33, 5]] },
  ];
  const enemies = starts.map((start, index) => {
    const model = buildBaboon(palettes[index], index);
    model.root.position.set(start.x, 0, start.z);
    model.root.rotation.y = index * 1.8;
    const scale = [1.05, 0.95, 1.13][index];
    model.root.scale.setScalar(scale);
    scene.add(model.root);
    return {
      ...model, route: start.route, waypoint: 1, state: 'patrol',
      lastKnown: new THREE.Vector3(start.x, 0, start.z), searchTime: 0,
      phase: index * 2.1, speed: [3.6, 3.9, 3.45][index],
    };
  });

  // Returns clearance from an expanded obstacle; negative means overlap.
  function clearance(x, z, collider) {
    if (!collider) return Infinity;
    const b = collider.box || collider.bounds || collider;
    const minX = b.minX ?? b.min?.x;
    const maxX = b.maxX ?? b.max?.x;
    const minZ = b.minZ ?? b.min?.z;
    const maxZ = b.maxZ ?? b.max?.z;
    if ([minX, maxX, minZ, maxZ].every(Number.isFinite)) {
      const dx = Math.max(minX - x, 0, x - maxX);
      const dz = Math.max(minZ - z, 0, z - maxZ);
      if (dx === 0 && dz === 0) return -Math.min(x - minX, maxX - x, z - minZ, maxZ - z);
      return Math.hypot(dx, dz);
    }
    const p = collider.position || collider;
    const cx = p.x, cz = p.z;
    const radius = collider.radius ?? collider.r;
    if (Number.isFinite(cx) && Number.isFinite(cz) && Number.isFinite(radius)) {
      return Math.hypot(x - cx, z - cz) - radius;
    }
    return Infinity;
  }
  function freeDistance(x, z) {
    let distance = Math.min(47 - Math.abs(x), 47 - Math.abs(z));
    for (const collider of colliders) distance = Math.min(distance, clearance(x, z, collider));
    return distance;
  }
  function steer(enemy, targetX, targetZ, step) {
    const p = enemy.root.position;
    const dx = targetX - p.x, dz = targetZ - p.z;
    if (Math.hypot(dx, dz) < 0.05) return;
    const desired = Math.atan2(dx, dz);
    const angles = [0, 0.38, -0.38, 0.8, -0.8, 1.25, -1.25, 1.75, -1.75, 2.4, -2.4, Math.PI];
    const currentClearance = freeDistance(p.x, p.z);
    let best = null, bestScore = -Infinity;
    for (const offset of angles) {
      const angle = desired + offset;
      const sx = Math.sin(angle), sz = Math.cos(angle);
      const nextClearance = freeDistance(p.x + sx * step, p.z + sz * step);
      // Allow escape if spawned inside an obstacle, but never move deeper into it.
      if (nextClearance < 0.65 && nextClearance <= currentClearance + 0.001) continue;
      const probe = freeDistance(p.x + sx * 1.8, p.z + sz * 1.8);
      const score = Math.cos(offset) * 2 + Math.min(probe, 2.5) * 0.55
        + Math.cos(angle - enemy.root.rotation.y) * 0.12;
      if (score > bestScore) { bestScore = score; best = { angle, sx, sz }; }
    }
    if (!best) return;
    p.x += best.sx * step;
    p.z += best.sz * step;
    const turn = Math.atan2(Math.sin(best.angle - enemy.root.rotation.y), Math.cos(best.angle - enemy.root.rotation.y));
    enemy.root.rotation.y += turn * Math.min(1, step * 2.6);
  }

  function canSee(from, target) {
    const dx = target.x - from.x, dz = target.z - from.z;
    const steps = Math.ceil(Math.hypot(dx, dz) / 1.1);
    for (let i = 1; i < steps; i++) {
      const x = from.x + dx * i / steps, z = from.z + dz * i / steps;
      for (const c of colliders) {
        if (c.height > 1 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return false;
      }
    }
    return true;
  }
  function update(dt, time, playerPosition) {
    dt = Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0, 0.1));
    time = Number.isFinite(time) ? time : 0;
    let caught = false, threat = 0, chasing = false;
    if (!playerPosition || !Number.isFinite(playerPosition.x) || !Number.isFinite(playerPosition.z)) {
      return { caught, threat, chasing };
    }
    for (const enemy of enemies) {
      const p = enemy.root.position;
      let distance = Math.hypot(playerPosition.x - p.x, playerPosition.z - p.z);
      if ((distance < 15 || (enemy.state === 'chase' && distance < 22)) && canSee(p, playerPosition)) {
        enemy.state = 'chase';
        enemy.lastKnown.set(playerPosition.x, 0, playerPosition.z);
        enemy.searchTime = 6;
      } else if (enemy.state === 'chase') {
        enemy.state = 'search';
      }
      let tx, tz, speed;
      if (enemy.state === 'chase') {
        chasing = true;
        tx = enemy.lastKnown.x; tz = enemy.lastKnown.z; speed = enemy.speed;
      } else if (enemy.state === 'search') {
        enemy.searchTime -= dt;
        tx = enemy.lastKnown.x; tz = enemy.lastKnown.z; speed = enemy.speed * 0.68;
        if (enemy.searchTime <= 0 || Math.hypot(tx - p.x, tz - p.z) < 1.3) enemy.state = 'patrol';
      } else {
        const waypoint = enemy.route[enemy.waypoint];
        tx = waypoint[0]; tz = waypoint[1]; speed = enemy.speed * 0.45;
        if (Math.hypot(tx - p.x, tz - p.z) < 2) enemy.waypoint = (enemy.waypoint + 1) % enemy.route.length;
      }
      steer(enemy, tx, tz, speed * dt);
      distance = Math.hypot(playerPosition.x - p.x, playerPosition.z - p.z);
      caught ||= distance < 1.45;
      threat = Math.max(threat, Math.max(0, 1 - distance / 24));
      const gait = time * (enemy.state === 'chase' ? 10 : 5) + enemy.phase;
      enemy.body.position.y = Math.abs(Math.sin(gait * 2)) * (enemy.state === 'chase' ? 0.075 : 0.035);
      enemy.body.rotation.z = Math.sin(gait) * 0.035;
      enemy.head.rotation.x = Math.sin(gait * 0.5) * 0.09 + (enemy.state === 'chase' ? -0.1 : 0.05);
      enemy.head.rotation.y = Math.sin(time * 1.2 + enemy.phase) * (enemy.state === 'search' ? 0.38 : 0.08);
      enemy.tail.rotation.y = Math.sin(gait * 0.5) * 0.25;
      for (const limb of enemy.limbs) limb.pivot.rotation.x = Math.sin(gait + limb.phase) * (enemy.state === 'chase' ? 0.60 : 0.35);
    }
    return { caught, threat, chasing };
  }

  return { enemies, update };
}
