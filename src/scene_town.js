import * as THREE from 'three';

export function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 雕花木格窗暖烛光纹理
 */
function makeLatticeWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#120806';
  ctx.fillRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  g.addColorStop(0, '#fff2c2');
  g.addColorStop(0.45, '#f59e2d');
  g.addColorStop(0.85, '#9a310a');
  g.addColorStop(1, '#1e0904');
  ctx.fillStyle = g;
  ctx.fillRect(22, 22, 212, 212);

  ctx.strokeStyle = '#160906';
  ctx.lineWidth = 11;
  ctx.strokeRect(22, 22, 212, 212);

  ctx.lineWidth = 5;
  for (let i = 1; i <= 3; i++) {
    const p = 22 + (212 * i) / 4;
    ctx.beginPath(); ctx.moveTo(p, 22); ctx.lineTo(p, 234); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, p); ctx.lineTo(234, p); ctx.stroke();
  }
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 56); ctx.lineTo(200, 128); ctx.lineTo(128, 200); ctx.lineTo(56, 128);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 真实非遗竹骨绸缎宫灯纹理（上下黑金木盖 + 纵向竹骨棱线 + 内部暖烛芯！）
 */
function makeSilkLanternTexture(isGold = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  if (isGold) {
    bg.addColorStop(0.0, '#1c0b05');
    bg.addColorStop(0.11, '#7c360c');
    bg.addColorStop(0.32, '#e89324');
    bg.addColorStop(0.50, '#ffdf88');
    bg.addColorStop(0.68, '#e89324');
    bg.addColorStop(0.89, '#7c360c');
    bg.addColorStop(1.0, '#1c0b05');
  } else {
    bg.addColorStop(0.0, '#180505');
    bg.addColorStop(0.11, '#5e0b0c');
    bg.addColorStop(0.32, '#c82018');
    bg.addColorStop(0.50, '#ff8e42');
    bg.addColorStop(0.68, '#c82018');
    bg.addColorStop(0.89, '#5e0b0c');
    bg.addColorStop(1.0, '#180505');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 竹骨纵筋暗纹
  ctx.strokeStyle = isGold ? 'rgba(65, 22, 4, 0.45)' : 'rgba(42, 4, 4, 0.48)';
  ctx.lineWidth = 3;
  for (let x = 0; x < 256; x += 22) {
    ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, 232); ctx.stroke();
  }
  // 细金腰带回纹
  ctx.strokeStyle = 'rgba(255, 215, 110, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(256, 32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 224); ctx.lineTo(256, 224); ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 精致非遗鱼灯彩绘绸缎纹理（锦鲤鳞纹、竹骨、暖烛亮腹）
 */
function makeKoiSilkTexture(primaryHex, glowHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, '#3a0808');
  g.addColorStop(0.28, primaryHex);
  g.addColorStop(0.55, glowHex);
  g.addColorStop(0.82, primaryHex);
  g.addColorStop(1.0, '#2a0606');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // 鱼灯竹骨横弧与金鳞纹
  ctx.strokeStyle = 'rgba(38, 8, 4, 0.45)';
  ctx.lineWidth = 2.5;
  for (let x = 16; x < 256; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 226, 140, 0.35)';
  ctx.lineWidth = 1.6;
  for (let y = 20; y < 110; y += 22) {
    for (let x = 10; x < 246; x += 24) {
      ctx.beginPath(); ctx.arc(x, y, 10, -Math.PI * 0.4, Math.PI * 0.4); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 半透明渐隐薄纱鱼尾纹理（边缘柔和羽化为透明，绝无生硬纸片感！）
 */
function makeSilkFinTexture(hex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 64, 128, 64);
  g.addColorStop(0.0, hex);
  g.addColorStop(0.55, 'rgba(255, 195, 95, 0.55)');
  g.addColorStop(1.0, 'rgba(255, 120, 40, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255, 240, 190, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.quadraticCurveTo(64, 18 + i * 13, 124, 6 + i * 16);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 朱红书法竖幅灯幡纹理
 */
function makeBannerTexture(chars) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#5a080d');
  bg.addColorStop(0.5, '#8a1219');
  bg.addColorStop(1, '#44060a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 512);

  ctx.strokeStyle = '#e5ae42';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 12, 108, 488);

  ctx.fillStyle = '#fde69a';
  ctx.font = 'bold 54px "STXingkai", "STKaiti", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = 410 / Math.max(1, chars.length);
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], 64, 72 + i * step + step * 0.35);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 写实深墨镜面夜运河着色器（横向拉伸破碎高光波纹，彻底告别圆形波点！）
 */
function createCanalWater() {
  const geo = new THREE.PlaneGeometry(540, 740, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFirePos: { value: new THREE.Vector3(0, 14, -78) },
      uFireIntensity: { value: 0 },
      uFireColor: { value: new THREE.Color(1.0, 0.50, 0.12) },
      uCameraPos: { value: new THREE.Vector3() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uFirePos;
      uniform float uFireIntensity;
      uniform vec3 uFireColor;
      uniform vec3 uCameraPos;
      varying vec3 vWorldPos;

      // 各向异性细密水波（沿视线拉出修长细碎的金色倒影条纹）
      float ripple(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.y * 2.8 + sin(p.x * 0.45) * 1.4 - t * 2.2) * 0.45;
        w += sin(p.y * 5.6 - p.x * 0.65 + t * 3.1) * 0.30;
        w += sin(p.y * 11.5 + p.x * 1.15 - t * 4.4) * 0.16;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float r0 = ripple(p, uTime);
        float rx = ripple(p + vec2(0.25, 0.0), uTime) - r0;
        float rz = ripple(p + vec2(0.0, 0.18), uTime) - r0;
        vec3 N = normalize(vec3(-rx * 0.14, 1.0, -rz * 0.32));

        vec3 V = normalize(uCameraPos - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);

        // 深墨黑镜面运河基色
        vec3 col = mix(vec3(0.005, 0.008, 0.015), vec3(0.022, 0.028, 0.048), fresnel);

        // 1. 两侧古街建筑与红金宫灯的沿岸倒影（仅集中于河岸两侧，河心保持深邃暗镜质感！）
        float townBand = smoothstep(-42.0, -14.0, p.y) * smoothstep(126.0, 96.0, p.y);
        float bankMask = exp(-pow((abs(p.x) - 16.5) / 5.2, 2.0));
        float streak = pow(max(0.0, 0.5 + 0.5 * sin(p.y * 5.2 + N.z * 16.0 - uTime * 3.8)), 5.0);
        float hueMix = 0.5 + 0.5 * sin(p.y * 0.42 + p.x * 0.2);
        vec3 reflCol = mix(vec3(0.85, 0.14, 0.03), vec3(1.0, 0.56, 0.12), hueMix);
        col += reflCol * townBand * bankMask * (0.22 + 0.95 * streak);

        // 河心微弱灯串纵影
        float midShimmer = exp(-pow(p.x / 12.0, 2.0)) * townBand * streak * 0.14;
        col += vec3(0.95, 0.45, 0.12) * midShimmer;

        // 2. 拱桥倒影暖辉
        float bridgeGlow = exp(-pow((p.y - 42.0) / 5.5, 2.0)) * exp(-pow(p.x / 17.0, 2.0));
        col += vec3(0.88, 0.36, 0.08) * bridgeGlow * (0.16 + 0.55 * streak);

        // 3. 打铁花水上广场的炽烈熔金水波高光（与上方 1600°C 铁花瀑布实时联动！）
        vec3 L = uFirePos - vWorldPos;
        float dist = length(L);
        vec3 Ldir = L / max(dist, 0.001);
        vec3 H = normalize(Ldir + V);
        float spec = pow(max(dot(N, H), 0.0), 36.0);
        float atten = 1.0 / (1.0 + dist * dist * 0.0008);
        col += uFireColor * clamp(uFireIntensity, 0.0, 1.5) * atten * (0.18 + 2.2 * spec);

        // 远距柔和黑夜雾化
        float fogDist = length(vWorldPos - uCameraPos);
        float fog = 1.0 - exp(-pow(fogDist * 0.0030, 2.0));
        col = mix(col, vec3(0.006, 0.008, 0.015), clamp(fog, 0.0, 0.95));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: true
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, -140);
  return { mesh, material: mat };
}

/**
 * 唐宋飞檐多檐楼阁（暖格窗 + 暗瓦飞檐 + 红柱回廊）
 */
function buildAncientBuilding(width, height, depth, windowMat, darkWoodMat, roofMat, redPillarMat, tiers = 2) {
  const g = new THREE.Group();
  const baseH = height * 0.48;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, baseH, depth), windowMat);
  body.position.y = baseH * 0.5;
  g.add(body);

  const colGeo = new THREE.CylinderGeometry(0.28, 0.32, baseH, 6);
  for (const cx of [-width * 0.48, width * 0.48]) {
    for (const cz of [-depth * 0.48, depth * 0.48]) {
      const col = new THREE.Mesh(colGeo, redPillarMat);
      col.position.set(cx, baseH * 0.5, cz);
      g.add(col);
    }
  }

  const eave1 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.88, 2.6, 4), roofMat);
  eave1.rotation.y = Math.PI / 4;
  eave1.scale.set(width / Math.max(width, depth) * 1.1, 1, depth / Math.max(width, depth) * 1.1);
  eave1.position.y = baseH + 1.1;
  g.add(eave1);

  if (tiers >= 2) {
    const h2 = height * 0.38;
    const body2 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, h2, depth * 0.82), windowMat);
    body2.position.y = baseH + 1.2 + h2 * 0.5;
    g.add(body2);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.9, depth * 0.94), darkWoodMat);
    rail.position.y = baseH + 1.5;
    g.add(rail);

    const eave2 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.80, 3.6, 4), roofMat);
    eave2.rotation.y = Math.PI / 4;
    eave2.scale.set(width / Math.max(width, depth) * 1.06, 1, depth / Math.max(width, depth) * 1.06);
    eave2.position.y = baseH + 1.2 + h2 + 1.65;
    g.add(eave2);
  }

  if (tiers >= 3) {
    const h3 = height * 0.26;
    const base3 = baseH + 1.2 + height * 0.38 + 2.1;
    const body3 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, h3, depth * 0.58), windowMat);
    body3.position.y = base3 + h3 * 0.5;
    g.add(body3);

    const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.58, 4.4, 4), roofMat);
    spireRoof.rotation.y = Math.PI / 4;
    spireRoof.position.y = base3 + h3 + 2.0;
    g.add(spireRoof);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.22, 0.82, 0.22) })
    );
    finial.position.y = base3 + h3 + 4.35;
    g.add(finial);
  }
  return g;
}

/**
 * 三孔白石拱桥（挂红绸竹骨宫灯）
 */
function buildStoneArchBridge(stoneMat, redLanternMat) {
  const g = new THREE.Group();
  g.position.set(0, 0, 42);
  const segs = 28, span = 40;
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs, u1 = (i + 1) / segs;
    const xm = ((u0 + u1) * 0.5 - 0.5) * span;
    const archY = 2.6 + Math.sin(((u0 + u1) * 0.5) * Math.PI) * 4.4;
    const slope = Math.cos(((u0 + u1) * 0.5) * Math.PI) * (4.4 * Math.PI / span);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(span / segs + 0.35, 1.15, 6.2), stoneMat);
    deck.position.set(xm, archY, 0);
    deck.rotation.z = Math.atan(slope);
    g.add(deck);

    for (const side of [-2.85, 2.85]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(span / segs + 0.1, 1.05, 0.35), stoneMat);
      para.position.set(xm, archY + 0.95, side);
      para.rotation.z = Math.atan(slope);
      g.add(para);
    }
    if (i % 4 === 2) {
      for (const side of [-2.85, 2.85]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.75, 0.42), stoneMat);
        post.position.set(xm, archY + 1.35, side);
        g.add(post);

        const lant = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), redLanternMat);
        lant.scale.set(1.0, 1.28, 1.0);
        lant.position.set(xm, archY + 2.45, side);
        g.add(lant);
      }
    }
  }
  for (const px of [-14.5, -5.8, 5.8, 14.5]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.7, 6.8, 6.8), stoneMat);
    pier.position.set(px, 2.2, 0);
    g.add(pier);
  }
  return g;
}

/**
 * 写实古风木造雕窗画舫花船（暗木船身 + 拱形雕窗暖灯船舱 + 船头小红灯笼）
 */
function buildHuafangBoat(darkWoodMat, windowMat, redLanternMat) {
  const g = new THREE.Group();

  // 修长暗木尖首画舫船体
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 5.6), darkWoodMat);
  hull.position.y = 0.22;
  g.add(hull);

  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1, 4), darkWoodMat);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.scale.set(1.0, 0.35, 1.0);
  prow.position.set(0, 0.32, 3.6);
  g.add(prow);

  // 发光木格窗小船舱
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.25, 3.0), windowMat);
  cabin.position.set(0, 1.05, -0.15);
  g.add(cabin);

  // 深色曲拱乌篷船顶
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 3.5), darkWoodMat);
  roof.position.set(0, 1.75, -0.15);
  g.add(roof);

  // 船头灯杆与小红宫灯
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 5), darkWoodMat);
  pole.position.set(0, 1.25, 2.6);
  g.add(pole);

  const bowLant = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), redLanternMat);
  bowLant.scale.set(1.0, 1.28, 1.0);
  bowLant.position.set(0, 1.85, 2.85);
  g.add(bowLant);

  return g;
}

/**
 * 精致非遗彩绘绸缎鱼灯（带竹骨锦鳞纹理 + 柔和羽化透明薄纱飘尾）
 */
function buildArtisanKoiLantern(bodyTex, finTex) {
  const g = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(0.95, 16, 12);
  bodyGeo.scale(0.46, 0.72, 1.75);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({
    map: bodyTex,
    transparent: true,
    opacity: 0.92
  }));
  g.add(body);

  // 渐隐薄纱尾鳍（带 Alpha 边缘羽化，随游动飘摇）
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -1.55);
  const finMat = new THREE.MeshBasicMaterial({
    map: finTex,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const tailPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), finMat);
  tailPlane.rotation.y = Math.PI / 2;
  tailPlane.position.set(0, 0, -1.0);
  tailPivot.add(tailPlane);
  g.add(tailPivot);

  g.userData.tailPivot = tailPivot;
  return g;
}

/**
 * 构建完整 V2 电影级《上元灯会》水城 + 水上打铁花广场世界
 */
export function createShangyuanWorld(scene) {
  const rng = createRng(20270215);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. 深墨镜面运河水
  const water = createCanalWater();
  worldGroup.add(water.mesh);

  // 2. 电影级程序化材质库
  const windowTex = makeLatticeWindowTexture();
  const redSilkTex = makeSilkLanternTexture(false);
  const goldSilkTex = makeSilkLanternTexture(true);

  const windowMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    emissiveMap: windowTex,
    emissive: new THREE.Color(1.0, 0.56, 0.20),
    emissiveIntensity: 0.65,
    roughness: 0.82
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x140a07, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x090e1c, roughness: 0.78, metalness: 0.14 });
  const redPillarMat = new THREE.MeshStandardMaterial({ color: 0x5c1114, roughness: 0.68 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e2230, roughness: 0.88 });
  const plazaStoneMat = new THREE.MeshStandardMaterial({ color: 0x0a0c14, roughness: 0.62, metalness: 0.26 });

  const redLanternMat = new THREE.MeshBasicMaterial({ map: redSilkTex });
  const goldLanternMat = new THREE.MeshBasicMaterial({ map: goldSilkTex });

  // 3. 两侧青石河堤步街（Z ∈ [-30, +125]）
  for (const side of [-1, 1]) {
    const quay = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, 165), stoneMat);
    quay.position.set(side * 30.5, 1.0, 44);
    worldGroup.add(quay);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 165), darkWoodMat);
    curb.position.set(side * 16.8, 2.45, 44);
    worldGroup.add(curb);
  }

  // 4. 三孔白石拱桥（Z = 42）
  const bridge = buildStoneArchBridge(stoneMat, redLanternMat);
  worldGroup.add(bridge);

  // 5. 两侧层叠唐宋楼阁 + 书法灯幡 + 远景打铁花观礼飞檐长廊
  const bannerTexts = ['上元灯会', '一夜鱼龙舞', '火树银花', '太平新岁'];
  const bannerMats = bannerTexts.map(txt => new THREE.MeshBasicMaterial({
    map: makeBannerTexture(txt),
    side: THREE.DoubleSide
  }));

  let bIdx = 0;
  for (const side of [-1, 1]) {
    for (let z = 108; z >= -26; z -= 14.5) {
      const bw = 9.5 + rng() * 3.5;
      const bd = 10.5 + rng() * 2.5;
      const tiers = (Math.abs(z - 12) < 12 || Math.abs(z - 68) < 10) ? 3 : 2;
      const bh = tiers === 3 ? (20.0 + rng() * 4.5) : (13.0 + rng() * 4.0);
      const bld = buildAncientBuilding(bw, bh, bd, windowMat, darkWoodMat, roofMat, redPillarMat, tiers);
      bld.position.set(side * (28.5 + rng() * 1.8), 2.1, z);
      worldGroup.add(bld);

      if (bIdx % 2 === 0) {
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 6.0), bannerMats[bIdx % bannerMats.length]);
        banner.position.set(side * 22.3, 8.6, z + 1.5);
        banner.rotation.y = side * Math.PI * 0.42;
        worldGroup.add(banner);
      }
      bIdx++;
    }
  }

  // 水上打铁花广场（Z = -78）：暗湿青石圆台 + 两侧木筏 + 远处红灯笼飞檐背景
  const plazaCenterZ = -78;
  const centerStage = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.0, 1.3, 32), plazaStoneMat);
  centerStage.position.set(0, 0.5, plazaCenterZ);
  worldGroup.add(centerStage);

  for (const rx of [-21, 21]) {
    const raft = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.7, 8.0), darkWoodMat);
    raft.position.set(rx, 0.28, plazaCenterZ - 6);
    worldGroup.add(raft);
  }

  // 广场远后方暗调古建观礼长廊（突出红灯笼与铁花金雨反差！）
  const dimWindowMat = windowMat.clone();
  dimWindowMat.emissiveIntensity = 0.28;
  for (let k = -4; k <= 4; k++) {
    const ang = k * 0.24;
    const rad = 64;
    const gx = Math.sin(ang) * rad;
    const gz = plazaCenterZ - Math.cos(ang) * rad;
    const pav = buildAncientBuilding(12, k === 0 ? 22 : 14, 10, dimWindowMat, darkWoodMat, roofMat, redPillarMat, k === 0 ? 3 : 2);
    pav.position.set(gx, 1.5, gz);
    pav.rotation.y = -ang;
    worldGroup.add(pav);
  }

  // 6. 600+ 盏真实竹骨绸缎红/金宫灯（分红、金两组 InstancedMesh 赋予独立竹骨纹理！）
  const redPos = [], goldPos = [];
  for (let z = 104; z >= -24; z -= 8.0) {
    const countOnWire = 11;
    for (let j = 0; j < countOnWire; j++) {
      const frac = j / (countOnWire - 1);
      const x = -22.5 + frac * 45.0;
      const sag = Math.sin(frac * Math.PI) * 2.8;
      // 抬高跨街灯线，确保第一幕镜头在灯海之下穿行绝不贴脸穿模！
      const baseH = (Math.round(z) % 2 === 0) ? 18.8 : 16.5;
      const y = baseH - sag + (rng() - 0.5) * 0.3;
      const pt = new THREE.Vector3(x, y, z + (rng() - 0.5) * 0.5);
      if ((j + Math.round(z)) % 3 === 0) goldPos.push(pt);
      else redPos.push(pt);
    }
  }
  // 打铁花广场后排远景红灯笼阵（BV1dR4y1e7gs 标志性背景柔和红灯笼！）
  for (let k = -24; k <= 24; k++) {
    const ang = k * 0.052;
    const rad = 57;
    redPos.push(new THREE.Vector3(Math.sin(ang) * rad, 8.2 + (k % 2) * 3.8, plazaCenterZ - Math.cos(ang) * rad));
  }

  const lanternGeo = new THREE.SphereGeometry(0.36, 12, 10);
  lanternGeo.scale(1.0, 1.32, 1.0);
  const dummy = new THREE.Object3D();

  function addLanternInst(list, mat) {
    const inst = new THREE.InstancedMesh(lanternGeo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      dummy.position.copy(list[i]);
      const sc = 0.82 + rng() * 0.38;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    worldGroup.add(inst);
  }
  addLanternInst(redPos, redLanternMat);
  addLanternInst(goldPos, goldLanternMat);

  // 7. 人头攒动！920 名上元灯会游人（严格分布于两岸古街、石拱桥与广场远处看台，绝不挡住第二幕打铁花前景！）
  const crowdData = [];
  for (let i = 0; i < 760; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -24 + rng() * 130;
    const x = side * (17.5 + rng() * 6.5);
    crowdData.push({
      x, y: 2.1, z,
      phase: rng() * Math.PI * 2,
      speed: 2.2 + rng() * 2.2,
      scale: 0.85 + rng() * 0.25,
      hasLantern: rng() < 0.48
    });
  }
  // 拱桥桥面赏灯人潮
  for (let i = 0; i < 110; i++) {
    const frac = 0.08 + rng() * 0.84;
    const x = (frac - 0.5) * 38;
    const archY = 3.25 + Math.sin(frac * Math.PI) * 4.4;
    const z = 42 + (rng() - 0.5) * 4.2;
    crowdData.push({
      x, y: archY, z,
      phase: rng() * Math.PI * 2,
      speed: 1.8 + rng() * 2.0,
      scale: 0.86 + rng() * 0.22,
      hasLantern: rng() < 0.54
    });
  }
  // 广场后方远岸观礼人群（退至 54m 外围，给中央打铁花与匠人留足纯净黑幕！）
  for (let i = 0; i < 50; i++) {
    const ang = (rng() - 0.5) * 1.8;
    const rad = 54 + rng() * 4;
    crowdData.push({
      x: Math.sin(ang) * rad,
      y: 1.8,
      z: plazaCenterZ - Math.cos(ang) * rad,
      phase: rng() * Math.PI * 2,
      speed: 1.6 + rng() * 1.6,
      scale: 0.9,
      hasLantern: rng() < 0.35
    });
  }

  const personBodyGeo = new THREE.CylinderGeometry(0.22, 0.38, 1.28, 7);
  const personHeadGeo = new THREE.SphereGeometry(0.19, 7, 7);
  const personMat = new THREE.MeshStandardMaterial({ color: 0x110b0e, roughness: 0.88 });
  const bodyInst = new THREE.InstancedMesh(personBodyGeo, personMat, crowdData.length);
  const headInst = new THREE.InstancedMesh(personHeadGeo, personMat, crowdData.length);

  const handheldList = crowdData.filter(p => p.hasLantern);
  const handGeo = new THREE.SphereGeometry(0.16, 7, 7);
  const handMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const handInst = new THREE.InstancedMesh(handGeo, handMat, handheldList.length);
  for (let i = 0; i < handheldList.length; i++) {
    const c = i % 3 === 0 ? new THREE.Color(1.22, 0.24, 0.06)
      : (i % 3 === 1 ? new THREE.Color(1.25, 0.82, 0.22) : new THREE.Color(1.18, 0.48, 0.14));
    handInst.setColorAt(i, c);
  }
  if (handInst.instanceColor) handInst.instanceColor.needsUpdate = true;
  worldGroup.add(bodyInst, headInst, handInst);

  // 8. 广场中央 3 名非遗打铁花 & 旋转火壶匠人精雕黑剪影（直接呼应 BV1dR4y1e7gs！）
  const artisanGroup = new THREE.Group();
  const silhouetteMat = new THREE.MeshBasicMaterial({ color: 0x040203 });
  [[0, 1.15, plazaCenterZ], [-3.6, 1.15, plazaCenterZ - 1.4], [3.6, 1.15, plazaCenterZ - 1.4]].forEach(([ax, ay, az], idx) => {
    const man = new THREE.Group();
    man.position.set(ax, ay, az);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.92, 6), silhouetteMat);
    legs.position.y = 0.46;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.26, 0.95, 7), silhouetteMat);
    torso.position.y = 1.38;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), silhouetteMat);
    head.position.y = 2.08;
    // 双臂高举击打花棒/甩动火壶
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.25, 5), silhouetteMat);
    armL.position.set(-0.52, 1.95, 0.15); armL.rotation.z = 0.65;
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.25, 5), silhouetteMat);
    armR.position.set(0.52, 1.95, -0.15); armR.rotation.z = -0.65;
    // 花棒与炭火铁笼
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 5), silhouetteMat);
    staff.position.set(0.95, 2.35, 0); staff.rotation.z = -0.55;
    man.add(legs, torso, head, armL, armR, staff);
    man.userData.idx = idx;
    artisanGroup.add(man);
  });
  worldGroup.add(artisanGroup);

  // 9. 14 艘写实暗木雕窗乌篷画舫花船（仅在运河灯会段 Z ∈ [-15, 108] 游弋！）
  const boats = [];
  for (let i = 0; i < 14; i++) {
    const b = buildHuafangBoat(darkWoodMat, windowMat, redLanternMat);
    const bx = (i % 2 === 0 ? -1 : 1) * (3.2 + rng() * 7.8);
    const bz = -10 + i * 8.2 + (rng() - 0.5) * 3.0;
    b.position.set(bx, 0.02, bz);
    b.userData = { baseZ: bz, speed: (i % 2 === 0 ? 1 : -1) * (0.55 + rng() * 0.65), phase: rng() * 6.28 };
    worldGroup.add(b);
    boats.push(b);
  }

  // 10. 精致彩绘非遗绸缎鱼灯（10 条）+ 竹骨绸缎金龙花灯 —— 严格巡游于第一幕上元水街，绝不乱入第二幕打铁花！
  const paradeGroup = new THREE.Group();
  const koiTextures = [
    [makeKoiSilkTexture('#b91c1c', '#f59e0b'), makeSilkFinTexture('rgba(255, 160, 50, 0.9)')],
    [makeKoiSilkTexture('#c2410c', '#fde047'), makeSilkFinTexture('rgba(255, 215, 95, 0.9)')],
    [makeKoiSilkTexture('#9f1239', '#fb923c'), makeSilkFinTexture('rgba(255, 145, 95, 0.9)')]
  ];
  const koiLanterns = [];
  for (let i = 0; i < 10; i++) {
    const [bTex, fTex] = koiTextures[i % koiTextures.length];
    const koi = buildArtisanKoiLantern(bTex, fTex);
    koi.scale.setScalar(0.85 + (i % 3) * 0.24);
    koi.userData.orbit = {
      baseX: (i % 2 === 0 ? -1 : 1) * (4.2 + (i % 3) * 3.2),
      baseY: 7.4 + (i % 4) * 1.9,
      baseZ: 78 - i * 8.2,
      speed: 2.2 + (i % 3) * 0.6,
      phase: i * 1.25
    };
    paradeGroup.add(koi);
    koiLanterns.push(koi);
  }

  // 竹骨红金绸缎飞龙花灯（紧密贴合的 32 节竹骨灯笼龙身，圆润灵动无卡通尖刺！）
  const dragonSegCount = 32;
  const dragonSegs = [];
  const dragonGroup = new THREE.Group();
  for (let i = 0; i < dragonSegCount; i++) {
    const frac = i / (dragonSegCount - 1);
    const r = i === 0 ? 1.15 : (0.96 * Math.pow(1 - frac, 0.62) + 0.18);
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      i % 2 === 0 ? goldLanternMat : redLanternMat
    );
    seg.scale.set(0.88, 0.95, 1.45);
    dragonGroup.add(seg);
    dragonSegs.push(seg);
  }
  const dragonPearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 14, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1.25, 1.38) })
  );
  dragonGroup.add(dragonPearl);
  paradeGroup.add(dragonGroup);
  worldGroup.add(paradeGroup);

  // 11. 低空孔明灯（限制最大高度 y ≤ 62m，仅点缀灯城与打铁花低空，绝不飘入第三/四幕高空烟花宇宙！）
  const skyLanternCount = 120;
  const skyLantGeo = new THREE.CylinderGeometry(0.28, 0.20, 0.56, 7);
  const skyLantMat = new THREE.MeshBasicMaterial({ map: goldSilkTex });
  const skyLantInst = new THREE.InstancedMesh(skyLantGeo, skyLantMat, skyLanternCount);
  const skyLantMeta = [];
  for (let i = 0; i < skyLanternCount; i++) {
    skyLantMeta.push({
      x: (rng() - 0.5) * 190,
      y: 16 + rng() * 44,
      z: -135 + rng() * 245,
      vy: 1.2 + rng() * 1.6,
      phase: rng() * 6.28,
      scale: 0.72 + rng() * 0.75
    });
  }
  worldGroup.add(skyLantInst);

  // 12. 远山剪影环
  const mtnGeo = new THREE.CylinderGeometry(340, 360, 75, 48, 1, true);
  const mtnPos = mtnGeo.attributes.position;
  for (let i = 0; i < mtnPos.count; i++) {
    if (mtnPos.getY(i) > 0) {
      const ang = Math.atan2(mtnPos.getX(i), mtnPos.getZ(i));
      mtnPos.setY(i, 18 + Math.sin(ang * 5.0) * 16 + Math.cos(ang * 11.0 + 1.2) * 10);
    }
  }
  mtnGeo.computeVertexNormals();
  const mtnMesh = new THREE.Mesh(mtnGeo, new THREE.MeshBasicMaterial({ color: 0x040710, side: THREE.BackSide }));
  mtnMesh.position.set(0, 14, -70);
  worldGroup.add(mtnMesh);

  // 13. 场景暖光与打铁花广场点光
  scene.add(new THREE.HemisphereLight(0x223355, 0x331407, 0.75));
  [[0, 16, 75, 0xff8533], [0, 15, 28, 0xff521f], [0, 16, -12, 0xff9f38]].forEach(([x, y, z, col]) => {
    const l = new THREE.PointLight(col, 150, 92, 1.45);
    l.position.set(x, y, z);
    scene.add(l);
  });
  const datiehuaLight = new THREE.PointLight(0xff9828, 0, 140, 1.3);
  datiehuaLight.position.set(0, 14, plazaCenterZ);
  scene.add(datiehuaLight);

  function evalDragonPath(s, t) {
    // 严格在第一幕水街中心 Z ∈ [8, 72] 上空盘旋起舞，绝不飘进打铁花广场！
    const u = t * 0.65 - s * 2.35;
    const x = Math.sin(u * 1.2) * 12.0;
    const y = 12.2 + Math.sin(u * 1.85 + 0.5) * 2.8;
    const z = 44 + Math.cos(u * 0.85) * 22.0 - s * 10.0;
    return new THREE.Vector3(x, y, z);
  }

  function update(t, cameraPos, fireGlow, fireColor) {
    water.material.uniforms.uTime.value = t;
    water.material.uniforms.uCameraPos.value.copy(cameraPos);
    water.material.uniforms.uFireIntensity.value = fireGlow;
    if (fireColor) water.material.uniforms.uFireColor.value.copy(fireColor);

    datiehuaLight.intensity = fireGlow * 280;

    // 鱼龙花灯只在第一幕上元灯会显现，进入第二幕后自然留在身后的灯会街区
    paradeGroup.visible = (t < 15.6);

    if (t < 30.0) {
      let handIdx = 0;
      for (let i = 0; i < crowdData.length; i++) {
        const p = crowdData[i];
        const bob = Math.sin(t * p.speed + p.phase) * 0.07;
        const sway = Math.cos(t * p.speed * 0.7 + p.phase) * 0.12;
        dummy.position.set(p.x + sway, p.y + 0.64 * p.scale + bob, p.z);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bodyInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x + sway, p.y + 1.44 * p.scale + bob, p.z);
        dummy.updateMatrix();
        headInst.setMatrixAt(i, dummy.matrix);

        if (p.hasLantern) {
          dummy.position.set(
            p.x + sway + (p.x > 0 ? -0.42 : 0.42),
            p.y + 1.62 * p.scale + bob + Math.sin(t * 3.5 + p.phase) * 0.08,
            p.z + 0.22
          );
          dummy.scale.setScalar(0.85 + 0.18 * Math.sin(t * 4.5 + p.phase));
          dummy.updateMatrix();
          handInst.setMatrixAt(handIdx++, dummy.matrix);
        }
      }
      bodyInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      handInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < boats.length; i++) {
        const b = boats[i];
        const ud = b.userData;
        b.position.z = ((ud.baseZ + t * ud.speed + 16) % 120 + 120) % 120 - 16;
        b.rotation.z = Math.sin(t * 1.4 + ud.phase) * 0.03;
      }

      if (paradeGroup.visible) {
        for (let i = 0; i < koiLanterns.length; i++) {
          const koi = koiLanterns[i];
          const o = koi.userData.orbit;
          const prog = t * o.speed + o.phase;
          const x = o.baseX + Math.sin(prog * 0.45) * 5.8;
          const y = o.baseY + Math.sin(prog * 0.8) * 1.4;
          const z = Math.max(4, o.baseZ - t * 2.2 + Math.cos(prog * 0.35) * 4.0);
          const nx = o.baseX + Math.sin((prog + 0.08) * 0.45) * 5.8;
          const ny = o.baseY + Math.sin((prog + 0.08) * 0.8) * 1.4;
          const nz = Math.max(4, o.baseZ - (t + 0.08) * 2.2 + Math.cos((prog + 0.08) * 0.35) * 4.0);
          koi.position.set(x, y, z);
          koi.lookAt(nx, ny, nz);
          if (koi.userData.tailPivot) koi.userData.tailPivot.rotation.y = Math.sin(t * 7.2 + o.phase) * 0.42;
        }
        for (let i = 0; i < dragonSegCount; i++) {
          const s = i / (dragonSegCount - 1);
          const pos = evalDragonPath(s, t);
          const ahead = evalDragonPath(s - 0.03, t);
          dragonSegs[i].position.copy(pos);
          dragonSegs[i].lookAt(ahead);
        }
        dragonPearl.position.copy(evalDragonPath(-0.10, t));
      }

      artisanGroup.children.forEach((man) => {
        man.rotation.y = t * (man.userData.idx === 0 ? 4.8 : -4.2) + man.userData.idx * 2.1;
      });
    }

    // 低空孔明灯仅在前两幕及爬升初段显示，高空烟花宇宙完全纯净
    skyLantInst.visible = (t < 28.5);
    if (skyLantInst.visible) {
      for (let i = 0; i < skyLanternCount; i++) {
        const m = skyLantMeta[i];
        const cy = ((m.y + t * m.vy - 16) % 46) + 16;
        const cx = m.x + Math.sin(t * 0.5 + m.phase) * 2.5;
        dummy.position.set(cx, cy, m.z);
        dummy.scale.setScalar(m.scale);
        dummy.rotation.set(0, t * 0.2 + m.phase, Math.sin(t * 0.8 + m.phase) * 0.05);
        dummy.updateMatrix();
        skyLantInst.setMatrixAt(i, dummy.matrix);
      }
      skyLantInst.instanceMatrix.needsUpdate = true;
    }
  }

  return { worldGroup, plazaCenterZ, update };
}
