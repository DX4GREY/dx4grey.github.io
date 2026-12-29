import * as THREE from 'three';

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0e14);

  const makePanel = (w, h, color, pos, lookAt) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // Overhead cool softbox strip
  makePanel(18, 4.5, 0xffffff, [0, 9, 0], [0, 0, 0]);
  // Left cool slate bounce
  makePanel(14, 10, 0x9bb3cf, [-11, 2, 4], [0, 0, 0]);
  // Right warm champagne-titanium rim
  makePanel(12, 8, 0xe8cfa0, [11, 1.5, -3], [0, 0, 0]);
  // Front low fill
  makePanel(14, 6, 0x627084, [0, -2, 12], [0, 1, 0]);
  // Rear crisp halo ring panel
  makePanel(16, 12, 0xdbe6f3, [0, 4, -12], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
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

function buildDx4Sculpture() {
  const root = new THREE.Group();

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce2ea,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8d2df,
    metalness: 0.9,
    roughness: 0.26,
    clearcoat: 0.5,
    clearcoatRoughness: 0.25,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const discMat = new THREE.MeshPhysicalMaterial({
    color: 0x11151d,
    metalness: 0.35,
    roughness: 0.38,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18
  });

  const orbitalMat = new THREE.MeshBasicMaterial({
    color: 0xbac7d6,
    transparent: true,
    opacity: 0.36
  });

  const warmOrbitalMat = new THREE.MeshBasicMaterial({
    color: 0xd9c5a0,
    transparent: true,
    opacity: 0.32
  });

  // 1. Subtle frosted dark backing disc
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
  const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.022, 16, 96), innerTrimMat);
  innerTrim.position.z = 0.08;
  ringGroup.add(innerTrim);
  const innerTrimBack = innerTrim.clone();
  innerTrimBack.position.z = -0.08;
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

  // 6. Delicate Orbital Rings
  const orbitalGroup = new THREE.Group();
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.012, 8, 128), orbitalMat);
  ringA.rotation.x = Math.PI * 0.38;
  ringA.rotation.y = Math.PI * 0.12;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.01, 8, 128), warmOrbitalMat);
  ringB.rotation.x = -Math.PI * 0.32;
  ringB.rotation.y = -Math.PI * 0.22;
  orbitalGroup.add(ringA, ringB);
  root.add(orbitalGroup);

  // Store layers with base offsets & materials for explode & highlight
  const partMap = {
    ring: { group: ringGroup, mats: [outerRingMat, innerTrimMat], baseZ: 0, explodeZ: -1.15 },
    x: { group: xGroup, mats: [xMat], baseZ: 0, explodeZ: 0.45 },
    d4: { group: d4Group, mats: [d4Mat], baseZ: 0, explodeZ: 1.55 },
    chevrons: { group: chevronsGroup, mats: [chevMat], baseZ: 0, explodeZ: 2.35 },
    backing: { group: backingGroup, mats: [discMat], baseZ: -0.22, explodeZ: -2.05 },
    orbitals: { group: orbitalGroup, mats: [], baseZ: 0, explodeZ: 0 }
  };

  const metalMats = [outerRingMat, innerTrimMat, xMat, d4Mat, chevMat];

  const applyMaterialMode = (mode) => {
    metalMats.forEach((m) => {
      m.wireframe = false;
      if (mode === 'obsidian') {
        m.color.setHex(0x202631);
        m.metalness = 0.88;
        m.roughness = 0.14;
        m.clearcoat = 1.0;
        m.clearcoatRoughness = 0.08;
      } else if (mode === 'wireframe') {
        m.color.setHex(0xd4e0ee);
        m.metalness = 0.4;
        m.roughness = 0.35;
        m.wireframe = true;
      } else {
        // titanium
        m.color.setHex(m === outerRingMat || m === xMat ? 0xdce2ea : 0xc5d0de);
        m.metalness = 0.92;
        m.roughness = 0.22;
        m.clearcoat = 0.65;
        m.clearcoatRoughness = 0.2;
      }
      m.needsUpdate = true;
    });
    discMat.visible = mode !== 'wireframe';
    backingDisc.visible = mode !== 'wireframe';
    orbitalMat.opacity = mode === 'wireframe' ? 0.55 : 0.34;
    warmOrbitalMat.opacity = mode === 'wireframe' ? 0.5 : 0.28;
  };

  applyMaterialMode('titanium');

  return {
    root,
    partMap,
    ringA,
    ringB,
    applyMaterialMode
  };
}

function buildSignalWave() {
  const segX = 68;
  const segZ = 38;
  const width = 26;
  const depth = 14;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position;
  const baseCoords = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    baseCoords[i * 2] = posAttr.getX(i);
    baseCoords[i * 2 + 1] = posAttr.getZ(i);
  }

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x6f8198,
    wireframe: true,
    transparent: true,
    opacity: 0.14
  });
  const wireMesh = new THREE.Mesh(geo, wireMat);

  const pointsMat = new THREE.PointsMaterial({
    color: 0xdce5f0,
    size: 0.045,
    transparent: true,
    opacity: 0.52,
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080a0d);
  scene.fog = new THREE.FogExp2(0x080a0d, 0.042);
  scene.environment = buildStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(0, 0.2, 9.2);

  const getViewportTier = () => {
    const w = window.innerWidth;
    if (w <= 600) return 'mobile';
    if (w <= 1024) return 'tablet';
    return 'desktop';
  };

  const updateCameraProjection = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    camera.aspect = aspect;
    // Widen vertical FOV smoothly on portrait screens so horizontal framing never clips the orbital rings
    if (aspect < 1) {
      camera.fov = Math.min(68, Math.max(40, 40 / Math.max(0.58, Math.pow(aspect, 0.62))));
    } else {
      camera.fov = aspect > 2.0 ? 37 : 40;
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
    const ndcX = (cx / w) * 2 - 1;
    const ndcY = -(cy / h) * 2 + 1;
    const dist = Math.max(1, camZ - targetZ);
    const vHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const hHalf = vHalf * camera.aspect;
    const x = ndcX * hHalf;
    const y = ndcY * vHalf + 0.12;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  };

  // Subtle physical accent lights complementing PMREM softboxes
  const keyLight = new THREE.DirectionalLight(0xf3f6fa, 1.35);
  keyLight.position.set(5, 7, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd9c5a0, 1.15);
  rimLight.position.set(-7, 2, -5);
  scene.add(rimLight);

  const pointerLight = new THREE.PointLight(0xdbe8f8, 1.8, 18, 1.6);
  pointerLight.position.set(0, 1, 5);
  scene.add(pointerLight);

  // Main sculptural Dx4 centerpiece
  const sculpture = buildDx4Sculpture();
  sculpture.root.position.set(2.35, 0.1, 0);
  scene.add(sculpture.root);

  // Flowing 3D RF Signal Wave Mesh
  const wave = buildSignalWave();
  scene.add(wave.group);

  // Ambient dust field
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 28;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xc5d2e0,
      size: 0.032,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    })
  );
  scene.add(dustPoints);

  // Interactive State
  let scrollProgress = 0;
  let activeSection = 'hero';
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let waveFreqTarget = 1.0;
  let waveFreqCurrent = 1.0;
  let highlightedPart = null;
  let rippleAge = 99;
  let rippleStrength = 0;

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
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = -(e.clientY / window.innerHeight) * 2 + 1;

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
    // On touch devices, only capture drag inside the dedicated 3D stage areas to keep scrolling smooth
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
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onResize, { passive: true });
  }

  // Chapter choreography presets with 4-tier responsive sizing & stage-rect alignment
  const getTargetTransform = () => {
    const w = window.innerWidth;
    const isTiny = w <= 420;
    const tier = getViewportTier();
    const isNarrow = tier !== 'desktop';
    const scaleBase = isTiny ? 0.5 : (tier === 'mobile' ? 0.58 : (tier === 'tablet' ? 0.78 : 0.96));

    if (activeSection === 'identity') {
      return tier === 'mobile'
        ? { x: 0, y: 2.15, z: -3.2, scale: isTiny ? 0.48 : 0.54, camZ: 10.6, waveY: -4.4, waveOpacity: 0.09 }
        : tier === 'tablet'
          ? { x: 0, y: 1.9, z: -3.0, scale: 0.7, camZ: 10.4, waveY: -4.2, waveOpacity: 0.1 }
          : { x: 3.15, y: 0.2, z: -0.9, scale: 0.92, camZ: 9.4, waveY: -3.8, waveOpacity: 0.11 };
    }
    if (activeSection === 'work') {
      return isNarrow
        ? { x: 0, y: 0.9, z: -4.2, scale: isTiny ? 0.46 : (tier === 'mobile' ? 0.5 : 0.66), camZ: 10.8, waveY: -3.2, waveOpacity: 0.15 }
        : { x: -3.3, y: 0.3, z: -2.2, scale: 0.78, camZ: 9.8, waveY: -3.2, waveOpacity: 0.16 };
    }
    if (activeSection === 'studio') {
      const z = tier === 'mobile' ? -0.6 : (tier === 'tablet' ? -0.2 : 0.5);
      const camZ = tier === 'mobile' ? 9.6 : (tier === 'tablet' ? 9.0 : 8.6);
      const pos = getStageWorldPos(studioStageEl, z, camZ);
      return {
        x: pos ? pos.x : 0,
        y: pos ? pos.y : (tier === 'mobile' ? 0.4 : 0.2),
        z,
        scale: isTiny ? 0.56 : (tier === 'mobile' ? 0.64 : (tier === 'tablet' ? 0.84 : 0.98)),
        camZ,
        waveY: tier === 'mobile' ? -3.4 : -2.95,
        waveOpacity: 0.22
      };
    }
    if (activeSection === 'certs') {
      return isNarrow
        ? { x: 0, y: 1.2, z: -4.5, scale: isTiny ? 0.46 : (tier === 'mobile' ? 0.5 : 0.64), camZ: 10.8, waveY: -3.6, waveOpacity: 0.11 }
        : { x: 3.55, y: 0.15, z: -2.6, scale: 0.7, camZ: 10.2, waveY: -3.4, waveOpacity: 0.13 };
    }
    if (activeSection === 'signal') {
      return isNarrow
        ? { x: 0, y: 1.45, z: -2.6, scale: isTiny ? 0.48 : (tier === 'mobile' ? 0.54 : 0.68), camZ: 10.2, waveY: -2.7, waveOpacity: 0.19 }
        : { x: 0, y: 1.05, z: -2.2, scale: 0.76, camZ: 9.6, waveY: -2.65, waveOpacity: 0.22 };
    }
    // hero default: lock sculpture directly to .hero-stage bounding rect center
    const z = tier === 'mobile' ? -0.6 : 0.15;
    const camZ = tier === 'mobile' ? 9.8 : (tier === 'tablet' ? 9.6 : 9.1);
    const pos = getStageWorldPos(heroStageEl, z, camZ);
    return {
      x: pos ? pos.x : (isNarrow ? 0 : 2.35),
      y: pos ? pos.y : (isNarrow ? 1.35 : 0.12),
      z,
      scale: scaleBase,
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
    elapsed += dt * motionScale;

    // Inertia damping for dragged spin
    if (!dragActive) {
      spinYaw += velYaw;
      spinPitch = Math.max(-0.95, Math.min(0.95, spinPitch + velPitch));
      velYaw *= Math.exp(-5.0 * dt);
      velPitch *= Math.exp(-5.0 * dt);
    }

    // Smooth target transforms
    const tgt = getTargetTransform();
    const k = Math.min(1, dt * 3.8);
    curX += (tgt.x - curX) * k;
    curY += (tgt.y - curY) * k;
    curZ += (tgt.z - curZ) * k;
    curScale += (tgt.scale - curScale) * k;
    curCamZ += (tgt.camZ - curCamZ) * k;
    curWaveY += (tgt.waveY - curWaveY) * k;
    curWaveOp += (tgt.waveOpacity - curWaveOp) * k;

    sculpture.root.position.set(curX, curY + Math.sin(elapsed * 0.9) * 0.11, curZ);
    sculpture.root.scale.setScalar(curScale);

    // Subtle idle tilt + pointer parallax + user drag rotation
    const scrollTwist = scrollProgress * 0.65;
    const targetRotY = spinYaw + pointerX * 0.24 + Math.sin(elapsed * 0.35) * 0.16 + scrollTwist;
    const targetRotX = spinPitch - pointerY * 0.16 + Math.cos(elapsed * 0.28) * 0.06;
    sculpture.root.rotation.y += (targetRotY - sculpture.root.rotation.y) * Math.min(1, dt * 6);
    sculpture.root.rotation.x += (targetRotX - sculpture.root.rotation.x) * Math.min(1, dt * 6);

    // Orbitals counter-rotation
    sculpture.ringA.rotation.z = elapsed * 0.22;
    sculpture.ringB.rotation.z = -elapsed * 0.16;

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
      const hiTarget = isHi ? (highlightedPart === 'monochrome' ? 0.22 : 0.34) : 0;
      part.mats.forEach((m) => {
        if (!m.emissive) return;
        m.emissive.setHex(hiColor);
        m.emissiveIntensity += (hiTarget - m.emissiveIntensity) * Math.min(1, dt * 7);
      });
    }

    // Dynamic studio accent light tracks pointer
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
    wave.pointsMat.opacity = Math.min(0.85, curWaveOp * 3.1);

    const pos = wave.posAttr;
    const base = wave.baseCoords;
    const wf = waveFreqCurrent;
    const t = elapsed * (0.75 + wf * 0.45);
    const ripR = rippleAge * 7.2;

    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 2];
      const z = base[i * 2 + 1];
      let y =
        Math.sin(x * (0.34 * wf) + t) * 0.48 +
        Math.cos(z * (0.42 * wf) - t * 0.85) * 0.34 +
        Math.sin((x + z) * (0.22 * wf) + t * 0.6) * 0.22;

      if (rippleStrength > 0.001) {
        const d = Math.hypot(x, z);
        const waveEnv = Math.exp(-Math.pow(d - ripR, 2) * 0.38);
        y += Math.sin((d - ripR) * 3.4) * 1.15 * waveEnv * rippleStrength;
      }

      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    // Gentle dust drift
    dustPoints.rotation.y = elapsed * 0.02 + pointerX * 0.06;
    dustPoints.rotation.x = pointerY * 0.03;

    // Camera gentle parallax
    camera.position.x += (pointerX * 0.42 - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (pointerY * 0.28 + 0.15 - camera.position.y) * Math.min(1, dt * 3);
    camera.position.z += (curCamZ - camera.position.z) * Math.min(1, dt * 3.6);
    camera.lookAt(0, 0, -1.2);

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
    setMaterialMode(mode) {
      sculpture.applyMaterialMode(mode);
    },
    highlightPart(partKey) {
      highlightedPart = partKey || null;
    },
    pulseRipple() {
      rippleAge = 0;
      rippleStrength = 1;
      velYaw += 0.035;
    },
    resetRotation() {
      spinYaw = 0;
      spinPitch = 0;
      velYaw = 0;
      velPitch = 0;
      explodeTarget = 0;
      waveFreqTarget = 1.0;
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
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onResize);
      }
      renderer.dispose();
    }
  };
}
