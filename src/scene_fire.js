import * as THREE from 'three';
import { createRng } from './scene_town.js';

/**
 * 柔和圆形 HDR 发光微粒贴图（用于星空、火星头、2027 粒子雕塑）
 */
function makeGlowDiscTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.28)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 体积烟雾云团程序化噪声贴图（用于打铁花橙红热烟 & 烟花内发光紫蓝/金红爆烟）
 */
function makeVolumetricSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // 叠加 26 个不同大小偏心的柔和烟团，形成真实自然翻滚烟雾轮廓
  const r = createRng(8848);
  for (let i = 0; i < 26; i++) {
    const ang = r() * Math.PI * 2;
    const dist = Math.pow(r(), 0.7) * 58;
    const cx = 128 + Math.cos(ang) * dist;
    const cy = 128 + Math.sin(ang) * dist;
    const rad = 34 + r() * 58;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    const a = 0.08 + r() * 0.10;
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.55, `rgba(230,235,255,${a * 0.45})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 采样文字 / 数字点阵（承袭电子圣诞树 3D 点阵塑形传统，用于夜空 2027 雕塑）
 */
function sampleTextPoints(text, targetCount, fontSpec, w = 560, h = 210) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = fontSpec;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);

  const img = ctx.getImageData(0, 0, w, h).data;
  const raw = [];
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (img[(y * w + x) * 4] > 105) {
        raw.push([x, y]);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const norm = Math.max(1, maxX - minX, maxY - minY);
  const r = createRng(20272027);
  const out = [];
  for (let i = 0; i < targetCount; i++) {
    const pt = raw[Math.floor((i / targetCount) * raw.length)] || [cx, cy];
    out.push([
      (pt[0] - cx) / norm + (r() - 0.5) * 0.008,
      -(pt[1] - cy) / norm + (r() - 0.5) * 0.008,
      (r() - 0.5) * 0.07
    ]);
  }
  return out;
}

/**
 * 构建全 3D GPU 火焰、旋转打铁花、内发光烟花体积烟云与夜空 2027 雕塑系统
 */
export function createFireAndSkySystem(scene, plazaCenterZ = -78) {
  let rng = createRng(20270815);
  const glowTex = makeGlowDiscTexture();
  const smokeTex = makeVolumetricSmokeTexture();

  // =========================================================================
  // 1. 深邃夜空穹顶星海（2800 颗恒星 + 银河微光，第四幕夜空祝福无比纯净宏大！）
  // =========================================================================
  const starCount = 2800;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starRng = createRng(19991231);
  for (let i = 0; i < starCount; i++) {
    const theta = starRng() * Math.PI * 2;
    const phi = Math.acos(0.05 + starRng() * 0.95); // 上半球苍穹
    const R = 480 + starRng() * 140;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * R;
    starPos[i * 3 + 1] = Math.cos(phi) * R + 20;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * R - 130;

    const k = starRng();
    const b = 0.55 + starRng() * 0.95;
    if (k < 0.55) {
      starCol[i * 3] = 0.95 * b; starCol[i * 3 + 1] = 0.96 * b; starCol[i * 3 + 2] = 1.0 * b;
    } else if (k < 0.82) {
      starCol[i * 3] = 0.65 * b; starCol[i * 3 + 1] = 0.84 * b; starCol[i * 3 + 2] = 1.15 * b;
    } else {
      starCol[i * 3] = 1.15 * b; starCol[i * 3 + 1] = 0.92 * b; starCol[i * 3 + 2] = 0.62 * b;
    }
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMesh = new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 2.3,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  scene.add(starMesh);

  // 高空玉壶明月（“玉壶光转”）
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.24, 1.02) })
  );
  moonMesh.position.set(-145, 240, -520);
  scene.add(moonMesh);

  // =========================================================================
  // 2. 高容量 3 段曲率拖尾 GPU 火花池（14,000 颗同时在空 -> 42,000 段流光弧线！）
  //    经过精准 HDR 曝光标定：万千丝线纤毫毕现，绝不糊成白光！
  // =========================================================================
  const MAX_SPARKS = 14000;
  const linePositions = new Float32Array(MAX_SPARKS * 6 * 3);
  const lineColors = new Float32Array(MAX_SPARKS * 6 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
  lineGeo.setDrawRange(0, 0);

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sparkLines = new THREE.LineSegments(lineGeo, lineMat);
  sparkLines.frustumCulled = false;
  scene.add(sparkLines);

  // 火花锐利针尖头部点阵（精致小而刺亮，凸显丝滑拉丝瀑布！）
  const headPositions = new Float32Array(MAX_SPARKS * 3);
  const headColors = new Float32Array(MAX_SPARKS * 3);
  const headGeo = new THREE.BufferGeometry();
  headGeo.setAttribute('position', new THREE.BufferAttribute(headPositions, 3));
  headGeo.setAttribute('color', new THREE.BufferAttribute(headColors, 3));
  headGeo.setDrawRange(0, 0);

  const headMat = new THREE.PointsMaterial({
    size: 0.44,
    sizeAttenuation: true,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sparkHeads = new THREE.Points(headGeo, headMat);
  sparkHeads.frustumCulled = false;
  scene.add(sparkHeads);

  // 结构化紧凑 TypedArray 粒子物理存储（零 GC、极限帧率！）
  let activeCount = 0;
  const px = new Float32Array(MAX_SPARKS);
  const py = new Float32Array(MAX_SPARKS);
  const pz = new Float32Array(MAX_SPARKS);
  // 3 级延迟历史坐标用于拉出平滑抛物线长尾
  const h1x = new Float32Array(MAX_SPARKS);
  const h1y = new Float32Array(MAX_SPARKS);
  const h1z = new Float32Array(MAX_SPARKS);
  const h2x = new Float32Array(MAX_SPARKS);
  const h2y = new Float32Array(MAX_SPARKS);
  const h2z = new Float32Array(MAX_SPARKS);
  const h3x = new Float32Array(MAX_SPARKS);
  const h3y = new Float32Array(MAX_SPARKS);
  const h3z = new Float32Array(MAX_SPARKS);

  const vx = new Float32Array(MAX_SPARKS);
  const vy = new Float32Array(MAX_SPARKS);
  const vz = new Float32Array(MAX_SPARKS);
  const age = new Float32Array(MAX_SPARKS);
  const maxAge = new Float32Array(MAX_SPARKS);
  const dragArr = new Float32Array(MAX_SPARKS);
  const gravArr = new Float32Array(MAX_SPARKS);
  const baseR = new Float32Array(MAX_SPARKS);
  const baseG = new Float32Array(MAX_SPARKS);
  const baseB = new Float32Array(MAX_SPARKS);
  const endR = new Float32Array(MAX_SPARKS);
  const endG = new Float32Array(MAX_SPARKS);
  const endB = new Float32Array(MAX_SPARKS);
  const kindArr = new Uint8Array(MAX_SPARKS); // 0=打铁花(弹地), 1=烟花(含频闪), 2=旋涡火壶
  const strobeArr = new Float32Array(MAX_SPARKS);

  function spawnSpark(x, y, z, svx, svy, svz, life, drag, grav, cr0, cg0, cb0, cr1, cg1, cb1, kind, strobe) {
    if (activeCount >= MAX_SPARKS) return;
    const i = activeCount++;
    px[i] = h1x[i] = h2x[i] = h3x[i] = x;
    py[i] = h1y[i] = h2y[i] = h3y[i] = y;
    pz[i] = h1z[i] = h2z[i] = h3z[i] = z;
    vx[i] = svx; vy[i] = svy; vz[i] = svz;
    age[i] = 0; maxAge[i] = life;
    dragArr[i] = drag; gravArr[i] = grav;
    baseR[i] = cr0; baseG[i] = cg0; baseB[i] = cb0;
    endR[i] = cr1; endG[i] = cg1; endB[i] = cb1;
    kindArr[i] = kind;
    strobeArr[i] = strobe;
  }

  // =========================================================================
  // 3. 内发光 3D 体积烟雾系统（直接还原 BV1wMJv6WErL 烟花内部高亮烟云 & BV1dR4y1e7gs 橙红铁花烟！）
  // =========================================================================
  const MAX_SMOKE = 110;
  const smokePool = [];
  const smokeGeo = new THREE.PlaneGeometry(1, 1);

  function spawnSmokeCloud(x, y, z, radius, r, g, b, life = 3.6, riseVy = 2.5, opacity = 0.24) {
    if (smokePool.length >= MAX_SMOKE) {
      const oldest = smokePool.shift();
      scene.remove(oldest.mesh);
      oldest.mesh.material.dispose();
    }
    // 关键：使用 NormalBlending 呈现真实夜空被内部爆光照亮的半透明烟云（绝不过曝死白！）
    const mat = new THREE.MeshBasicMaterial({
      map: smokeTex,
      color: new THREE.Color(r, g, b),
      transparent: true,
      opacity: 0.0,
      blending: THREE.NormalBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(smokeGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(radius);
    scene.add(mesh);
    smokePool.push({
      mesh,
      vx: (rng() - 0.5) * 3.5,
      vy: riseVy + rng() * 1.8,
      vz: (rng() - 0.5) * 3.5,
      age: 0,
      maxAge: life,
      startRad: radius,
      endRad: radius * (1.7 + rng() * 0.45),
      baseOp: opacity,
      r, g, b,
      rotZ: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 0.35
    });
  }

  // 全局动态火光状态
  let fireGlowIntensity = 0;
  const fireGlowColor = new THREE.Color(1.0, 0.54, 0.14);
  let shockwaveImpulse = 0;
  let flashOverlayAlpha = 0;
  const flashOverlayColor = new THREE.Color(1.0, 0.78, 0.38);

  // =========================================================================
  // 4. 第二幕核心：1600°C 非遗“打铁花旋转飞舞”与遮天蔽日金雨瀑布 (BV1dR4y1e7gs)
  // =========================================================================
  function triggerDatiehuaWall(originX, originZ, power = 1.0, count = 1100) {
    fireGlowIntensity = Math.min(1.65, fireGlowIntensity + 0.85 * power);
    fireGlowColor.setRGB(1.0, 0.54, 0.12);

    // 底部背光橙红热烟（NormalBlending，柔和衬托黑剪影与金雨层次！）
    for (let k = 0; k < 4; k++) {
      spawnSmokeCloud(
        originX + (rng() - 0.5) * 14,
        6 + rng() * 14,
        originZ + (rng() - 0.5) * 10,
        15 + rng() * 11,
        0.58, 0.22, 0.05,
        2.8 + rng() * 1.2,
        3.8,
        0.22
      );
    }

    for (let i = 0; i < count; i++) {
      const az = rng() * Math.PI * 2;
      const spread = Math.pow(rng(), 0.55) * 1.24;
      const spd = (24 + rng() * 34) * power * (0.64 + 0.36 * (1 - spread / 1.4));
      const svx = Math.sin(spread) * Math.cos(az) * spd * 1.08;
      const svy = Math.cos(spread) * spd * 1.22 + 9.0 * power;
      const svz = Math.sin(spread) * Math.sin(az) * spd * 1.08;

      spawnSpark(
        originX + (rng() - 0.5) * 1.8,
        2.4 + rng() * 1.2,
        originZ + (rng() - 0.5) * 1.8,
        svx, svy, svz,
        1.95 + rng() * 1.75,
        0.985,
        20.5,
        1.25, 0.88, 0.34, // 标定后的 1600°C 熔金白热 -> 根根分明！
        0.72, 0.14, 0.015, // 冷却为炽烈赤橙红
        0,
        rng() > 0.65 ? (22 + rng() * 28) : 0
      );
    }
  }

  /**
   * 持续旋转飞舞的非遗火壶 / 旋风打铁花（t ∈ [15.2, 26.8] 甩出旋转金环！）
   */
  function emitRotatingFireWheel(t, dt) {
    if (t < 15.2 || t > 26.8) return;
    const ramp = Math.min(1, (t - 15.2) / 1.0) * Math.min(1, (26.8 - t) / 1.2);
    fireGlowIntensity = Math.max(fireGlowIntensity, 0.72 * ramp);

    const emitters = [
      { cx: 0, cy: 3.4, cz: plazaCenterZ, rad: 4.5, omega: 7.4, dir: 1 },
      { cx: -21, cy: 2.8, cz: plazaCenterZ - 6, rad: 3.4, omega: -6.5, dir: -1 },
      { cx: 21, cy: 2.8, cz: plazaCenterZ - 6, rad: 3.4, omega: 6.5, dir: 1 }
    ];

    const perEmitter = Math.round(24 * ramp * (dt * 30));
    for (const em of emitters) {
      const ang = t * em.omega;
      const ex = em.cx + Math.cos(ang) * em.rad;
      const ez = em.cz + Math.sin(ang) * em.rad;
      const ey = em.cy + Math.sin(ang * 2.0) * 1.1;

      const tx = -Math.sin(ang) * em.dir;
      const tz = Math.cos(ang) * em.dir;

      for (let k = 0; k < perEmitter; k++) {
        const outSpd = 15 + rng() * 22;
        const upSpd = 6 + rng() * 19;
        spawnSpark(
          ex + (rng() - 0.5) * 0.6,
          ey + (rng() - 0.5) * 0.6,
          ez + (rng() - 0.5) * 0.6,
          tx * outSpd + (rng() - 0.5) * 8,
          upSpd,
          tz * outSpd + (rng() - 0.5) * 8,
          1.35 + rng() * 1.2,
          0.978,
          17.5,
          1.22, 0.84, 0.28,
          0.68, 0.14, 0.015,
          2,
          rng() > 0.7 ? 32 : 0
        );
      }
    }
  }

  // =========================================================================
  // 5. 第三幕核心：FPV 穿越机“炸机视角”多色高空烟花与内发光体积烟云 (BV1wMJv6WErL)
  // =========================================================================
  function triggerFpvFirework(cx, cy, cz, style = 'cobalt_willow', scale = 1.0, cameraPos = null) {
    const dist = cameraPos ? Math.hypot(cx - cameraPos.x, cy - cameraPos.y, cz - cameraPos.z) : 999;
    const isNear = dist < 78;

    if (isNear) {
      const closeness = Math.max(0, 1 - dist / 78);
      shockwaveImpulse = Math.min(1.4, shockwaveImpulse + closeness * 1.05 * scale);
      flashOverlayAlpha = Math.min(0.22, flashOverlayAlpha + closeness * 0.16 * scale);
    }

    // 1. 烟花爆心内发光体积烟云（NormalBlending：电光钴紫蓝 / 银青 / 绯红 / 炽金！）
    const smokeCol = style === 'cobalt_willow' ? [0.22, 0.34, 0.98]
      : style === 'multihue_cluster' ? [0.35, 0.52, 0.78]
      : style === 'rgb_ember_field' ? [0.58, 0.25, 0.42]
      : [0.85, 0.45, 0.12];

    if (isNear) {
      flashOverlayColor.setRGB(smokeCol[0], smokeCol[1], smokeCol[2]);
    }

    const puffCount = style === 'golden_crash_climax' ? 10 : 8;
    for (let k = 0; k < puffCount; k++) {
      const rOff = (rng() * 13) * scale;
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(rng() * 2 - 1);
      spawnSmokeCloud(
        cx + Math.sin(ph) * Math.cos(th) * rOff,
        cy + Math.cos(ph) * rOff,
        cz + Math.sin(ph) * Math.sin(th) * rOff,
        (14 + rng() * 14) * scale,
        smokeCol[0], smokeCol[1], smokeCol[2],
        3.2 + rng() * 1.6,
        1.2,
        style === 'cobalt_willow' ? 0.30 : 0.24
      );
    }

    // 2. 高对比度多色 3D 烟花流光轨迹（纯黑夜空衬出璀璨电蓝、霓虹彩暴与熔金！）
    const count = Math.round((style === 'golden_crash_climax' ? 1350
      : style === 'cobalt_willow' ? 1150
      : style === 'multihue_cluster' ? 1200 : 900) * scale);

    for (let i = 0; i < count; i++) {
      const u = rng() * 2 - 1;
      const phi = rng() * Math.PI * 2;
      const rr = Math.sqrt(Math.max(0, 1 - u * u));
      const dx = rr * Math.cos(phi);
      const dy = u;
      const dz = rr * Math.sin(phi);

      let spd = (32 + rng() * 26) * scale;
      let drag = 0.968;
      let grav = 10.5;
      let life = 2.3 + rng() * 1.5;
      let c0 = [1.28, 0.95, 0.42], c1 = [0.78, 0.22, 0.04];
      let strobe = rng() > 0.72 ? (28 + rng() * 24) : 0;

      if (style === 'cobalt_willow') {
        spd = (22 + Math.pow(rng(), 0.45) * 38) * scale;
        drag = 0.974;
        grav = 13.5;
        life = 2.8 + rng() * 1.5;
        if (i % 4 === 0) {
          c0 = [1.15, 1.25, 1.45]; c1 = [0.16, 0.38, 1.05];
        } else {
          c0 = [0.62, 0.88, 1.45]; c1 = [0.12, 0.22, 0.95];
        }
      } else if (style === 'multihue_cluster') {
        const palette = [
          [[1.25, 1.32, 1.42], [0.35, 0.55, 0.88]], // 闪银白
          [[0.18, 1.28, 1.35], [0.05, 0.58, 0.95]], // 电光青
          [[0.22, 1.32, 0.45], [0.06, 0.65, 0.16]], // 翡翠绿
          [[1.38, 0.22, 0.35], [0.85, 0.06, 0.12]], // 绯红
          [[1.38, 1.15, 0.22], [0.92, 0.48, 0.06]]  // 灿黄
        ];
        const pick = palette[i % palette.length];
        c0 = pick[0]; c1 = pick[1];
        spd = (18 + rng() * 44) * scale;
        drag = 0.964;
        grav = 8.8;
        strobe = rng() > 0.42 ? (35 + rng() * 25) : 0;
      } else if (style === 'rgb_ember_field') {
        const rgb = [
          [[1.35, 0.18, 0.20], [0.72, 0.05, 0.08]],
          [[0.18, 1.28, 0.42], [0.06, 0.60, 0.16]],
          [[0.22, 0.65, 1.40], [0.08, 0.25, 0.88]]
        ][i % 3];
        c0 = rgb[0]; c1 = rgb[1];
        spd = (28 + rng() * 34) * scale;
        drag = 0.962;
        grav = 7.2;
        life = 2.6 + rng() * 1.4;
      } else if (style === 'golden_crash_climax') {
        const isInner = i < count * 0.32;
        spd = (isInner ? (16 + rng() * 20) : (32 + rng() * 36)) * scale;
        drag = 0.972;
        grav = 12.8;
        life = 3.0 + rng() * 1.6;
        if (isInner) {
          c0 = [1.40, 0.28, 0.22]; c1 = [0.92, 0.08, 0.10];
        } else {
          c0 = [1.38, 1.05, 0.44]; c1 = [0.88, 0.26, 0.04];
        }
        strobe = rng() > 0.45 ? 38 : 0;
      } else {
        const isJade = style === 'jade_peony';
        c0 = isJade ? [0.45, 1.25, 1.35] : [1.32, 0.98, 0.38];
        c1 = isJade ? [0.10, 0.52, 0.85] : [0.78, 0.22, 0.04];
        spd = (22 + rng() * 24) * scale;
        drag = 0.972;
        grav = 11.5;
        life = 2.8 + rng() * 1.4;
      }

      spawnSpark(
        cx, cy, cz,
        dx * spd, dy * spd, dz * spd,
        life, drag, grav,
        c0[0], c0[1], c0[2],
        c1[0], c1[1], c1[2],
        1, strobe
      );
    }
  }

  // =========================================================================
  // 6. 第四幕夜空 3D 粒子雕塑 “2027” + 环绕流光星环（致敬电子圣诞树粒子凝聚！）
  // =========================================================================
  const SCULPT_COUNT = 2900;
  const sculptPts = sampleTextPoints('2027', 2300, 'bold 142px "Georgia", "Palatino Linotype", serif');
  const scPos = new Float32Array(SCULPT_COUNT * 3);
  const scCol = new Float32Array(SCULPT_COUNT * 3);
  const scBase = new Float32Array(SCULPT_COUNT * 3);
  const scScatter = new Float32Array(SCULPT_COUNT * 3);
  const scPhase = new Float32Array(SCULPT_COUNT);
  const scRng = createRng(20279999);

  // 2027 雕塑悬停于高空星海正前方 (0, 214, -305)
  const SCULPT_CX = 0;
  const SCULPT_CY = 214;
  const SCULPT_CZ = -305;

  for (let i = 0; i < SCULPT_COUNT; i++) {
    scPhase[i] = scRng() * Math.PI * 2;
    if (i < sculptPts.length) {
      const pt = sculptPts[i];
      scBase[i * 3] = pt[0] * 74;
      scBase[i * 3 + 1] = pt[1] * 74;
      scBase[i * 3 + 2] = pt[2] * 74;
      const pick = i % 5;
      if (pick === 0) { scCol[i * 3] = 1.12; scCol[i * 3 + 1] = 1.05; scCol[i * 3 + 2] = 0.78; }
      else if (pick === 1) { scCol[i * 3] = 0.35; scCol[i * 3 + 1] = 0.98; scCol[i * 3 + 2] = 1.12; }
      else { scCol[i * 3] = 1.15; scCol[i * 3 + 1] = 0.76; scCol[i * 3 + 2] = 0.22; }
    } else {
      // 双螺旋流光锦带
      const k = i - sculptPts.length;
      const frac = k / (SCULPT_COUNT - sculptPts.length);
      const ang = frac * Math.PI * 4 + (k % 2) * Math.PI;
      scBase[i * 3] = Math.cos(ang) * 48;
      scBase[i * 3 + 1] = Math.sin(ang) * 16;
      scBase[i * 3 + 2] = Math.sin(ang) * 20;
      scCol[i * 3] = k % 2 === 0 ? 1.02 : 0.32;
      scCol[i * 3 + 1] = k % 2 === 0 ? 0.65 : 0.95;
      scCol[i * 3 + 2] = k % 2 === 0 ? 0.16 : 1.08;
    }

    // 汇聚前的漫天星尘起始位置
    const th = scRng() * Math.PI * 2;
    const rad = 65 + scRng() * 145;
    scScatter[i * 3] = Math.cos(th) * rad;
    scScatter[i * 3 + 1] = (scRng() - 0.5) * 95;
    scScatter[i * 3 + 2] = Math.sin(th) * rad;
  }

  const scGeo = new THREE.BufferGeometry();
  scGeo.setAttribute('position', new THREE.BufferAttribute(scPos, 3));
  scGeo.setAttribute('color', new THREE.BufferAttribute(scCol, 3));
  const scMat = new THREE.PointsMaterial({
    size: 1.12,
    sizeAttenuation: true,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.NormalBlending,
    depthWrite: false
  });
  const sculptPoints = new THREE.Points(scGeo, scMat);
  sculptPoints.frustumCulled = false;
  scene.add(sculptPoints);

  function updateSculpt2027(t, isPortrait) {
    if (t < 46.2) {
      scMat.opacity = 0;
      sculptPoints.visible = false;
      return;
    }
    sculptPoints.visible = true;
    const localT = t - 46.5;
    const fade = Math.max(0, Math.min(1, (t - 46.2) / 1.1));
    const form = 1 - Math.pow(1 - Math.max(0, Math.min(1, localT / 1.6)), 3);
    scMat.opacity = fade * 0.94;

    const scaleM = isPortrait ? 0.66 : 0.94;
    const yLift = isPortrait ? 221 : 216;
    const yaw = Math.sin(Math.max(0, localT) * 0.45) * 0.12;
    const cY = Math.cos(yaw), sY = Math.sin(yaw);

    for (let i = 0; i < SCULPT_COUNT; i++) {
      let bx = scBase[i * 3] * scaleM;
      let by = scBase[i * 3 + 1] * scaleM;
      let bz = scBase[i * 3 + 2] * scaleM;
      // 外围星环缓慢自转
      if (i >= sculptPts.length) {
        const spin = localT * 0.65;
        const cs = Math.cos(spin), ss = Math.sin(spin);
        const rx = bx * cs - bz * ss;
        const rz = bx * ss + bz * cs;
        bx = rx; bz = rz;
      }
      const tx = SCULPT_CX + bx * cY - bz * sY;
      const ty = yLift + by + Math.sin(t * 2.2 + scPhase[i]) * 0.55;
      const tz = SCULPT_CZ + bx * sY + bz * cY;

      const sx = SCULPT_CX + scScatter[i * 3];
      const sy = yLift + scScatter[i * 3 + 1];
      const sz = SCULPT_CZ + scScatter[i * 3 + 2];

      scPos[i * 3] = sx + (tx - sx) * form;
      scPos[i * 3 + 1] = sy + (ty - sy) * form;
      scPos[i * 3 + 2] = sz + (tz - sz) * form;
    }
    scGeo.attributes.position.needsUpdate = true;
  }

  // =========================================================================
  // 7. 物理步进与顶点缓冲同步（30FPS / 60FPS 完全帧率无关！）
  // =========================================================================
  function reset() {
    rng = createRng(20270815);
    activeCount = 0;
    lineGeo.setDrawRange(0, 0);
    headGeo.setDrawRange(0, 0);
    for (const s of smokePool) {
      scene.remove(s.mesh);
      s.mesh.material.dispose();
    }
    smokePool.length = 0;
    fireGlowIntensity = 0;
    shockwaveImpulse = 0;
    flashOverlayAlpha = 0;
  }

  function step(t, dt, camera, isPortrait) {
    // 1. 持续旋转火壶与打铁花飞轮
    emitRotatingFireWheel(t, dt);

    // 衰减全局动态光效与镜头冲击
    fireGlowIntensity = Math.max(0, fireGlowIntensity - dt * 0.85);
    shockwaveImpulse = Math.max(0, shockwaveImpulse - dt * 2.4);
    flashOverlayAlpha = Math.max(0, flashOverlayAlpha - dt * 1.45);

    // 2. 更新所有 3D 火花物理 + 3 段曲率拖尾 + 地面/水面弹跳
    const step60 = dt * 60;
    let outIdx = 0;
    for (let i = 0; i < activeCount; i++) {
      age[i] += dt;
      if (age[i] >= maxAge[i]) continue;

      // 保存 3 级轨迹
      h3x[i] = h2x[i]; h3y[i] = h2y[i]; h3z[i] = h2z[i];
      h2x[i] = h1x[i]; h2y[i] = h1y[i]; h2z[i] = h1z[i];
      h1x[i] = px[i];  h1y[i] = py[i];  h1z[i] = pz[i];

      const d = Math.pow(dragArr[i], step60);
      vx[i] *= d;
      vy[i] = vy[i] * d - gravArr[i] * dt;
      vz[i] *= d;

      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      pz[i] += vz[i] * dt;

      // 打铁花落到石台/水面瞬间真实溅射弹跳（BV1dR4y1e7gs 地面火星弹跳！）
      if (py[i] <= 0.45 && (kindArr[i] === 0 || kindArr[i] === 2)) {
        py[i] = 0.48;
        vy[i] = Math.abs(vy[i]) * 0.34 + 1.5;
        vx[i] *= 0.62;
        vz[i] *= 0.62;
        age[i] = Math.max(age[i], maxAge[i] - 0.38);
      }

      // 原地紧缩活粒子数组
      if (outIdx !== i) {
        px[outIdx] = px[i]; py[outIdx] = py[i]; pz[outIdx] = pz[i];
        h1x[outIdx] = h1x[i]; h1y[outIdx] = h1y[i]; h1z[outIdx] = h1z[i];
        h2x[outIdx] = h2x[i]; h2y[outIdx] = h2y[i]; h2z[outIdx] = h2z[i];
        h3x[outIdx] = h3x[i]; h3y[outIdx] = h3y[i]; h3z[outIdx] = h3z[i];
        vx[outIdx] = vx[i]; vy[outIdx] = vy[i]; vz[outIdx] = vz[i];
        age[outIdx] = age[i]; maxAge[outIdx] = maxAge[i];
        dragArr[outIdx] = dragArr[i]; gravArr[outIdx] = gravArr[i];
        baseR[outIdx] = baseR[i]; baseG[outIdx] = baseG[i]; baseB[outIdx] = baseB[i];
        endR[outIdx] = endR[i]; endG[outIdx] = endG[i]; endB[outIdx] = endB[i];
        kindArr[outIdx] = kindArr[i]; strobeArr[outIdx] = strobeArr[i];
      }

      const frac = age[outIdx] / maxAge[outIdx];
      const lifeFade = Math.pow(1.0 - frac, 0.85);
      let flick = 1.0;
      if (strobeArr[outIdx] > 0 && frac > 0.35) {
        flick = Math.sin(t * strobeArr[outIdx] + outIdx) > 0.05 ? 1.18 : 0.14;
      }

      const r = (baseR[outIdx] + (endR[outIdx] - baseR[outIdx]) * frac) * lifeFade * flick;
      const g = (baseG[outIdx] + (endG[outIdx] - baseG[outIdx]) * frac) * lifeFade * flick;
      const b = (baseB[outIdx] + (endB[outIdx] - baseB[outIdx]) * frac) * lifeFade * flick;

      // 拉长末端轨迹让快门拉丝更具瀑布感
      const tailStretch = kindArr[outIdx] === 0 ? 1.55 : 1.35;
      const t3x = px[outIdx] + (h3x[outIdx] - px[outIdx]) * tailStretch;
      const t3y = py[outIdx] + (h3y[outIdx] - py[outIdx]) * tailStretch;
      const t3z = pz[outIdx] + (h3z[outIdx] - pz[outIdx]) * tailStretch;

      const baseV = outIdx * 18;
      // 段 1: head -> h1
      linePositions[baseV] = px[outIdx]; linePositions[baseV + 1] = py[outIdx]; linePositions[baseV + 2] = pz[outIdx];
      linePositions[baseV + 3] = h1x[outIdx]; linePositions[baseV + 4] = h1y[outIdx]; linePositions[baseV + 5] = h1z[outIdx];
      // 段 2: h1 -> h2
      linePositions[baseV + 6] = h1x[outIdx]; linePositions[baseV + 7] = h1y[outIdx]; linePositions[baseV + 8] = h1z[outIdx];
      linePositions[baseV + 9] = h2x[outIdx]; linePositions[baseV + 10] = h2y[outIdx]; linePositions[baseV + 11] = h2z[outIdx];
      // 段 3: h2 -> t3
      linePositions[baseV + 12] = h2x[outIdx]; linePositions[baseV + 13] = h2y[outIdx]; linePositions[baseV + 14] = h2z[outIdx];
      linePositions[baseV + 15] = t3x; linePositions[baseV + 16] = t3y; linePositions[baseV + 17] = t3z;

      // 渐变尾焰亮度（头炽白 -> 中段熔金 -> 尾端渐隐）
      lineColors[baseV] = r * 1.1; lineColors[baseV + 1] = g * 1.1; lineColors[baseV + 2] = b * 1.1;
      lineColors[baseV + 3] = r * 0.85; lineColors[baseV + 4] = g * 0.82; lineColors[baseV + 5] = b * 0.78;
      lineColors[baseV + 6] = r * 0.85; lineColors[baseV + 7] = g * 0.82; lineColors[baseV + 8] = b * 0.78;
      lineColors[baseV + 9] = r * 0.48; lineColors[baseV + 10] = g * 0.42; lineColors[baseV + 11] = b * 0.36;
      lineColors[baseV + 12] = r * 0.48; lineColors[baseV + 13] = g * 0.42; lineColors[baseV + 14] = b * 0.36;
      lineColors[baseV + 15] = r * 0.08; lineColors[baseV + 16] = g * 0.06; lineColors[baseV + 17] = b * 0.04;

      // 头部白炽微粒
      const hV = outIdx * 3;
      headPositions[hV] = px[outIdx]; headPositions[hV + 1] = py[outIdx]; headPositions[hV + 2] = pz[outIdx];
      headColors[hV] = r * 0.9; headColors[hV + 1] = g * 0.9; headColors[hV + 2] = b * 0.9;

      outIdx++;
    }
    activeCount = outIdx;
    lineGeo.setDrawRange(0, activeCount * 6);
    lineGeo.attributes.position.needsUpdate = true;
    lineGeo.attributes.color.needsUpdate = true;
    headGeo.setDrawRange(0, activeCount);
    headGeo.attributes.position.needsUpdate = true;
    headGeo.attributes.color.needsUpdate = true;

    // 3. 更新体积内发光烟云（面向无人机摄像机 + 计算穿烟近镜朦胧辉光！）
    let smokeProximity = 0;
    for (let i = smokePool.length - 1; i >= 0; i--) {
      const s = smokePool[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        scene.remove(s.mesh);
        s.mesh.material.dispose();
        smokePool.splice(i, 1);
        continue;
      }
      const p = s.age / s.maxAge;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      const rad = s.startRad + (s.endRad - s.startRad) * (1 - Math.pow(1 - p, 2));
      s.mesh.scale.setScalar(rad);
      s.mesh.quaternion.copy(camera.quaternion);
      s.rotZ += s.rotSpeed * dt;
      s.mesh.rotateZ(s.rotZ);

      const env = Math.min(1, p / 0.12) * Math.pow(1 - p, 1.35);
      // 烟云由炽热内发光渐暗为余烬烟雾
      const cool = Math.max(0.28, 1.0 - p * 0.72);
      s.mesh.material.color.setRGB(s.r * cool, s.g * cool, s.b * cool);
      s.mesh.material.opacity = s.baseOp * env;

      // 无人机穿越烟团核心时的极柔和近镜辉光（克制上限 0.16，保留锐利烟花轨迹！）
      const dCam = s.mesh.position.distanceTo(camera.position);
      if (dCam < rad * 0.85) {
        smokeProximity = Math.min(0.16, smokeProximity + (1 - dCam / (rad * 0.85)) * env * 0.14);
      }
    }

    // 4. 更新第四幕夜空 2027 粒子雕塑
    updateSculpt2027(t, isPortrait);

    return {
      fireGlowIntensity,
      fireGlowColor,
      shockwaveImpulse,
      flashOverlayAlpha: Math.min(0.24, flashOverlayAlpha + smokeProximity),
      flashOverlayColor
    };
  }

  return {
    reset,
    step,
    triggerDatiehuaWall,
    triggerFpvFirework
  };
}
