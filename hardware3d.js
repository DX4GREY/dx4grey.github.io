import * as THREE from 'three';

function createPcbTexture(label = 'DX4GREY RF-LAB', sublabel = 'REV 2.4 // 2.4GHZ') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Deep obsidian-emerald solder mask
  ctx.fillStyle = '#0c1c1a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle substrate grid
  ctx.strokeStyle = 'rgba(28, 66, 60, 0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Copper traces (deterministic pseudo-random layout)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 48; i++) {
    const startX = ((i * 73) % 440) + 36;
    const startY = ((i * 137) % 440) + 36;
    const len1 = 32 + ((i * 29) % 120);
    const len2 = 24 + ((i * 41) % 90);
    const dir = i % 2 === 0 ? 1 : -1;
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(217, 197, 160, 0.42)' : 'rgba(64, 152, 134, 0.55)';
    ctx.lineWidth = i % 7 === 0 ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + len1 * dir, startY);
    ctx.lineTo(startX + (len1 + 22) * dir, startY + 22 * (i % 3 === 0 ? -1 : 1));
    ctx.lineTo(startX + (len1 + 22 + len2 * 0.5) * dir, startY + 22 * (i % 3 === 0 ? -1 : 1));
    ctx.stroke();

    // Via holes
    ctx.fillStyle = '#c8aa6e';
    ctx.beginPath();
    ctx.arc(startX, startY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#07100f';
    ctx.beginPath();
    ctx.arc(startX, startY, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Edge solder pads
  for (let p = 44; p <= 468; p += 20) {
    ctx.fillStyle = '#d9c08c';
    ctx.fillRect(p - 5, 10, 10, 14);
    ctx.fillRect(p - 5, 488, 10, 14);
  }

  // Corner mounting rings
  [[28, 28], [484, 28], [28, 484], [484, 484]].forEach(([x, y]) => {
    ctx.strokeStyle = '#d9c5a0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#050809';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Silkscreen border & labels
  ctx.strokeStyle = 'rgba(235, 240, 245, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 34, 472, 444);

  ctx.fillStyle = 'rgba(244, 246, 249, 0.8)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(label, 42, 68);
  ctx.fillStyle = 'rgba(217, 197, 160, 0.78)';
  ctx.font = '14px monospace';
  ctx.fillText(sublabel, 42, 90);
  ctx.fillText('CH01-125 // SPI-DMA', 42, 456);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCarbonTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#12161d';
  ctx.fillRect(0, 0, 128, 128);

  const step = 8;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const phase = ((x / step) + (y / step)) % 4;
      const g = ctx.createLinearGradient(x, y, x + step, y + step);
      if (phase < 2) {
        g.addColorStop(0, '#1e2531');
        g.addColorStop(0.5, '#2b3444');
        g.addColorStop(1, '#12161d');
      } else {
        g.addColorStop(0, '#0d1117');
        g.addColorStop(0.5, '#19202b');
        g.addColorStop(1, '#262e3d');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, step, step);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShieldLabelTexture(title, line2) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#c8d1dc');
  grad.addColorStop(0.5, '#eef2f6');
  grad.addColorStop(1, '#9ca8b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed lines
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  for (let y = 0; y < 256; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(20, 28, 38, 0.35)';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 220, 220);

  ctx.fillStyle = '#18202c';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 118);
  ctx.font = 'bold 17px monospace';
  ctx.fillStyle = '#334257';
  ctx.fillText(line2, 128, 150);
  ctx.font = '13px monospace';
  ctx.fillText('2.4 GHz DUAL-RADIO', 128, 198);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOledSpectrumTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const history = [];
  const cols = 48;
  for (let r = 0; r < 14; r++) {
    const row = new Float32Array(cols);
    history.push(row);
  }
  let lastDraw = -1;
  let drawTick = 0;

  const update = (elapsed, waveFreq = 1.0) => {
    // Throttle canvas redraws to ~15 FPS for crisp waterfall & smooth desktop performance
    if (lastDraw >= 0 && elapsed - lastDraw < 0.065) return;
    lastDraw = elapsed;
    drawTick++;

    const wf = waveFreq;
    ctx.fillStyle = '#04080c';
    ctx.fillRect(0, 0, 256, 128);

    // Header
    ctx.fillStyle = '#d9c5a0';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('2.4GHZ WATERFALL', 8, 14);

    // Compute live spectrum bars
    const row = new Float32Array(cols);
    let peakIdx = 0;
    let peakVal = 0;
    for (let i = 0; i < cols; i++) {
      const f = i / cols;
      const wifi1 = Math.exp(-Math.pow((f - 0.22) * 11, 2)) * (0.55 + 0.35 * Math.sin(elapsed * 3.1 * wf + i));
      const wifi6 = Math.exp(-Math.pow((f - 0.52) * 10, 2)) * (0.65 + 0.3 * Math.cos(elapsed * 2.4 * wf + i * 0.7));
      const ble = Math.exp(-Math.pow((f - ((elapsed * 0.18 * wf) % 1)) * 22, 2)) * 0.85;
      const noise = 0.08 + 0.08 * Math.abs(Math.sin(elapsed * 9.0 + i * 1.9));
      const v = Math.min(1, Math.max(0.05, wifi1 + wifi6 + ble + noise));
      row[i] = v;
      if (v > peakVal) {
        peakVal = v;
        peakIdx = i;
      }
    }
    const ch = Math.round(peakIdx * (125 / cols));
    ctx.fillStyle = '#9fd3f5';
    ctx.fillText(`PK:${String(ch).padStart(3, '0')}`, 194, 14);

    ctx.strokeStyle = 'rgba(159, 211, 245, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(256, 20);
    ctx.stroke();

    // Bars (top band)
    const barW = 240 / cols;
    for (let i = 0; i < cols; i++) {
      const h = row[i] * 36;
      const x = 8 + i * barW;
      ctx.fillStyle = row[i] > 0.7 ? '#f0d49a' : '#7ab8e8';
      ctx.fillRect(x, 60 - h, Math.max(1.5, barW - 1.2), h);
    }

    // Waterfall shift (bottom band)
    if (drawTick % 2 === 0) {
      history.pop();
      history.unshift(row);
    }
    for (let r = 0; r < history.length; r++) {
      const hRow = history[r];
      const y = 66 + r * 4;
      for (let i = 0; i < cols; i++) {
        const v = hRow[i];
        const rr = Math.floor(v > 0.65 ? 235 : 40 + v * 120);
        const gg = Math.floor(v > 0.65 ? 202 : 95 + v * 140);
        const bb = Math.floor(v > 0.65 ? 140 : 140 + v * 110);
        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        ctx.fillRect(8 + i * barW, y, Math.ceil(barW), 3.4);
      }
    }

    tex.needsUpdate = true;
  };

  update(0, 1.0);
  return { texture: tex, update };
}

export function createFresnelFieldMaterial(colorHex = 0x8bc3f0, speed = 1.6, baseOpacity = 0.34) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSpeed: { value: speed },
      uOpacity: { value: baseOpacity },
      uPulse: { value: 0 }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform float uPulse;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        float scan = 0.5 + 0.5 * sin(vLocalPos.y * 16.0 - uTime * uSpeed * 3.5 + length(vLocalPos.xz) * 8.0);
        float bands = smoothstep(0.35, 0.95, scan);
        float alpha = (fresnel * 0.85 + bands * 0.35) * (uOpacity + uPulse * 0.45);
        vec3 col = uColor * (0.9 + bands * 0.6 + uPulse * 0.9);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `
  });
}

function tagGroup(group, partKey, partLabel, partDetail) {
  group.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh) {
      obj.userData = { partKey, partLabel, partDetail };
    }
  });
}

function createMaterialApplier(metalMats, extras = {}) {
  const originals = metalMats.map((m) => ({
    mat: m,
    color: m.color.getHex(),
    metalness: m.metalness,
    roughness: m.roughness
  }));

  return (mode) => {
    originals.forEach(({ mat, color, metalness, roughness }) => {
      mat.wireframe = mode === 'wireframe';
      if (mode === 'obsidian') {
        mat.color.setHex(0x1e2530);
        mat.metalness = 0.88;
        mat.roughness = 0.16;
      } else if (mode === 'wireframe') {
        mat.color.setHex(0xcfe0f2);
        mat.metalness = 0.4;
        mat.roughness = 0.35;
      } else {
        mat.color.setHex(color);
        mat.metalness = metalness;
        mat.roughness = roughness;
      }
      mat.needsUpdate = true;
    });

    if (extras.onApply) extras.onApply(mode);
  };
}

export function buildEsp32RfSuite() {
  const root = new THREE.Group();
  const textures = [];
  const metalMats = [];

  const pcbTex = createPcbTexture('ESP32-S3 // RF SUITE', 'DUAL NRF24L01+ PA+LNA');
  const shieldTex = createShieldLabelTexture('ESP32-S3', 'WROOM-1U');
  const oled = createOledSpectrumTexture();
  textures.push(pcbTex, shieldTex, oled.texture);

  const pcbMat = new THREE.MeshStandardMaterial({
    map: pcbTex,
    roughness: 0.46,
    metalness: 0.28
  });
  const subPcbMat = new THREE.MeshStandardMaterial({
    color: 0x0f2521,
    roughness: 0.5,
    metalness: 0.25
  });
  const shieldMat = new THREE.MeshPhysicalMaterial({
    map: shieldTex,
    color: 0xe6edf5,
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.5
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b86c,
    metalness: 0.94,
    roughness: 0.22
  });
  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: 0x202733,
    metalness: 0.85,
    roughness: 0.28
  });
  const antennaMat = new THREE.MeshPhysicalMaterial({
    color: 0x181e28,
    metalness: 0.5,
    roughness: 0.38,
    clearcoat: 0.3
  });
  metalMats.push(shieldMat, brassMat, darkMetalMat, antennaMat);

  // Main Carrier PCB
  const pcbGroup = new THREE.Group();
  const mainBoard = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.08, 1.85), pcbMat);
  pcbGroup.add(mainBoard);

  // Gold dual-row pin headers (InstancedMesh)
  const pinCount = 36;
  const pinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8);
  const pins = new THREE.InstancedMesh(pinGeo, brassMat, pinCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pinCount; i++) {
    const row = i < 18 ? -1 : 1;
    const col = i % 18;
    dummy.position.set(-1.02 + col * 0.12, -0.09, row * 0.78);
    dummy.updateMatrix();
    pins.setMatrixAt(i, dummy.matrix);
  }
  pcbGroup.add(pins);

  // USB-C port metallic shroud
  const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.38), shieldMat);
  usbPort.position.set(-1.32, 0.09, 0);
  pcbGroup.add(usbPort);

  // Voltage regulator & status LEDs
  const regChip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.26), darkMetalMat);
  regChip.position.set(-0.92, 0.08, 0.35);
  pcbGroup.add(regChip);

  const ledPwr = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.05, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x7ef2c2 })
  );
  ledPwr.position.set(-0.95, 0.07, -0.45);
  const ledTx = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.05, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xffd07a })
  );
  ledTx.position.set(-0.78, 0.07, -0.45);
  pcbGroup.add(ledPwr, ledTx);

  // 4 brass corner standoffs
  [[-1.18, -0.78], [1.18, -0.78], [-1.18, 0.78], [1.18, 0.78]].forEach(([x, z]) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 6), brassMat);
    st.position.set(x, 0.18, z);
    pcbGroup.add(st);
  });

  tagGroup(pcbGroup, 'pcb', 'Carrier PCB & USB-C Power', 'Custom carrier routing SPI buses, voltage regulation, and 36 gold header pins.');
  root.add(pcbGroup);

  // ESP32-S3 Shield Can
  const espGroup = new THREE.Group();
  const espBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.78), darkMetalMat);
  espBase.position.set(-0.46, 0.07, 0);
  const espCan = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.66), shieldMat);
  espCan.position.set(-0.46, 0.19, 0);
  espGroup.add(espBase, espCan);
  tagGroup(espGroup, 'esp32', 'ESP32-S3 WROOM-1U', 'Dual-core LX7 MCU driving concurrent SPI polling and live spectrum rendering.');
  root.add(espGroup);

  // OLED Display Bezel (0.96" Spectrum Waterfall)
  const oledGroup = new THREE.Group();
  const oledPcb = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.58), subPcbMat);
  const oledBezel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.48), darkMetalMat);
  oledBezel.position.y = 0.05;
  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.42),
    new THREE.MeshBasicMaterial({ map: oled.texture })
  );
  oledScreen.rotation.x = -Math.PI / 2;
  oledScreen.position.y = 0.095;
  oledGroup.add(oledPcb, oledBezel, oledScreen);
  oledGroup.position.set(-0.18, 0.56, 0.48);
  oledGroup.rotation.x = 0.28;
  tagGroup(oledGroup, 'oled', '0.96" OLED Waterfall', 'Live 2.4 GHz channel energy bars and rolling waterfall peak tracker.');
  root.add(oledGroup);

  // Dual nRF24L01+ Daughterboards + SMA Antennas
  const rfModulesGroup = new THREE.Group();
  const lobeMaterials = [];
  const antennas = [];

  [-0.5, 0.5].forEach((zOff, idx) => {
    const mod = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.48), subPcbMat);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), darkMetalMat);
    chip.position.set(-0.16, 0.06, 0);
    const smaHex = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 6), brassMat);
    smaHex.rotation.z = Math.PI / 2;
    smaHex.position.set(0.49, 0.05, 0);
    const smaBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 16), brassMat);
    smaBarrel.rotation.z = Math.PI / 2;
    smaBarrel.position.set(0.64, 0.05, 0);

    // Articulated dipole antenna
    const antPivot = new THREE.Group();
    antPivot.position.set(0.76, 0.05, 0);
    const antJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.16, 14), antennaMat);
    const antStem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.065, 1.32, 16), antennaMat);
    antStem.position.y = 0.72;
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), antennaMat);
    antTip.position.y = 1.38;
    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 8, 16), brassMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 1.18;
    antPivot.add(antJoint, antStem, antTip, goldRing);
    antPivot.rotation.z = -0.14;
    antPivot.rotation.x = idx === 0 ? -0.12 : 0.12;
    antennas.push(antPivot);

    // Fresnel RF radiation lobe shell around each dipole
    const lobeMat = createFresnelFieldMaterial(idx === 0 ? 0x7cb8e8 : 0xd9c5a0, 1.6 + idx * 0.35, 0.26);
    const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.32, 18, 40), lobeMat);
    lobe.rotation.x = Math.PI / 2;
    lobe.position.y = 0.74;
    antPivot.add(lobe);
    lobeMaterials.push(lobeMat);

    mod.add(board, chip, smaHex, smaBarrel, antPivot);
    mod.position.set(0.68, 0.36, zOff);
    rfModulesGroup.add(mod);
  });

  tagGroup(rfModulesGroup, 'nrf24', 'Dual nRF24L01+ & SMA Dipoles', 'Paired 2.4 GHz PA+LNA transceivers enabling wide-band simultaneous sweeps.');
  root.add(rfModulesGroup);

  const rfEnvelopeMat = createFresnelFieldMaterial(0x8ec3ee, 1.1, 0.16);
  const rfEnvelope = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.035, 10, 80), rfEnvelopeMat);
  rfEnvelope.rotation.x = Math.PI / 2;
  rfEnvelope.position.y = 0.85;
  root.add(rfEnvelope);
  lobeMaterials.push(rfEnvelopeMat);

  // Center vertically for studio framing
  root.position.y = -0.35;

  const applyMaterialMode = createMaterialApplier(metalMats, {
    onApply: (mode) => {
      pcbMat.wireframe = mode === 'wireframe';
      subPcbMat.wireframe = mode === 'wireframe';
      rfEnvelopeMat.uniforms.uOpacity.value = mode === 'wireframe' ? 0.38 : 0.16;
    }
  });

  const update = (dt, elapsed, explode = 0, waveFreq = 1.0, pulse = 0, actionBoost = 0) => {
    const ab = THREE.MathUtils.clamp(actionBoost, 0, 1);
    const effFreq = waveFreq + ab * 2.2;
    oled.update(elapsed, effFreq);
    const e = THREE.MathUtils.clamp(explode, 0, 1);

    pcbGroup.position.y = -e * 0.55;
    espGroup.position.y = e * 0.25;
    rfModulesGroup.position.y = e * 0.68;
    oledGroup.position.y = 0.56 + e * 1.12;
    oledGroup.position.z = 0.48 + e * 0.42;

    antennas.forEach((a, i) => {
      a.rotation.x = (i === 0 ? -0.12 : 0.12) + Math.sin(elapsed * (0.8 + ab * 4.0) + i) * (0.03 + ab * 0.04);
    });

    const lobeScale = 0.88 + e * 0.32 + pulse * 0.25 + ab * 0.38 + Math.sin(elapsed * 2.2 * effFreq) * 0.06;
    lobeMaterials.forEach((m, i) => {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uSpeed.value = 1.3 * effFreq + i * 0.2 + ab * 2.5;
      m.uniforms.uPulse.value = Math.min(1, pulse + ab * 0.9);
      m.uniforms.uOpacity.value = (i === lobeMaterials.length - 1 ? 0.16 : 0.26) + ab * 0.26;
    });
    rfEnvelope.scale.setScalar(lobeScale);
    rfEnvelope.position.y = 0.85 + e * 0.5;
    const txBlink = Math.sin(elapsed * (9.0 * effFreq + ab * 18.0)) > (ab > 0.2 ? -0.2 : 0.1);
    ledTx.material.color.setHex(txBlink ? (ab > 0.25 ? 0x9de6ff : 0xffd07a) : 0x5c4620);
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    lobeMaterials.forEach((m) => m.dispose());
  };

  return { root, applyMaterialMode, update, dispose };
}

export function buildDetailedMiniDrone() {
  const root = new THREE.Group();
  const textures = [];
  const metalMats = [];

  const carbonTex = createCarbonTexture();
  const pcbTex = createPcbTexture('FLIGHT CTRL F405', '4-IN-1 ESC // 30A');
  textures.push(carbonTex, pcbTex);

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonTex,
    color: 0xffffff,
    metalness: 0.45,
    roughness: 0.34,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22
  });
  const alloyMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4dde8,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.6
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc97b42,
    metalness: 0.9,
    roughness: 0.28
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b86c,
    metalness: 0.92,
    roughness: 0.24
  });
  const batteryMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e2636,
    metalness: 0.2,
    roughness: 0.42,
    clearcoat: 0.4
  });
  const fcMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.45, metalness: 0.28 });
  const rotorBlurMat = new THREE.MeshBasicMaterial({
    color: 0xc2d8ee,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  metalMats.push(carbonMat, alloyMat, copperMat, brassMat, batteryMat);

  // Lower X-Frame Chassis
  const frameGroup = new THREE.Group();
  const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 1.35), carbonMat);
  const armA = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.07, 0.22), carbonMat);
  armA.rotation.y = Math.PI / 4;
  const armB = armA.clone();
  armB.rotation.y = -Math.PI / 4;
  frameGroup.add(bottomPlate, armA, armB);

  // Brass hex standoffs
  [[-0.36, -0.46], [0.36, -0.46], [-0.36, 0.46], [0.36, 0.46]].forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 6), brassMat);
    post.position.set(x, 0.24, z);
    frameGroup.add(post);
  });

  // Front FPV Micro-Camera Cage
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.26), alloyMat);
  camBody.position.set(0, 0.22, -0.58);
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.11, 0.16, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x090c12, metalness: 0.9, roughness: 0.08, clearcoat: 1 })
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 0.22, -0.72);
  frameGroup.add(camBody, camLens);
  tagGroup(frameGroup, 'frame', 'Carbon X-Frame Chassis', 'Lightweight diagonal-weave frame with brass standoffs and micro FPV mount.');
  root.add(frameGroup);

  // Flight Controller & ESC Stack
  const fcGroup = new THREE.Group();
  const escBoard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.68), fcMat);
  const fcBoard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), fcMat);
  fcBoard.position.y = 0.12;
  const gyroChip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), alloyMat);
  gyroChip.position.y = 0.16;
  fcGroup.add(escBoard, fcBoard, gyroChip);
  fcGroup.position.y = 0.12;
  tagGroup(fcGroup, 'fc', 'FC & 4-in-1 ESC Stack', 'Dual-board stabilization flight controller paired with 30A brushless ESC array.');
  root.add(fcGroup);

  // Upper Plate
  const topPlateGroup = new THREE.Group();
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 1.2), carbonMat);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0xd9c5a0, roughness: 0.6 }));
  strap.position.y = 0.04;
  topPlateGroup.add(topPlate, strap);
  topPlateGroup.position.y = 0.46;
  tagGroup(topPlateGroup, 'topplate', 'Upper Carbon Deck', 'Structural top bridge anchoring telemetry receiver and battery strap.');
  root.add(topPlateGroup);

  // LiPo Battery Pack + XT30 Plug
  const batteryGroup = new THREE.Group();
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, 0.92), batteryMat);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.3, 0.16), brassMat);
  const xt30 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.14), new THREE.MeshStandardMaterial({ color: 0xd9a83b, roughness: 0.45 }));
  xt30.position.set(0, 0.02, 0.52);
  batteryGroup.add(pack, band, xt30);
  batteryGroup.position.y = 0.64;
  tagGroup(batteryGroup, 'battery', 'LiPo Pack & XT30', 'High-discharge 3S/4S lithium polymer cell delivering burst current to rotors.');
  root.add(batteryGroup);

  // 4 Brushless Motors + Spinning Props + Blur Discs + Nav LEDs
  const motorsGroup = new THREE.Group();
  const propsGroup = new THREE.Group();
  const rotors = [];
  const d = 1.04;
  const motorCoords = [
    [-d, -d, 0xf25f5c],
    [d, -d, 0x5be39b],
    [-d, d, 0xd9c5a0],
    [d, d, 0xd9c5a0]
  ];

  motorCoords.forEach(([x, z, ledCol], idx) => {
    const motor = new THREE.Group();
    const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 16), copperMat);
    stator.position.y = 0.08;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 18), alloyMat);
    bell.position.y = 0.18;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 12), brassMat);
    shaft.position.y = 0.3;
    const navLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshBasicMaterial({ color: ledCol })
    );
    navLed.position.set(x > 0 ? 0.08 : -0.08, -0.06, 0);
    motor.add(stator, bell, shaft, navLed);
    motor.position.set(x, 0.02, z);
    motorsGroup.add(motor);

    // Multi-blade propeller + blur halo ring
    const pPivot = new THREE.Group();
    pPivot.position.set(x, 0.34, z);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.018, 0.095), alloyMat);
    blade1.rotation.x = idx % 2 === 0 ? 0.14 : -0.14;
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.018, 1.16), alloyMat);
    blade2.rotation.z = idx % 2 === 0 ? 0.14 : -0.14;
    const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.58, 28), rotorBlurMat);
    blurDisc.rotation.x = -Math.PI / 2;
    const guard = new THREE.Mesh(
      new THREE.TorusGeometry(0.61, 0.016, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xc2d8ee, transparent: true, opacity: 0.34 })
    );
    guard.rotation.x = Math.PI / 2;
    pPivot.add(blade1, blade2, blurDisc, guard);
    propsGroup.add(pPivot);
    rotors.push({ pivot: pPivot, dir: idx % 2 === 0 ? 1 : -1 });
  });

  tagGroup(motorsGroup, 'motors', 'Brushless Motors & Coils', '4 high-KV outrunners with copper stators and directional navigation LEDs.');
  tagGroup(propsGroup, 'props', 'Tri/Quad-Blade Rotors', 'Balanced propellers with motion-blur disc rings generating agile thrust.');
  root.add(motorsGroup, propsGroup);

  root.position.y = -0.15;

  const applyMaterialMode = createMaterialApplier(metalMats, {
    onApply: (mode) => {
      fcMat.wireframe = mode === 'wireframe';
      rotorBlurMat.opacity = mode === 'wireframe' ? 0.08 : 0.22;
    }
  });

  const update = (dt, elapsed, explode = 0, waveFreq = 1.0, pulse = 0, actionBoost = 0) => {
    const ab = THREE.MathUtils.clamp(actionBoost, 0, 1);
    const e = THREE.MathUtils.clamp(explode, 0, 1);
    frameGroup.position.y = -e * 0.45;
    fcGroup.position.y = 0.12 - e * 0.05;
    topPlateGroup.position.y = 0.46 + e * 0.58;
    batteryGroup.position.y = 0.64 + e * 1.15;
    motorsGroup.position.y = e * 0.35;
    propsGroup.position.y = e * 0.92;

    // Signature Throttle Test: spool RPM, hover lift & subtle pitch/roll bank
    root.position.y = -0.15 + ab * 0.45 + Math.sin(elapsed * 7.5) * 0.03 * ab;
    root.rotation.x = Math.sin(elapsed * 4.2) * 0.12 * ab;
    root.rotation.z = Math.cos(elapsed * 3.6) * 0.14 * ab;
    if (!rotorBlurMat.wireframe) {
      rotorBlurMat.opacity = Math.min(0.62, 0.22 + ab * 0.36);
    }

    const spinSpeed = 22 + waveFreq * 12 + pulse * 18 + ab * 55;
    rotors.forEach((r) => {
      r.pivot.rotation.y += dt * spinSpeed * r.dir;
    });
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
  };

  return { root, applyMaterialMode, update, dispose };
}

export function buildDetailedSumobot() {
  const root = new THREE.Group();
  const textures = [];
  const metalMats = [];

  const pcbTex = createPcbTexture('SUMOBOT // CTRL', 'DUAL H-BRIDGE // TOF');
  const carbonTex = createCarbonTexture();
  textures.push(pcbTex, carbonTex);

  const armorMat = new THREE.MeshPhysicalMaterial({
    map: carbonTex,
    color: 0xffffff,
    metalness: 0.68,
    roughness: 0.28,
    clearcoat: 0.65
  });
  const plowMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce4ee,
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.72
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f1217,
    roughness: 0.9,
    metalness: 0.05
  });
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9c5a0,
    metalness: 0.9,
    roughness: 0.22
  });
  const pcbMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.45, metalness: 0.25 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x222936, metalness: 0.85, roughness: 0.3 });
  metalMats.push(armorMat, plowMat, rimMat, darkMetalMat);

  // Lower Chassis Plate
  const chassisGroup = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.98), darkMetalMat);
  basePlate.position.y = 0.22;
  chassisGroup.add(basePlate);
  tagGroup(chassisGroup, 'chassis', 'Armored Lower Chassis', 'Low center-of-gravity frame built for high traction and impact absorption.');
  root.add(chassisGroup);

  // Internal MCU, Motor Driver PCB & Battery (revealed on explode!)
  const internalsGroup = new THREE.Group();
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 1.32), pcbMat);
  pcb.position.set(0, 0.36, 0.05);
  const heatsinkL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.44), plowMat);
  heatsinkL.position.set(-0.42, 0.46, 0.18);
  const heatsinkR = heatsinkL.clone();
  heatsinkR.position.x = 0.42;
  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.9), new THREE.MeshStandardMaterial({ color: 0x1b2b3d, roughness: 0.42, metalness: 0.2 }));
  battery.position.set(0, 0.48, -0.05);
  internalsGroup.add(pcb, heatsinkL, heatsinkR, battery);
  tagGroup(internalsGroup, 'internals', 'MCU & Dual H-Bridge', 'High-current motor driver electronics with heat sinks and LiPo cell inside.');
  root.add(internalsGroup);

  // Upper Armored Shell
  const shellGroup = new THREE.Group();
  const shellTop = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.38, 1.72), armorMat);
  shellTop.position.set(0, 0.54, 0.08);
  const accentStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.05, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0 })
  );
  accentStrip.position.set(0, 0.74, -0.52);
  const rearLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.06, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x8cc6f5 })
  );
  rearLed.position.set(0, 0.56, 0.96);
  // Bolts on top armor
  [[-0.68, -0.6], [0.68, -0.6], [-0.68, 0.76], [0.68, 0.76]].forEach(([x, z]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 6), rimMat);
    bolt.position.set(x, 0.74, z);
    shellGroup.add(bolt);
  });
  shellGroup.add(shellTop, accentStrip, rearLed);
  tagGroup(shellGroup, 'armor', 'Carbon Armor Shell', 'Sloped protective shell housing telemetry LEDs and bolted access points.');
  root.add(shellGroup);

  // Beveled Titanium Front Wedge Plow
  const plowGroup = new THREE.Group();
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(0.82, 0);
  wedgeShape.lineTo(0.82, 0.44);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: 1.9,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  wedgeGeo.center();
  const plowMesh = new THREE.Mesh(wedgeGeo, plowMat);
  plowMesh.rotation.y = Math.PI / 2;
  plowMesh.position.set(0, 0.25, -1.16);
  plowGroup.add(plowMesh);
  tagGroup(plowGroup, 'plow', 'Titanium Wedge Plow', 'Low-clearance scoop geometry engineered to lift opponents off the dohyo.');
  root.add(plowGroup);

  // Triple ToF/IR Front Sensor Bar + GLSL Scan Cones
  const sensorGroup = new THREE.Group();
  const scanMats = [];
  [-0.52, 0, 0.52].forEach((x, i) => {
    const eye = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.14),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xd9c5a0 : 0x8cc6f5 })
    );
    eye.position.set(x, 0.64, -0.78);
    sensorGroup.add(eye);

    const coneMat = createFresnelFieldMaterial(i === 1 ? 0xd9c5a0 : 0x7cb8e8, 2.0, 0.22);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 18, 1, true), coneMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(x, 0.58, -1.52);
    sensorGroup.add(cone);
    scanMats.push(coneMat);
  });
  tagGroup(sensorGroup, 'sensors', 'Triple ToF / IR Array', 'Forward optical range sensors sweeping opponent position in real time.');
  root.add(sensorGroup);

  // 4 Wide High-Grip Wheels
  const wheelsGroup = new THREE.Group();
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.32, 22);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10);
  rimGeo.rotateZ(Math.PI / 2);

  [[-1.02, -0.58], [1.02, -0.58], [-1.02, 0.58], [1.02, 0.58]].forEach(([x, z]) => {
    const wPivot = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, rubberMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wPivot.add(tire, rim);
    wPivot.position.set(x, 0.34, z);
    wheelsGroup.add(wPivot);
    wheels.push({ pivot: wPivot, baseX: x, baseZ: z });
  });
  tagGroup(wheelsGroup, 'wheels', 'High-Grip Drive Wheels', 'Wide silicone-compound tires paired with machined alloy hubs.');
  root.add(wheelsGroup);

  root.position.y = -0.35;

  const applyMaterialMode = createMaterialApplier(metalMats, {
    onApply: (mode) => {
      rubberMat.wireframe = mode === 'wireframe';
      pcbMat.wireframe = mode === 'wireframe';
    }
  });

  const scanBaseColors = [0x7cb8e8, 0xd9c5a0, 0x7cb8e8];
  const scanAlertColor = new THREE.Color(0xffb74d);
  const scanTempColor = new THREE.Color();

  const update = (dt, elapsed, explode = 0, waveFreq = 1.0, pulse = 0, actionBoost = 0) => {
    const ab = THREE.MathUtils.clamp(actionBoost, 0, 1);
    const e = THREE.MathUtils.clamp(explode, 0, 1);
    chassisGroup.position.y = -e * 0.28;
    internalsGroup.position.y = e * 0.14;
    shellGroup.position.y = e * 0.96;
    plowGroup.position.z = -e * 0.72;
    sensorGroup.position.y = e * 0.96;
    sensorGroup.position.z = -e * 0.3;

    // Signature Arena Attack: forward lunge, nose pitch, burst wheel spin & amber target-lock cones
    root.position.z = -ab * 0.48;
    root.rotation.x = ab * 0.14;

    wheels.forEach((w) => {
      w.pivot.position.x = w.baseX + Math.sign(w.baseX) * e * 0.48;
      w.pivot.rotation.x -= dt * (2.6 + waveFreq * 1.4 + ab * 16);
    });

    scanMats.forEach((m, i) => {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uSpeed.value = 1.8 * waveFreq + ab * 3.8;
      m.uniforms.uPulse.value = Math.min(1, pulse + ab * 0.95);
      m.uniforms.uOpacity.value = 0.2 + e * 0.16 + ab * 0.38;
      scanTempColor.setHex(scanBaseColors[i] || 0x7cb8e8).lerp(scanAlertColor, ab);
      m.uniforms.uColor.value.copy(scanTempColor);
    });
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    scanMats.forEach((m) => m.dispose());
  };

  return { root, applyMaterialMode, update, dispose };
}
