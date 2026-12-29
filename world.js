import * as THREE from 'three';
import { createStoryFilmSystem } from './story3d.js';

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06080c);

  const makePanel = (w, h, color, pos, lookAt) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  makePanel(20, 4.5, 0xffffff, [0, 10, 0], [0, 0, 0]);
  makePanel(15, 11, 0x8fb2d8, [-12, 2.5, 4], [0, 0, 0]);
  makePanel(13, 9, 0xe8cfa0, [12, 1.5, -3], [0, 0, 0]);
  makePanel(16, 6, 0x526176, [0, -3, 12], [0, 1, 0]);
  makePanel(18, 12, 0xd8e5f5, [0, 4.5, -13], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function createNebulaTexture(innerHex, midHex) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 8, cx, cx, cx);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(1, 'rgba(6, 8, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExtrudedShapeMesh(shape, depth, bevelSize, material) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 24
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function buildStarfieldLayer(count, minR, maxR, size, opacity) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xf4f6f9),
    new THREE.Color(0xb8d4f0),
    new THREE.Color(0xe8d5b0),
    new THREE.Color(0x98a8bd)
  ];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = minR + Math.random() * (maxR - minR);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 6;

    const col = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true
  });
  return new THREE.Points(geo, mat);
}

function buildDx4Sculpture() {
  const root = new THREE.Group();

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce2ea,
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8d2df,
    metalness: 0.9,
    roughness: 0.25,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const discMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f131b,
    metalness: 0.4,
    roughness: 0.34,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16
  });

  const orbitalMat = new THREE.MeshBasicMaterial({
    color: 0xbac7d6,
    transparent: true,
    opacity: 0.36
  });

  const warmOrbitalMat = new THREE.MeshBasicMaterial({
    color: 0xd9c5a0,
    transparent: true,
    opacity: 0.34
  });

  // 1. Frosted obsidian backing disc
  const backingGroup = new THREE.Group();
  const backingDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.76, 1.76, 0.07, 64),
    discMat
  );
  backingDisc.rotation.x = Math.PI / 2;
  backingGroup.add(backingDisc);
  root.add(backingGroup);

  // 2. Outer Ring (layer: 'ring')
  const ringGroup = new THREE.Group();
  const outerRingMat = primaryMat.clone();
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.14, 28, 96), outerRingMat);
  ringGroup.add(outerRing);

  const innerTrimMat = accentMat.clone();
  const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.024, 16, 96), innerTrimMat);
  innerTrim.position.z = 0.085;
  ringGroup.add(innerTrim);
  const innerTrimBack = innerTrim.clone();
  innerTrimBack.position.z = -0.085;
  ringGroup.add(innerTrimBack);
  root.add(ringGroup);

  // 3. Central X beams (layer: 'x')
  const xGroup = new THREE.Group();
  const xMat = primaryMat.clone();
  const makeBar = (len, thick, depth) => {
    const s = new THREE.Shape();
    const hw = len / 2;
    const hh = thick / 2;
    const c = 0.025;
    s.moveTo(-hw + c, -hh);
    s.lineTo(hw - c, -hh);
    s.lineTo(hw, -hh + c);
    s.lineTo(hw, hh - c);
    s.lineTo(hw - c, hh);
    s.lineTo(-hw + c, hh);
    s.lineTo(-hw, hh - c);
    s.lineTo(-hw, -hh + c);
    s.closePath();
    return createExtrudedShapeMesh(s, depth, 0.022, xMat);
  };

  const beamA = makeBar(3.15, 0.3, 0.2);
  beamA.rotation.z = Math.PI / 4;
  const beamB = makeBar(3.15, 0.3, 0.2);
  beamB.rotation.z = -Math.PI / 4;
  xGroup.add(beamA, beamB);
  root.add(xGroup);

  // 4. Integrated D & 4 (layer: 'd4')
  const d4Group = new THREE.Group();
  const d4Mat = accentMat.clone();

  const makeSegment = (len, thick, depth) => {
    const s = new THREE.Shape();
    const hw = len / 2;
    const hh = thick / 2;
    s.moveTo(-hw, -hh);
    s.lineTo(hw, -hh);
    s.lineTo(hw, hh);
    s.lineTo(-hw, hh);
    s.closePath();
    return createExtrudedShapeMesh(s, depth, 0.018, d4Mat);
  };

  // Left geometric D
  const dVert = makeSegment(0.14, 0.92, 0.16);
  dVert.position.set(-1.32, 0, 0);
  const dTop = makeSegment(0.64, 0.135, 0.16);
  dTop.position.set(-1.07, 0.22, 0);
  dTop.rotation.z = -0.68;
  const dBot = makeSegment(0.64, 0.135, 0.16);
  dBot.position.set(-1.07, -0.22, 0);
  dBot.rotation.z = 0.68;
  d4Group.add(dVert, dTop, dBot);

  // Right geometric 4
  const fStem = makeSegment(0.14, 0.9, 0.16);
  fStem.position.set(1.3, 0, 0);
  const fCross = makeSegment(0.62, 0.135, 0.16);
  fCross.position.set(1.07, -0.02, 0);
  const fDiag = makeSegment(0.6, 0.135, 0.16);
  fDiag.position.set(1.06, 0.21, 0);
  fDiag.rotation.z = 0.72;
  d4Group.add(fStem, fCross, fDiag);
  root.add(d4Group);

  // 5. Top & Bottom Chevrons (layer: 'chevrons')
  const chevronsGroup = new THREE.Group();
  const chevMat = accentMat.clone();
  const makeChevron = (dir) => {
    const cg = new THREE.Group();
    const l = makeSegment(0.74, 0.135, 0.16);
    l.position.set(-0.24, 0, 0);
    l.rotation.z = dir * -Math.PI / 4;
    const r = makeSegment(0.74, 0.135, 0.16);
    r.position.set(0.24, 0, 0);
    r.rotation.z = dir * Math.PI / 4;
    cg.add(l, r);
    cg.position.set(0, dir * 1.18, 0);
    return cg;
  };
  const chevTop = makeChevron(1);
  const chevBot = makeChevron(-1);
  chevTop.traverse((o) => { if (o.isMesh) o.material = chevMat; });
  chevBot.traverse((o) => { if (o.isMesh) o.material = chevMat; });
  chevronsGroup.add(chevTop, chevBot);
  root.add(chevronsGroup);

  // 6. Orbital Rings + Delicate Celestial Meridian Cage
  const orbitalGroup = new THREE.Group();
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.014, 8, 128), orbitalMat);
  ringA.rotation.x = Math.PI * 0.38;
  ringA.rotation.y = Math.PI * 0.12;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.011, 8, 128), warmOrbitalMat);
  ringB.rotation.x = -Math.PI * 0.32;
  ringB.rotation.y = -Math.PI * 0.22;

  const meridianCage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.6, 2),
    new THREE.MeshBasicMaterial({
      color: 0x99b3d0,
      wireframe: true,
      transparent: true,
      opacity: 0.075
    })
  );

  orbitalGroup.add(ringA, ringB, meridianCage);
  root.add(orbitalGroup);

  // 7. Keplerian Titanium Ring Belt (InstancedMesh, 220 shards)
  const shardCount = 220;
  const shardGeo = new THREE.OctahedronGeometry(0.052, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xd0dce8,
    metalness: 0.88,
    roughness: 0.25,
    emissive: 0x1a2433,
    emissiveIntensity: 0.35
  });
  const ringBelt = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const shardData = [];
  for (let i = 0; i < shardCount; i++) {
    shardData.push({
      angle: Math.random() * Math.PI * 2,
      radius: 2.75 + Math.random() * 1.15,
      yOff: (Math.random() - 0.5) * 0.34,
      speed: 0.14 + Math.random() * 0.22,
      scale: 0.45 + Math.random() * 1.25,
      spin: Math.random() * Math.PI * 2
    });
  }
  const beltGroup = new THREE.Group();
  beltGroup.rotation.x = Math.PI * 0.42;
  beltGroup.rotation.z = -0.22;
  beltGroup.add(ringBelt);
  root.add(beltGroup);

  // 8. 3 Orbiting Geometric Satellites
  const satGroup = new THREE.Group();
  const sat1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.19, 0),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18, clearcoat: 0.8 })
  );
  const sat2 = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, wireframe: true, transparent: true, opacity: 0.88 })
  );
  const sat3 = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.13, 0.036, 48, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xaec4dc, metalness: 0.9, roughness: 0.22 })
  );
  satGroup.add(sat1, sat2, sat3);
  root.add(satGroup);

  // Layer registry for explode & per-part highlight
  const partMap = {
    ring: { group: ringGroup, mats: [outerRingMat, innerTrimMat], baseZ: 0, explodeZ: -1.2 },
    x: { group: xGroup, mats: [xMat], baseZ: 0, explodeZ: 0.45 },
    d4: { group: d4Group, mats: [d4Mat], baseZ: 0, explodeZ: 1.55 },
    chevrons: { group: chevronsGroup, mats: [chevMat], baseZ: 0, explodeZ: 2.38 },
    backing: { group: backingGroup, mats: [discMat], baseZ: -0.22, explodeZ: -2.1 },
    orbitals: { group: orbitalGroup, mats: [], baseZ: 0, explodeZ: 0 }
  };

  const metalMats = [outerRingMat, innerTrimMat, xMat, d4Mat, chevMat];

  const applyMaterialMode = (mode) => {
    metalMats.forEach((m) => {
      m.wireframe = false;
      if (mode === 'obsidian') {
        m.color.setHex(0x1f2530);
        m.metalness = 0.88;
        m.roughness = 0.14;
        m.clearcoat = 1.0;
        m.clearcoatRoughness = 0.08;
      } else if (mode === 'wireframe') {
        m.color.setHex(0xd4e0ee);
        m.metalness = 0.45;
        m.roughness = 0.35;
        m.wireframe = true;
      } else {
        m.color.setHex(m === outerRingMat || m === xMat ? 0xdce2ea : 0xc5d0de);
        m.metalness = 0.92;
        m.roughness = 0.2;
        m.clearcoat = 0.7;
        m.clearcoatRoughness = 0.18;
      }
      m.needsUpdate = true;
    });
    discMat.visible = mode !== 'wireframe';
    backingDisc.visible = mode !== 'wireframe';
    orbitalMat.opacity = mode === 'wireframe' ? 0.56 : 0.36;
    warmOrbitalMat.opacity = mode === 'wireframe' ? 0.52 : 0.32;
    meridianCage.material.opacity = mode === 'wireframe' ? 0.16 : 0.075;
    shardMat.wireframe = mode === 'wireframe';
  };

  applyMaterialMode('titanium');

  return {
    root,
    partMap,
    ringA,
    ringB,
    meridianCage,
    ringBelt,
    beltGroup,
    shardData,
    satellites: [sat1, sat2, sat3],
    applyMaterialMode
  };
}

function buildSignalWave() {
  const segX = 72;
  const segZ = 40;
  const width = 30;
  const depth = 16;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position;
  const baseCoords = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    baseCoords[i * 2] = posAttr.getX(i);
    baseCoords[i * 2 + 1] = posAttr.getZ(i);
  }

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x6f849e,
    wireframe: true,
    transparent: true,
    opacity: 0.14
  });
  const wireMesh = new THREE.Mesh(geo, wireMat);

  const pointsMat = new THREE.PointsMaterial({
    color: 0xdce6f2,
    size: 0.048,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const pointsMesh = new THREE.Points(geo, pointsMat);

  const group = new THREE.Group();
  group.add(wireMesh, pointsMesh);
  group.position.set(0, -3.5, -2.5);

  return { group, geo, posAttr, baseCoords, wireMat, pointsMat };
}

export function createSpatialWorld(canvas) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06080c);
  scene.fog = new THREE.FogExp2(0x06080c, 0.026);
  scene.environment = buildStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 0.2, 9.2);

  const getViewportTier = () => {
    const w = window.innerWidth;
    if (w <= 640) return 'mobile';
    if (w <= 960) return 'tablet';
    return 'desktop';
  };

  const getVisibleHalfExtents = (targetZ, camZ) => {
    const dist = Math.max(1, camZ - targetZ);
    const vHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const hHalf = vHalf * camera.aspect;
    return { dist, vHalf, hHalf };
  };

  const updateCameraProjection = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    camera.aspect = aspect;
    if (aspect < 1) {
      camera.fov = Math.min(68, Math.max(40, 40 / Math.max(0.56, Math.pow(aspect, 0.62))));
    } else if (h <= 500) {
      camera.fov = 44;
    } else {
      camera.fov = aspect > 2.0 ? 36 : 40;
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  };
  updateCameraProjection();

  const heroStageEl = document.querySelector('.hero-stage');
  const studioStageEl = document.querySelector('.studio-stage');
  const getStageWorldPos = (el, targetZ, camZ) => {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    if (rect.width < 20 || rect.height < 20) return null;
    if (rect.bottom < 0 || rect.top > h) return null;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const ndcX = THREE.MathUtils.clamp((cx / w) * 2 - 1, -0.85, 0.85);
    const ndcY = THREE.MathUtils.clamp(-(cy / h) * 2 + 1, -0.78, 0.78);
    const { vHalf, hHalf } = getVisibleHalfExtents(targetZ, camZ);
    const x = ndcX * hHalf;
    const y = ndcY * vHalf + 0.08;
    const stageWorldW = (rect.width / w) * hHalf * 2;
    const stageWorldH = (rect.height / h) * vHalf * 2;
    const fitScale = THREE.MathUtils.clamp(Math.min(stageWorldW, stageWorldH) / 7.4, 0.36, 1.04);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(fitScale)) return null;
    return { x, y, fitScale };
  };

  // Studio + celestial accent lighting
  const keyLight = new THREE.DirectionalLight(0xf3f6fa, 1.45);
  keyLight.position.set(5, 8, 9);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd9c5a0, 1.25);
  rimLight.position.set(-8, 2.5, -5);
  scene.add(rimLight);

  const coolFill = new THREE.DirectionalLight(0x88aad0, 0.75);
  coolFill.position.set(7, -4, -6);
  scene.add(coolFill);

  const pointerLight = new THREE.PointLight(0xdbe8f8, 2.0, 20, 1.5);
  pointerLight.position.set(0, 1, 5);
  scene.add(pointerLight);

  // Multi-layer deep-space starfield (3 depth shells = ~1150 stars)
  const starsNear = buildStarfieldLayer(260, 10, 24, 0.068, 0.78);
  const starsMid = buildStarfieldLayer(430, 24, 42, 0.055, 0.62);
  const starsFar = buildStarfieldLayer(460, 42, 68, 0.048, 0.45);
  scene.add(starsNear, starsMid, starsFar);

  // Soft deep-space nebula clouds
  const nebulaTexBlue = createNebulaTexture('rgba(96, 132, 178, 0.24)', 'rgba(38, 56, 84, 0.09)');
  const nebulaTexWarm = createNebulaTexture('rgba(217, 197, 160, 0.16)', 'rgba(72, 62, 48, 0.06)');
  const nebulae = [
    { pos: [-11, 5.5, -24], scale: 28, tex: nebulaTexBlue, drift: 0.14 },
    { pos: [12, -3.5, -28], scale: 32, tex: nebulaTexWarm, drift: -0.11 },
    { pos: [2, 8, -34], scale: 36, tex: nebulaTexBlue, drift: 0.08 },
    { pos: [-9, -6, -30], scale: 26, tex: nebulaTexBlue, drift: -0.09 }
  ].map((n) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: n.tex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false
    }));
    sp.position.set(n.pos[0], n.pos[1], n.pos[2]);
    sp.scale.set(n.scale, n.scale * 0.75, 1);
    scene.add(sp);
    return { sprite: sp, baseX: n.pos[0], baseY: n.pos[1], drift: n.drift };
  });

  // Main sculptural Dx4 centerpiece + Keplerian belt + satellites
  const sculpture = buildDx4Sculpture();
  scene.add(sculpture.root);

  // Real-time 3D 6-Act Origin Film system
  const storyFilm = createStoryFilmSystem(scene);
  storyFilm.group.visible = false;

  // Expanding 3D shockwave pool
  const shockwaves = [];
  const spawnShockwave = (color = 0xd9c5a0) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.028, 12, 96),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false })
    );
    mesh.position.copy(sculpture.root.position);
    mesh.rotation.copy(sculpture.root.rotation);
    scene.add(mesh);
    shockwaves.push({ mesh, age: 0, duration: 1.5 });
  };

  // Shooting comet streak
  const cometGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-3.4, 0.9, 0)
  ]);
  const cometMat = new THREE.LineBasicMaterial({ color: 0xe6effa, transparent: true, opacity: 0 });
  const comet = new THREE.Line(cometGeo, cometMat);
  scene.add(comet);
  let cometTimer = 2.8;
  let cometActive = false;
  let cometAge = 0;
  let cometStart = new THREE.Vector3();
  let cometDir = new THREE.Vector3();

  // Flowing 3D RF Signal Wave Mesh
  const wave = buildSignalWave();
  scene.add(wave.group);

  // Interactive state
  let scrollProgress = 0;
  let lastScrollProgress = 0;
  let scrollVelocity = 0;
  let activeSection = 'hero';
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let waveFreqTarget = 1.0;
  let waveFreqCurrent = 1.0;
  let warpTarget = 1.0;
  let warpCurrent = 1.0;
  let highlightedPart = null;
  let rippleAge = 99;
  let rippleStrength = 0;

  // Real-time 3D Film playback state
  let filmActive = false;
  let filmBlend = 0;
  let filmAct = 0;
  let filmActProgress = 0;
  const filmLookCurrent = new THREE.Vector3(0, 0, -1.2);
  const normalCamTarget = new THREE.Vector3();
  const normalLookTarget = new THREE.Vector3(0, 0, -1.2);

  // Pointer & drag rotation state
  let pointerX = 0;
  let pointerY = 0;
  let dragActive = false;
  let lastDragX = 0;
  let lastDragY = 0;
  let spinYaw = 0;
  let spinPitch = 0;
  let velYaw = 0;
  let velPitch = 0;

  const onPointerMove = (e) => {
    if (e.pointerType !== 'touch') {
      pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerY = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    }

    if (dragActive) {
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      velYaw = dx * 0.0095;
      velPitch = dy * 0.0075;
      spinYaw += velYaw;
      spinPitch = Math.max(-0.95, Math.min(0.95, spinPitch + velPitch));
    }
  };

  const canStartDrag = (target) => {
    if (!target) return false;
    if (target.closest('button, a, input, textarea, select, .glass-card, .project-card, .studio-dock, .site-nav, .modal-dialog, .mobile-nav, .cert-showcase')) {
      return false;
    }
    return true;
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!canStartDrag(e.target)) return;
    if (e.pointerType === 'touch' && !e.target.closest('[data-drag-stage]')) return;
    dragActive = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
  };

  const onPointerUp = () => {
    dragActive = false;
  };

  const onResize = () => {
    updateCameraProjection();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onResize, { passive: true });
  }

  // Chapter choreography presets with viewport-proportional sizing & stage-rect alignment
  const getTargetTransform = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isTiny = w <= 420;
    const isCompactHeight = h <= 540 && w > h;
    const tier = getViewportTier();
    const isNarrow = tier !== 'desktop';

    const getBgMetrics = (z, camZ, desktopScale, narrowRatio) => {
      const { hHalf, vHalf } = getVisibleHalfExtents(z, camZ);
      const sideX = Math.min(4.2, Math.max(2.15, hHalf * 0.44));
      const narrowScale = THREE.MathUtils.clamp(Math.min(hHalf, vHalf) * narrowRatio, 0.36, 0.72);
      const scale = isNarrow ? narrowScale : Math.min(desktopScale, THREE.MathUtils.clamp(hHalf * 0.145, 0.62, desktopScale));
      return { sideX, scale };
    };

    if (activeSection === 'about') {
      const z = isNarrow ? -3.1 : -1.1;
      const camZ = isNarrow ? 10.6 : 9.6;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.9, 0.125);
      return isNarrow
        ? { x: 0, y: tier === 'mobile' ? 2.0 : 1.8, z, scale, camZ, waveY: -4.4, waveOpacity: 0.09 }
        : { x: sideX, y: 0.2, z, scale, camZ, waveY: -3.8, waveOpacity: 0.11 };
    }
    if (activeSection === 'story') {
      const z = isNarrow ? -4.2 : -2.0;
      const camZ = isNarrow ? 10.2 : 9.2;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.88, 0.13);
      return isNarrow
        ? { x: 0, y: 1.45, z, scale, camZ, waveY: -3.6, waveOpacity: 0.16 }
        : { x: sideX, y: 0.32, z, scale, camZ, waveY: -3.2, waveOpacity: 0.19 };
    }
    if (activeSection === 'work') {
      const z = isNarrow ? -4.4 : -2.4;
      const camZ = isNarrow ? 10.8 : 10.0;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.76, 0.115);
      return isNarrow
        ? { x: 0, y: 0.95, z, scale, camZ, waveY: -3.2, waveOpacity: 0.15 }
        : { x: sideX, y: 0.24, z, scale, camZ, waveY: -3.2, waveOpacity: 0.16 };
    }
    if (activeSection === 'studio') {
      const z = tier === 'mobile' ? -0.6 : (tier === 'tablet' ? -0.2 : 0.35);
      const camZ = tier === 'mobile' ? 9.8 : (tier === 'tablet' ? 9.2 : (isCompactHeight ? 9.4 : 8.7));
      const pos = getStageWorldPos(studioStageEl, z, camZ);
      const fallbackScale = isTiny ? 0.48 : (tier === 'mobile' ? 0.56 : (tier === 'tablet' ? 0.76 : 0.92));
      return {
        x: pos ? pos.x : 0,
        y: pos ? pos.y : (tier === 'mobile' ? 0.35 : 0.18),
        z,
        scale: pos ? pos.fitScale : fallbackScale,
        camZ,
        waveY: tier === 'mobile' ? -3.4 : -3.0,
        waveOpacity: 0.22
      };
    }
    if (activeSection === 'certs') {
      const z = isNarrow ? -4.5 : -2.8;
      const camZ = isNarrow ? 10.8 : 10.4;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.68, 0.112);
      return isNarrow
        ? { x: 0, y: 1.15, z, scale, camZ, waveY: -3.6, waveOpacity: 0.11 }
        : { x: -sideX, y: 0.15, z, scale, camZ, waveY: -3.4, waveOpacity: 0.13 };
    }
    if (activeSection === 'signal') {
      const z = isNarrow ? -2.8 : -2.4;
      const camZ = isNarrow ? 10.4 : 9.8;
      const { scale } = getBgMetrics(z, camZ, 0.76, 0.12);
      return isNarrow
        ? { x: 0, y: 1.4, z, scale, camZ, waveY: -2.7, waveOpacity: 0.19 }
        : { x: 0, y: 1.1, z, scale, camZ, waveY: -2.65, waveOpacity: 0.22 };
    }
    // hero default locked to .hero-stage bounding rect center
    const z = tier === 'mobile' ? -0.6 : 0.1;
    const camZ = tier === 'mobile' ? 10.0 : (tier === 'tablet' ? 9.6 : (isCompactHeight ? 9.6 : 9.2));
    const pos = getStageWorldPos(heroStageEl, z, camZ);
    const { hHalf } = getVisibleHalfExtents(z, camZ);
    const fallbackX = isNarrow ? 0 : Math.min(2.8, hHalf * 0.34);
    const fallbackScale = isTiny ? 0.48 : (tier === 'mobile' ? 0.56 : (tier === 'tablet' ? 0.74 : 0.92));
    return {
      x: pos ? pos.x : fallbackX,
      y: pos ? pos.y : (isNarrow ? 1.25 : 0.12),
      z,
      scale: pos ? pos.fitScale : fallbackScale,
      camZ,
      waveY: tier === 'mobile' ? -3.9 : -3.4,
      waveOpacity: 0.15
    };
  };

  const initTgt = getTargetTransform();
  let curX = initTgt.x;
  let curY = initTgt.y;
  let curZ = initTgt.z;
  let curScale = initTgt.scale;
  let curCamZ = initTgt.camZ;
  let curWaveY = initTgt.waveY;
  let curWaveOp = initTgt.waveOpacity;

  const dummy = new THREE.Object3D();
  let elapsed = 0;
  let disposed = false;
  let lastNow = performance.now();
  let rafId = 0;

  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const motionScale = reducedMotion ? 0.2 : 1.0;

    // Track scroll velocity for deep-space starfield warp
    const rawVel = (scrollProgress - lastScrollProgress) / dt;
    lastScrollProgress = scrollProgress;
    scrollVelocity += (rawVel - scrollVelocity) * Math.min(1, dt * 6);
    warpCurrent += (warpTarget - warpCurrent) * Math.min(1, dt * 3.5);
    const warpSpeed = warpCurrent + Math.min(2.6, Math.abs(scrollVelocity) * 2.4);

    elapsed += dt * motionScale;

    // Inertia damping for dragged spin
    if (!dragActive) {
      spinYaw += velYaw;
      spinPitch = Math.max(-0.95, Math.min(0.95, spinPitch + velPitch));
      velYaw *= Math.exp(-5.0 * dt);
      velPitch *= Math.exp(-5.0 * dt);
    }

    // Smooth film mode blend
    filmBlend += ((filmActive ? 1 : 0) - filmBlend) * Math.min(1, dt * 3.8);
    storyFilm.update(dt, filmAct, filmActProgress, elapsed, filmBlend);

    // Hide main Dx4 core during Acts 1-5, reveal triumphantly at Act 6 finale
    const showCoreInFilm = filmAct === 5;
    const coreVisScale = filmActive ? (showCoreInFilm ? 1.0 : 0.001) : 1.0;

    // Smooth chapter transforms
    const tgt = getTargetTransform();
    const k = Math.min(1, dt * 3.8);
    curX += (tgt.x - curX) * k;
    curY += (tgt.y - curY) * k;
    curZ += (tgt.z - curZ) * k;
    curScale += (tgt.scale - curScale) * k;
    curCamZ += (tgt.camZ - curCamZ) * k;
    curWaveY += (tgt.waveY - curWaveY) * k;
    curWaveOp += (tgt.waveOpacity - curWaveOp) * k;

    if (filmActive && filmAct === 5) {
      sculpture.root.position.set(0, Math.sin(elapsed * 0.9) * 0.14, 0);
      sculpture.root.scale.lerp(new THREE.Vector3(1.02, 1.02, 1.02), Math.min(1, dt * 4));
    } else if (filmActive && filmAct < 5) {
      sculpture.root.scale.setScalar(coreVisScale);
    } else {
      sculpture.root.position.set(curX, curY + Math.sin(elapsed * 0.9) * 0.11, curZ);
      sculpture.root.scale.setScalar(curScale);
    }

    const scrollTwist = scrollProgress * 0.85;
    const targetRotY = spinYaw + pointerX * 0.26 + Math.sin(elapsed * 0.35) * 0.18 + scrollTwist;
    const targetRotX = spinPitch - pointerY * 0.18 + Math.cos(elapsed * 0.28) * 0.06;
    sculpture.root.rotation.y += (targetRotY - sculpture.root.rotation.y) * Math.min(1, dt * 6);
    sculpture.root.rotation.x += (targetRotX - sculpture.root.rotation.x) * Math.min(1, dt * 6);

    // Orbital rings + meridian cage
    sculpture.ringA.rotation.z = elapsed * 0.22 * warpCurrent;
    sculpture.ringB.rotation.z = -elapsed * 0.16 * warpCurrent;
    sculpture.meridianCage.rotation.y = -elapsed * 0.08 * warpCurrent;
    sculpture.meridianCage.rotation.x = elapsed * 0.05 * warpCurrent;

    // Explode layers smoothly along Z
    explodeCurrent += (explodeTarget - explodeCurrent) * Math.min(1, dt * 5.2);
    const partKeys = Object.keys(sculpture.partMap);
    for (let i = 0; i < partKeys.length; i++) {
      const key = partKeys[i];
      const part = sculpture.partMap[key];
      const desiredZ = part.baseZ + part.explodeZ * explodeCurrent;
      part.group.position.z += (desiredZ - part.group.position.z) * Math.min(1, dt * 6.5);

      const isHi = highlightedPart === key || (highlightedPart === 'monochrome' && key !== 'orbitals' && key !== 'backing');
      const hiColor = highlightedPart === 'monochrome' ? 0xc5d6e6 : 0xd9c5a0;
      const hiTarget = isHi ? (highlightedPart === 'monochrome' ? 0.24 : 0.38) : 0;
      part.mats.forEach((m) => {
        if (!m.emissive) return;
        m.emissive.setHex(hiColor);
        m.emissiveIntensity += (hiTarget - m.emissiveIntensity) * Math.min(1, dt * 7);
      });
    }

    // Keplerian instanced titanium ring belt
    const beltExpand = 1 + explodeCurrent * 0.34;
    for (let i = 0; i < sculpture.shardData.length; i++) {
      const s = sculpture.shardData[i];
      const a = s.angle + elapsed * s.speed * warpCurrent;
      const r = s.radius * beltExpand;
      dummy.position.set(Math.cos(a) * r, s.yOff, Math.sin(a) * r);
      dummy.rotation.set(s.spin + elapsed * 0.7, s.spin + elapsed * 0.5, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      sculpture.ringBelt.setMatrixAt(i, dummy.matrix);
    }
    sculpture.ringBelt.instanceMatrix.needsUpdate = true;

    // 3 Orbiting geometric satellites
    const [sat1, sat2, sat3] = sculpture.satellites;
    const t1 = elapsed * 0.52 * warpCurrent;
    sat1.position.set(Math.cos(t1) * 3.15, Math.sin(t1) * 1.4, Math.sin(t1) * 2.2);
    sat1.rotation.set(elapsed * 0.8, elapsed * 1.1, 0);

    const t2 = -elapsed * 0.42 * warpCurrent + 2.1;
    sat2.position.set(Math.cos(t2) * 3.55, Math.cos(t2) * 1.8, Math.sin(t2) * 1.8);
    sat2.rotation.set(-elapsed * 0.6, elapsed * 0.9, 0.3);

    const t3 = elapsed * 0.34 * warpCurrent + 4.1;
    sat3.position.set(Math.sin(t3) * 2.85, Math.cos(t3) * 2.6, Math.cos(t3) * 1.6);
    sat3.rotation.set(elapsed * 1.2, elapsed * 0.7, 0);

    // Expanding 3D shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.age += dt;
      const p = sw.age / sw.duration;
      if (p >= 1) {
        scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        shockwaves.splice(i, 1);
      } else {
        const s = 1 + p * 3.2;
        sw.mesh.scale.set(s, s, s);
        sw.mesh.material.opacity = (1 - p) * 0.75;
      }
    }

    // Occasional distant shooting comet
    if (!reducedMotion) {
      if (!cometActive) {
        cometTimer -= dt;
        if (cometTimer <= 0) {
          cometActive = true;
          cometAge = 0;
          cometStart.set((Math.random() - 0.5) * 18 + 8, 6 + Math.random() * 6, -18 - Math.random() * 14);
          cometDir.set(-14 - Math.random() * 6, -4 - Math.random() * 3, 2);
        }
      } else {
        cometAge += dt;
        const cp = cometAge / 1.35;
        if (cp >= 1) {
          cometActive = false;
          cometMat.opacity = 0;
          cometTimer = 4.2 + Math.random() * 5.0;
        } else {
          comet.position.copy(cometStart).addScaledVector(cometDir, cp);
          cometMat.opacity = Math.sin(cp * Math.PI) * 0.75;
        }
      }
    }

    // Starfield parallax & scroll-warp rotation (extra dramatic in Film Act 5)
    const filmWarpBoost = filmActive && filmAct === 4 ? 2.8 : (filmActive ? 1.15 : 1.0);
    starsNear.rotation.y += dt * 0.025 * warpSpeed * filmWarpBoost;
    starsNear.rotation.x = pointerY * 0.05;
    starsMid.rotation.y -= dt * 0.014 * warpSpeed * filmWarpBoost;
    starsMid.rotation.x = pointerY * 0.03;
    starsFar.rotation.y += dt * 0.008 * warpSpeed * filmWarpBoost;

    // Gentle nebula drift
    nebulae.forEach((n) => {
      n.sprite.position.x = n.baseX + Math.sin(elapsed * 0.08) * 1.8 * n.drift + pointerX * 0.9;
      n.sprite.position.y = n.baseY + Math.cos(elapsed * 0.07) * 1.1 * n.drift + pointerY * 0.6;
    });

    // Dynamic pointer light
    pointerLight.position.x += (pointerX * 6 - pointerLight.position.x) * Math.min(1, dt * 4);
    pointerLight.position.y += (pointerY * 4 + 1.5 - pointerLight.position.y) * Math.min(1, dt * 4);

    // Flowing 3D RF Signal Wave terrain
    waveFreqCurrent += (waveFreqTarget - waveFreqCurrent) * Math.min(1, dt * 4);
    if (rippleAge < 3.6) {
      rippleAge += dt;
      rippleStrength = Math.max(0, 1 - rippleAge / 3.6);
    } else {
      rippleStrength = 0;
    }

    wave.group.position.y = curWaveY;
    wave.wireMat.opacity = curWaveOp;
    wave.pointsMat.opacity = Math.min(0.88, curWaveOp * 3.2);

    const pos = wave.posAttr;
    const base = wave.baseCoords;
    const wf = waveFreqCurrent;
    const wt = elapsed * (0.75 + wf * 0.42);
    const ripR = rippleAge * 7.8;

    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 2];
      const z = base[i * 2 + 1];
      let y =
        Math.sin(x * (0.34 * wf) + wt) * 0.48 +
        Math.cos(z * (0.42 * wf) - wt * 0.85) * 0.34 +
        Math.sin((x + z) * (0.22 * wf) + wt * 0.6) * 0.22;

      if (rippleStrength > 0.001) {
        const d = Math.hypot(x, z);
        const waveEnv = Math.exp(-Math.pow(d - ripR, 2) * 0.36);
        y += Math.sin((d - ripR) * 3.4) * 1.2 * waveEnv * rippleStrength;
      }

      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    // Hide flat wave plane slightly during Acts 1-4 so dioramas pop cleanly
    wave.group.visible = !(filmActive && filmAct < 4);

    // Camera positioning: blend smoothly between portfolio view & real-time 3D film camera
    if (filmBlend > 0.01) {
      const pose = storyFilm.getCameraPose(filmAct, filmActProgress, camera.aspect, elapsed);
      const camLerp = Math.min(1, dt * (filmActive ? 4.4 : 3.2));
      camera.position.lerp(pose.pos, camLerp);
      filmLookCurrent.lerp(pose.lookAt, camLerp);
      camera.lookAt(filmLookCurrent);
    } else {
      normalCamTarget.set(pointerX * 0.32, pointerY * 0.2 + 0.12, curCamZ);
      camera.position.lerp(normalCamTarget, Math.min(1, dt * 3.4));
      filmLookCurrent.lerp(normalLookTarget, Math.min(1, dt * 3.4));
      camera.lookAt(filmLookCurrent);
    }

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return {
    setScrollProgress(progress, sectionId) {
      scrollProgress = Math.max(0, Math.min(1, Number(progress) || 0));
      if (sectionId) activeSection = sectionId;
    },
    setExplode(amount) {
      explodeTarget = Math.max(0, Math.min(1, Number(amount) || 0));
    },
    setWaveFrequency(freq) {
      waveFreqTarget = Math.max(0.4, Math.min(2.4, Number(freq) || 1.0));
    },
    setWarpBoost(amount) {
      warpTarget = Math.max(0.2, Math.min(3.5, Number(amount) || 1.0));
    },
    setMaterialMode(mode) {
      sculpture.applyMaterialMode(mode);
    },
    highlightPart(partKey) {
      highlightedPart = partKey || null;
    },
    pulseRipple() {
      rippleAge = 0;
      rippleStrength = 1;
      velYaw += 0.04;
      spawnShockwave(0xd9c5a0);
    },
    setFilmMode(active) {
      filmActive = Boolean(active);
      if (filmActive) {
        dragActive = false;
      }
    },
    setFilmPlayback(actIndex, actProgress) {
      filmAct = Math.max(0, Math.min(5, Math.floor(actIndex) || 0));
      filmActProgress = Math.max(0, Math.min(1, Number(actProgress) || 0));
    },
    resetRotation() {
      spinYaw = 0;
      spinPitch = 0;
      velYaw = 0;
      velPitch = 0;
      explodeTarget = 0;
      waveFreqTarget = 1.0;
      warpTarget = 1.0;
      sculpture.applyMaterialMode('titanium');
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onResize);
      }
      storyFilm.dispose();
      renderer.dispose();
    }
  };
}
