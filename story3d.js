import * as THREE from 'three';

function createPhoneScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (p, t) => {
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, 256, 512);

    // Subtle status bar
    ctx.fillStyle = 'rgba(244,246,249,0.55)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('21:04', 18, 28);
    ctx.fillText('4G', 214, 28);

    const isAlert = p < 0.58;
    const pulse = 0.55 + 0.45 * Math.sin(t * 7.5);
    const accent = isAlert ? `rgba(235, 98, 86, ${pulse})` : `rgba(217, 197, 160, ${0.7 + pulse * 0.3})`;

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 96, 216, 250);

    // Center warning triangle / curiosity ring
    ctx.beginPath();
    if (isAlert) {
      ctx.moveTo(128, 138);
      ctx.lineTo(176, 224);
      ctx.lineTo(80, 224);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = 'bold 46px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', 128, 212);
    } else {
      ctx.arc(128, 182, 42 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f4f6f9';
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', 128, 196);
    }

    ctx.fillStyle = isAlert ? '#f5988f' : '#e6d3ad';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(isAlert ? 'VIRUS WARNING' : 'HOW IT WORKS?', 128, 272);

    ctx.fillStyle = 'rgba(244,246,249,0.68)';
    ctx.font = '13px monospace';
    ctx.fillText(isAlert ? 'INCOMING THREAT...' : 'CURIOSITY IGNITED', 128, 304);

    // Live signal waveform
    ctx.textAlign = 'left';
    ctx.strokeStyle = isAlert ? '#e86a5e' : '#c5d6e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 22; x < 234; x += 4) {
      const y = 415 + Math.sin(x * 0.08 + t * 6.5) * (isAlert ? 22 : 12) * Math.sin((x - 22) / 212 * Math.PI);
      if (x === 22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(197,214,230,0.45)';
    ctx.font = '12px monospace';
    ctx.fillText('GRADE 6 SD // ORIGIN', 52, 476);

    tex.needsUpdate = true;
  };

  draw(0, 0);
  return { texture: tex, update: draw };
}

function createTermuxScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const lines = [
    '$ termux-setup-storage',
    '$ pkg update && pkg install python git',
    'Reading package lists... Done',
    '$ git clone github.com/yt-source/demo',
    'Receiving objects: 100% (42/42), done.',
    '$ ls',
    'README.md  payload.py  utils.sh',
    '$ python3 payload.py --inspect',
    '> entering command line world...'
  ];

  const draw = (p, t) => {
    ctx.fillStyle = '#070b10';
    ctx.fillRect(0, 0, 512, 340);

    // Header bar
    ctx.fillStyle = '#141a24';
    ctx.fillRect(0, 0, 512, 36);
    ctx.fillStyle = '#d9c5a0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('TERMUX // ANDROID SHELL', 18, 23);
    ctx.fillStyle = '#8fa6c2';
    ctx.fillText('SESSION 01', 410, 23);

    ctx.strokeStyle = 'rgba(197,214,230,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 508, 336);

    const visibleChars = Math.floor(p * 300);
    let remaining = visibleChars;
    ctx.font = '15px monospace';

    for (let i = 0; i < lines.length; i++) {
      if (remaining <= 0) break;
      const full = lines[i];
      const shown = full.slice(0, remaining);
      remaining -= full.length + 1;
      const y = 72 + i * 28;
      ctx.fillStyle = full.startsWith('$') ? '#d9c5a0' : (full.startsWith('>') ? '#c5d6e6' : 'rgba(244,246,249,0.78)');
      ctx.fillText(shown, 20, y);

      if (remaining <= 0 && Math.floor(t * 3) % 2 === 0) {
        const w = ctx.measureText(shown).width;
        ctx.fillStyle = '#f4f6f9';
        ctx.fillRect(22 + w, y - 13, 9, 16);
      }
    }

    tex.needsUpdate = true;
  };

  draw(0, 0);
  return { texture: tex, update: draw };
}

function buildMiniSumobot() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.28, 1.15),
    new THREE.MeshPhysicalMaterial({ color: 0x242b38, metalness: 0.82, roughness: 0.28 })
  );
  body.position.y = 0.2;
  g.add(body);

  const plowShape = new THREE.Shape();
  plowShape.moveTo(0, 0);
  plowShape.lineTo(0.55, 0);
  plowShape.lineTo(0.55, 0.26);
  plowShape.closePath();
  const plowGeo = new THREE.ExtrudeGeometry(plowShape, { depth: 1.02, bevelEnabled: false });
  plowGeo.center();
  const plow = new THREE.Mesh(
    plowGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xd0dce8, metalness: 0.9, roughness: 0.22 })
  );
  plow.rotation.y = Math.PI / 2;
  plow.position.set(0, 0.14, -0.72);
  g.add(plow);

  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.05, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0 })
  );
  led.position.set(0, 0.36, -0.2);
  g.add(led);

  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0d1016, roughness: 0.8 });
  const wheels = [];
  [[-0.52, -0.32], [0.52, -0.32], [-0.52, 0.36], [0.52, 0.36]].forEach(([x, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.14, z);
    g.add(w);
    wheels.push(w);
  });

  return { group: g, wheels };
}

function buildMiniDrone() {
  const g = new THREE.Group();
  const armMat = new THREE.MeshPhysicalMaterial({ color: 0x262e3c, metalness: 0.85, roughness: 0.26 });
  const hubMat = new THREE.MeshPhysicalMaterial({ color: 0xdce4ef, metalness: 0.92, roughness: 0.2 });

  const hub = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.54), hubMat);
  g.add(hub);

  const armA = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.09), armMat);
  armA.rotation.y = Math.PI / 4;
  const armB = armA.clone();
  armB.rotation.y = -Math.PI / 4;
  g.add(armA, armB);

  const rotorMat = new THREE.MeshBasicMaterial({
    color: 0xc5d6e6,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide
  });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xd9c5a0 });
  const rotors = [];
  const d = 0.55;
  [[-d, -d], [d, -d], [-d, d], [d, d]].forEach(([x, z]) => {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), hubMat);
    motor.position.set(x, 0.07, z);
    g.add(motor);

    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(x, 0.14, z);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.015, 0.06), rotorMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 8, 24), rotorMat);
    ring.rotation.x = Math.PI / 2;
    bladeGroup.add(blade, ring);
    g.add(bladeGroup);
    rotors.push(bladeGroup);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), ledMat);
    led.position.set(x * 0.92, -0.05, z * 0.92);
    g.add(led);
  });

  return { group: g, rotors };
}

export function createStoryFilmSystem(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const actCenters = [
    new THREE.Vector3(0, 0, -24),     // Act 01: Grade 6 SD
    new THREE.Vector3(24, 2, -34),    // Act 02: Grade 7 SMP Termux
    new THREE.Vector3(32, -1, -12),   // Act 03: COVID Shell Bash
    new THREE.Vector3(18, 3, 14),     // Act 04: Sketchware -> AIDE
    new THREE.Vector3(-20, 2, 12),    // Act 05: Early SMA Linux
    new THREE.Vector3(0, 0, 0)        // Act 06: Dedication + Dx4 Core
  ];

  // Subtle helper ring under each diorama for spatial grounding
  const makeFloorRing = (r, color = 0xc5d6e6, op = 0.22) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.02, 8, 72),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op })
    );
    m.rotation.x = Math.PI / 2;
    return m;
  };

  // ================= ACT 01: SMARTPHONE + VIRUS-TO-CURIOSITY SWARM =================
  const act1 = new THREE.Group();
  act1.position.copy(actCenters[0]);
  const phoneTex = createPhoneScreenTexture();
  const phone = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 3.45, 0.16),
    new THREE.MeshPhysicalMaterial({ color: 0x1a202c, metalness: 0.9, roughness: 0.22, clearcoat: 0.85 })
  );
  phone.add(phoneBody);
  const phoneBezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.015, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, transparent: true, opacity: 0.3 })
  );
  phoneBezel.rotation.x = Math.PI / 2;
  phoneBezel.position.y = -2.1;
  act1.add(phoneBezel);

  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 3.16),
    new THREE.MeshBasicMaterial({ map: phoneTex.texture })
  );
  phoneScreen.position.z = 0.088;
  phone.add(phoneScreen);
  const phoneBackGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 2.8),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, transparent: true, opacity: 0.08, side: THREE.DoubleSide })
  );
  phoneBackGlow.position.z = -0.14;
  phone.add(phoneBackGlow);
  act1.add(phone);

  const virusParticles = [];
  const vpGeo = new THREE.OctahedronGeometry(0.14, 0);
  for (let i = 0; i < 28; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe86a5e,
      emissive: 0x6a1d17,
      emissiveIntensity: 0.7,
      metalness: 0.65,
      roughness: 0.25
    });
    const m = new THREE.Mesh(vpGeo, mat);
    act1.add(m);
    virusParticles.push({
      mesh: m,
      mat,
      angle: (i / 28) * Math.PI * 2,
      layer: (i % 4) - 1.5,
      speed: 0.8 + (i % 5) * 0.22,
      radiusBase: 1.5 + (i % 3) * 0.45
    });
  }
  root.add(act1);

  // ================= ACT 02: TERMUX WINDOW + STREAMING PACKETS =================
  const act2 = new THREE.Group();
  act2.position.copy(actCenters[1]);
  const termuxTex = createTermuxScreenTexture();
  const termScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 3.18),
    new THREE.MeshBasicMaterial({ map: termuxTex.texture, side: THREE.DoubleSide })
  );
  const termFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.05, 3.42, 0.12),
    new THREE.MeshPhysicalMaterial({ color: 0x202736, metalness: 0.88, roughness: 0.26 })
  );
  termFrame.position.z = -0.07;
  act2.add(termFrame, termScreen);

  const ytBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshPhysicalMaterial({ color: 0xd9c5a0, metalness: 0.8, roughness: 0.2, emissive: 0x4b3b1e, emissiveIntensity: 0.8 })
  );
  ytBeacon.position.set(-4.8, 1.9, 2.2);
  act2.add(ytBeacon);

  const beaconHalo = makeFloorRing(1.1, 0xd9c5a0, 0.55);
  beaconHalo.position.copy(ytBeacon.position);
  act2.add(beaconHalo);

  // 48 instanced code packets streaming from beacon -> Termux window
  const packetCount = 48;
  const packetsMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xd8e5f5 }),
    packetCount
  );
  const packetSeeds = Array.from({ length: packetCount }, (_, i) => ({
    offset: i / packetCount,
    spreadY: (Math.random() - 0.5) * 0.9,
    spreadZ: (Math.random() - 0.5) * 0.9,
    scale: 0.55 + Math.random() * 0.9
  }));
  act2.add(packetsMesh);
  root.add(act2);

  // ================= ACT 03: COVID LOCKDOWN CUBE + DISASSEMBLING BASH CORE =================
  const act3 = new THREE.Group();
  act3.position.copy(actCenters[2]);
  const cageMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 5.2, 5.2),
    new THREE.MeshBasicMaterial({ color: 0x9cb4cf, wireframe: true, transparent: true, opacity: 0.24 })
  );
  act3.add(cageMesh);

  const coreSlices = [];
  for (let i = 0; i < 6; i++) {
    const slice = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.2, 1.75),
      new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? 0xdce4ee : 0x2a3342,
        metalness: 0.88,
        roughness: 0.22,
        emissive: i % 2 === 0 ? 0x1a2636 : 0x000000,
        emissiveIntensity: 0.4
      })
    );
    act3.add(slice);
    coreSlices.push({ mesh: slice, idx: i - 2.5 });
  }

  const bashRings = [1.85, 2.35, 2.9].map((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.032, 10, 72),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xd9c5a0 : 0xc5d6e6, transparent: true, opacity: 0.62 })
    );
    act3.add(ring);
    return ring;
  });
  root.add(act3);

  // ================= ACT 04: SKETCHWARE BLOCKS -> AIDE CODE PRISM =================
  const act4 = new THREE.Group();
  act4.position.copy(actCenters[3]);
  const blockCage = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.4, 3.4),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, wireframe: true, transparent: true, opacity: 0.45 })
  );
  act4.add(blockCage);

  const aidePrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xdce4ee,
      metalness: 0.9,
      roughness: 0.14,
      emissive: 0x3b4d66,
      emissiveIntensity: 0.55,
      wireframe: false
    })
  );
  const aideWire = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.85, 0),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, wireframe: true, transparent: true, opacity: 0.6 })
  );
  act4.add(aidePrism, aideWire);

  const blocks = [];
  const blockGeo = new THREE.BoxGeometry(0.68, 0.42, 0.68);
  const blockColors = [0xc5d6e6, 0x7b98ba, 0xd9c5a0, 0x5c6d82];
  for (let i = 0; i < 18; i++) {
    const col = i % 3 - 1;
    const row = Math.floor(i / 3) % 3 - 1;
    const dep = Math.floor(i / 9) - 0.5;
    const mesh = new THREE.Mesh(
      blockGeo,
      new THREE.MeshPhysicalMaterial({
        color: blockColors[i % blockColors.length],
        metalness: 0.72,
        roughness: 0.28
      })
    );
    const startPos = new THREE.Vector3(col * 0.85, row * 0.7, dep * 1.1);
    const ang = (i / 18) * Math.PI * 2;
    const endPos = new THREE.Vector3(Math.cos(ang) * 3.1, Math.sin(ang * 2) * 1.5, Math.sin(ang) * 3.1);
    act4.add(mesh);
    blocks.push({ mesh, startPos, endPos, ang });
  }
  root.add(act4);

  // ================= ACT 05: LINUX AWAKENING KERNEL RINGS (CLIMAX) =================
  const act5 = new THREE.Group();
  act5.position.copy(actCenters[4]);
  const linuxCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f6f9,
      metalness: 0.94,
      roughness: 0.12,
      emissive: 0xd9c5a0,
      emissiveIntensity: 0.45
    })
  );
  act5.add(linuxCore);

  const kernelRings = [1.85, 2.55, 3.25, 4.0].map((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.055 - i * 0.008, 14, 96),
      new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? 0xd9c5a0 : 0xd0dce8,
        metalness: 0.92,
        roughness: 0.2,
        emissive: i % 2 === 0 ? 0x5c4720 : 0x1e2c3e,
        emissiveIntensity: 0.65
      })
    );
    act5.add(ring);
    return ring;
  });

  const monoliths = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 1.35, 0.38),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 })
    );
    act5.add(m);
    monoliths.push({ mesh: m, angle: (i / 6) * Math.PI * 2 });
  }
  root.add(act5);

  // ================= ACT 06: HARDWARE MODELS ORBITING DX4 CORE =================
  const act6 = new THREE.Group();
  act6.position.copy(actCenters[5]);
  const miniSumobot = buildMiniSumobot();
  const miniDrone = buildMiniDrone();
  act6.add(miniSumobot.group, miniDrone.group);
  root.add(act6);

  const acts = [act1, act2, act3, act4, act5, act6];
  acts.forEach((a) => { a.visible = false; });

  const dummy = new THREE.Object3D();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  const update = (dt, actIndex, actProgress, elapsed, filmBlend) => {
    const active = filmBlend > 0.01;
    root.visible = active;
    if (!active) return;

    const p = Math.max(0, Math.min(1, actProgress));

    acts.forEach((grp, idx) => {
      grp.visible = idx === actIndex;
    });

    if (actIndex === 0) {
      phone.rotation.y = Math.sin(elapsed * 0.7) * 0.32 + p * 0.45;
      phone.rotation.x = Math.cos(elapsed * 0.5) * 0.08;
      phoneTex.update(p, elapsed);

      const expand = Math.pow(Math.max(0, (p - 0.15) / 0.85), 1.3);
      const colAlert = new THREE.Color(0xe86a5e);
      const colCurious = new THREE.Color(0xdce6f2);
      const colMix = new THREE.Color().lerpColors(colAlert, colCurious, Math.min(1, p * 1.2));

      virusParticles.forEach((vp) => {
        const a = vp.angle + elapsed * vp.speed + expand * 2.4;
        const r = vp.radiusBase + expand * 2.8;
        vp.mesh.position.set(Math.cos(a) * r, vp.layer * (0.65 + expand * 1.1) + Math.sin(a * 2) * 0.3, Math.sin(a) * r);
        vp.mesh.rotation.set(elapsed * 1.4, elapsed * 1.8, 0);
        vp.mat.color.copy(colMix);
        vp.mat.emissive.copy(colMix).multiplyScalar(0.42);
      });
    } else if (actIndex === 1) {
      termuxTex.update(p, elapsed);
      termScreen.parent.rotation.y = 0;
      ytBeacon.rotation.y = elapsed * 1.2;
      ytBeacon.rotation.x = elapsed * 0.7;
      beaconHalo.rotation.z = elapsed * 0.9;

      const start = ytBeacon.position;
      for (let i = 0; i < packetCount; i++) {
        const s = packetSeeds[i];
        const t = (s.offset + elapsed * 0.42) % 1;
        const arcY = Math.sin(t * Math.PI) * 1.8;
        dummy.position.set(
          THREE.MathUtils.lerp(start.x, 0, t),
          THREE.MathUtils.lerp(start.y, 0, t) + arcY + s.spreadY * (1 - t),
          THREE.MathUtils.lerp(start.z, 0.2, t) + s.spreadZ * (1 - t)
        );
        dummy.rotation.set(elapsed * 2, elapsed * 1.5 + i, 0);
        dummy.scale.setScalar(s.scale * (0.4 + Math.sin(t * Math.PI) * 0.8));
        dummy.updateMatrix();
        packetsMesh.setMatrixAt(i, dummy.matrix);
      }
      packetsMesh.instanceMatrix.needsUpdate = true;
    } else if (actIndex === 2) {
      cageMesh.rotation.y = elapsed * 0.16;
      const spread = 0.25 + p * 1.15;
      coreSlices.forEach((s) => {
        s.mesh.position.y = s.idx * spread;
        s.mesh.rotation.y = elapsed * (0.4 + s.idx * 0.15) + p * 1.6;
        s.mesh.position.x = Math.sin(p * Math.PI + s.idx) * 0.45 * p;
      });
      bashRings[0].rotation.set(elapsed * 0.65, elapsed * 0.35, 0);
      bashRings[1].rotation.set(-elapsed * 0.45, Math.PI / 3 + elapsed * 0.55, 0);
      bashRings[2].rotation.set(Math.PI / 2.2, -elapsed * 0.38, elapsed * 0.25);
    } else if (actIndex === 3) {
      const morph = THREE.MathUtils.smoothstep(p, 0.22, 0.88);
      blockCage.scale.setScalar(1 + morph * 1.8);
      blockCage.material.opacity = (1 - morph) * 0.48;
      blockCage.visible = morph < 0.98;

      aidePrism.scale.setScalar(0.15 + morph * 1.05);
      aidePrism.rotation.y = elapsed * 0.9;
      aidePrism.rotation.x = elapsed * 0.45;
      aideWire.scale.setScalar(0.2 + morph * 1.1);
      aideWire.rotation.y = -elapsed * 0.6;

      blocks.forEach((b) => {
        b.mesh.position.lerpVectors(b.startPos, b.endPos, morph);
        b.mesh.rotation.set(morph * b.ang + elapsed * 0.5, elapsed * 0.7, 0);
        b.mesh.scale.setScalar(1 - morph * 0.38);
      });
    } else if (actIndex === 4) {
      linuxCore.rotation.y = elapsed * 1.25;
      linuxCore.rotation.x = elapsed * 0.7;
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08 + p * 0.25;
      linuxCore.scale.setScalar(pulse);

      kernelRings.forEach((ring, i) => {
        const spd = 0.55 + i * 0.28 + p * 0.9;
        ring.rotation.x = elapsed * spd * (i % 2 === 0 ? 1 : -1) + i * 0.6;
        ring.rotation.y = elapsed * (spd * 0.65) + i * 0.9;
      });

      const orbR = 2.6 + p * 2.1;
      monoliths.forEach((m, i) => {
        const a = m.angle + elapsed * (0.75 + p * 0.75);
        m.mesh.position.set(Math.cos(a) * orbR, Math.sin(a * 2 + i) * 1.1, Math.sin(a) * orbR);
        m.mesh.lookAt(actCenters[4]);
      });
    } else if (actIndex === 5) {
      const a1 = elapsed * 0.52;
      miniSumobot.group.position.set(Math.cos(a1) * 3.85, -1.35 + Math.sin(elapsed * 1.1) * 0.12, Math.sin(a1) * 2.8);
      miniSumobot.group.rotation.y = -a1 + Math.PI * 0.5;
      miniSumobot.wheels.forEach((w) => { w.rotation.x -= dt * 7; });

      const a2 = elapsed * 0.64 + Math.PI * 0.85;
      miniDrone.group.position.set(Math.cos(a2) * 3.7, 1.45 + Math.sin(elapsed * 2.1) * 0.22, Math.sin(a2) * 2.75);
      miniDrone.group.rotation.y = -a2;
      miniDrone.group.rotation.z = Math.sin(elapsed * 1.3) * 0.12;
      miniDrone.rotors.forEach((r) => { r.rotation.y += dt * 32; });
    }
  };

  const getCameraPose = (actIndex, actProgress, aspect, elapsed) => {
    const p = Math.max(0, Math.min(1, actProgress));
    const aspectPad = aspect < 1
      ? Math.min(1.26, 1.0 + (1 - aspect) * 0.42)
      : (aspect > 2.0 ? 0.94 : 1.0);
    const center = actCenters[actIndex] || actCenters[0];
    camLook.copy(center);

    if (actIndex === 0) {
      const ang = -0.35 + p * 0.9;
      const dist = (7.2 - p * 1.4) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.5 - p * 0.3, center.z + Math.cos(ang) * dist);
    } else if (actIndex === 1) {
      const ang = -0.75 + p * 1.2;
      const dist = 8.4 * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.8 + Math.sin(p * Math.PI) * 1.2, center.z + Math.cos(ang) * dist);
      camLook.set(center.x - 0.8, center.y + 0.2, center.z);
    } else if (actIndex === 2) {
      const ang = -0.4 + p * 2.1;
      const dist = (9.4 - p * 1.2) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 1.8 - p * 1.0, center.z + Math.cos(ang) * dist);
    } else if (actIndex === 3) {
      const ang = 0.65 - p * 1.3;
      const dist = (8.8 - p * 1.5) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 1.2 + Math.cos(p * Math.PI) * 0.6, center.z + Math.cos(ang) * dist);
    } else if (actIndex === 4) {
      const ang = p * 2.8;
      const dist = (10.8 - p * 1.6) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.4 + p * 3.1, center.z + Math.cos(ang) * dist);
    } else {
      const ang = elapsed * 0.22 - 0.4;
      const dist = (7.4 + p * 2.6) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.6 + p * 0.9, center.z + Math.cos(ang) * dist);
    }

    return { pos: camPos, lookAt: camLook };
  };

  const dispose = () => {
    phoneTex.texture.dispose();
    termuxTex.texture.dispose();
    scene.remove(root);
  };

  return {
    group: root,
    update,
    getCameraPose,
    getActCenter: (i) => actCenters[i] || actCenters[0],
    dispose
  };
}
