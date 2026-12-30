import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createShangyuanWorld } from './scene_town.js';
import { createFireAndSkySystem } from './scene_fire.js';

// ============================================================================
// 0. 全局参数、分幕时间轴与祝福文案配置
// ============================================================================
const URL_PARAMS = new URLSearchParams(window.location.search);
const IS_RENDER_MODE = URL_PARAMS.get('render') === '1';
const FIXED_W = parseInt(URL_PARAMS.get('w') || '0', 10);
const FIXED_H = parseInt(URL_PARAMS.get('h') || '0', 10);
const TOTAL_DURATION = 58.0;

if (IS_RENDER_MODE) {
  document.body.classList.add('render-mode');
}

const STAGE_STARTS = [0.0, 15.0, 27.0, 39.0, 46.8];
const STAGE_TITLES = [
  '',
  '贰 · 旋转打铁花',
  '叁 · 穿云破火',
  '',
  ''
];
const STAGE_CAPTIONS = [
  '东风夜放花千树。宝马雕车香满路，凤箫声动，玉壶光转，一夜鱼龙舞。',
  '火树银花不夜天——千度铁水旋风起，漫天星雨落人间。',
  '直冲云霄破火海，险象环生皆成诗——穿过这片烟火，一切都值了。',
  '',
  ''
];

const POEM_PRESETS = [
  { line1: '长风破浪会有时', line2: '直挂云帆济沧海', source: '唐 · 李白《行路难》' },
  { line1: '大鹏一日同风起', line2: '扶摇直上九万里', source: '唐 · 李白《上李邕》' },
  { line1: '春风得意马蹄疾', line2: '一日看尽长安花', source: '唐 · 孟郊《登科后》' },
  { line1: '沉舟侧畔千帆过', line2: '病树前头万木春', source: '唐 · 刘禹锡《酬乐天扬州初逢席上见赠》' }
];

const DEFAULT_BLESSINGS = {
  poemLine1: '长风破浪会有时',
  poemLine2: '直挂云帆济沧海',
  poemSource: '唐 · 李白《行路难》',
  selfWish: '敬自己 · 愿 2027 水逆尽散，顺遂无虞，前途似锦，万事胜意。',
  allWishes: [
    '愿新年，胜旧年，所求皆如愿，所行皆坦途。',
    '愿你三冬暖，愿你春不寒，山河远阔，人间烟火皆可亲。',
    '愿我们新岁常安，热忱不减，在各自的星海里闪闪发光。',
    '2027，祝你，祝我，祝我们——岁岁常欢愉，年年皆胜意！'
  ],
  signature: '丁未岁首 · 敬祝新禧'
};

let blessings = loadBlessings();
function loadBlessings() {
  if (IS_RENDER_MODE) return JSON.parse(JSON.stringify(DEFAULT_BLESSINGS));
  try {
    const raw = localStorage.getItem('fish_dragon_2027_v2_blessings');
    if (raw) return Object.assign(JSON.parse(JSON.stringify(DEFAULT_BLESSINGS)), JSON.parse(raw));
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_BLESSINGS));
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutSine = t => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;

function getStageIdx(t) {
  for (let i = STAGE_STARTS.length - 1; i >= 0; i--) {
    if (t >= STAGE_STARTS[i]) return i;
  }
  return 0;
}

// ============================================================================
// 1. WebGL2 + Three.js + UnrealBloomPass HDR 电影渲染管线初始化
// ============================================================================
const glCanvas = document.getElementById('glCanvas');
const hudCanvas = document.getElementById('hudCanvas');
const hudCtx = hudCanvas.getContext('2d');

let W = 1280;
let H = 720;
let dpr = 1;

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02040a);
scene.fog = new THREE.FogExp2(0x040711, 0.0026);

const camera = new THREE.PerspectiveCamera(64, 16 / 9, 0.4, 950);

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
// 电影级克制 HDR 辉光：阈值 0.85，紧致光晕半径 0.30，夜空纯黑不泛白！
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.30, 0.30, 0.85);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// 构建世界：第一幕《上元灯会》水城 + 第二/三/四幕打铁花/烟花/体积烟云/2027雕塑
const town = createShangyuanWorld(scene);
const fire = createFireAndSkySystem(scene, town.plazaCenterZ);

// 用于离线与内置录屏的 1:1 合图画布（WebGL2 3D + 2D 锐利书法层）
const exportCanvas = document.createElement('canvas');
const exportCtx = exportCanvas.getContext('2d');

// ============================================================================
// 2. 四幕一镜到底无人机 FPV 运镜轨道（从上元灯会 -> 旋转打铁花 -> 穿烟花炸机视角 -> 夜空祝福）
// ============================================================================
let userYaw = 0;
let userPitch = 0;
let userFovBias = 0;

const _camPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _upVec = new THREE.Vector3();

function updateDroneCamera(t, shockImpulse) {
  const isPortrait = H > W;
  let roll = 0;
  let fov = isPortrait ? 72 : 62;

  if (t < 15.0) {
    // 第一幕（0-15s）：上元灯会人头攒动——先高空航拍运河画舫与三孔石拱桥，再一镜俯冲钻入灯海人潮古街！
    const p = t / 15.0;
    const diveIn = smoothstep(0.0, 0.34, p);
    const streetGlide = smoothstep(0.30, 1.0, p);

    const x = Math.sin(p * Math.PI * 2.1) * 4.8 * (1 - p * 0.25);
    const y = lerp(24.5, 9.2, easeOutCubic(diveIn)) + Math.sin(p * Math.PI * 3.0) * 1.4 + smoothstep(0.84, 1.0, p) * 2.2;
    const z = lerp(118.0, -24.0, easeInOutSine(p));

    _camPos.set(x, y, z);
    _lookAt.set(
      Math.sin(p * Math.PI * 2.1 + 0.5) * 3.2,
      lerp(9.5, 8.8, streetGlide),
      z - 36.0
    );
    roll = -Math.cos(p * Math.PI * 2.1) * 0.055;
    fov = isPortrait ? lerp(68, 75, streetGlide) : lerp(58, 66, streetGlide);
    // 第一幕保持深邃古夜灯会对比度，绝不泛白雾
    scene.fog.density = 0.0028;
    scene.fog.color.setHex(0x05050b);
    bloomPass.strength = 0.28;
  } else if (t < 27.0) {
    // 第二幕（15-27s）：冲出古街进入水上广场，低空高速环绕旋转飞舞的 1600°C 非遗打铁花与匠人剪影！
    const p = (t - 15.0) / 12.0;
    const pullUp = smoothstep(0.84, 1.0, p);
    const orbitAng = lerp(0.18, Math.PI * 1.18, easeInOutSine(p));
    const rad = lerp(45.0, 35.0, smoothstep(0.0, 0.35, p)) + Math.sin(p * Math.PI * 2) * 3.0;

    const x = Math.sin(orbitAng) * rad;
    const z = town.plazaCenterZ + Math.cos(orbitAng) * rad;
    const y = lerp(10.5, 6.2, smoothstep(0.0, 0.25, p)) + Math.sin(p * Math.PI * 2.2) * 2.6 + pullUp * 16.0;

    _camPos.set(x, y, z);
    _lookAt.set(0, lerp(13.5, 22.0, pullUp), town.plazaCenterZ - pullUp * 18.0);
    roll = 0.12 * Math.sin(p * Math.PI) * (1 - pullUp * 0.5);
    fov = isPortrait ? lerp(74, 80, pullUp) : lerp(64, 70, pullUp);

    scene.fog.density = 0.0022;
    scene.fog.color.setHex(0x060408);
    bloomPass.strength = 0.34;
  } else if (t < 39.0) {
    // 第三幕（27-39s）：BV1wMJv6WErL 穿越机“炸机视角”——猛然拉杆冲向高空，连续直穿多色内发光烟花核！
    const p = (t - 27.0) / 12.0;
    const levelOut = smoothstep(0.78, 1.0, p);

    const startX = Math.sin(Math.PI * 1.18) * 35.0;
    const startZ = town.plazaCenterZ + Math.cos(Math.PI * 1.18) * 35.0;

    const climbP = easeInOutSine(p);
    const x = lerp(startX, 0, smoothstep(0.0, 0.28, p)) + Math.sin(p * Math.PI * 2.8) * 8.5 * (1 - levelOut);
    const y = lerp(22.2, 192.0, climbP);
    const z = lerp(startZ, -212.0, climbP);

    _camPos.set(x, y, z);
    _lookAt.set(
      Math.sin(p * Math.PI * 2.8 + 0.4) * 5.0 * (1 - levelOut),
      lerp(y + 24.0, 202.0, levelOut),
      z - lerp(34.0, 95.0, levelOut)
    );

    const crashRoll = Math.exp(-Math.pow((t - 35.95) * 2.4, 2)) * Math.sin(t * 28.0) * 0.34;
    roll = Math.sin(p * Math.PI * 2.8) * 0.36 * (1 - levelOut) + crashRoll;

    const warp = Math.exp(-Math.pow((t - 29.7) * 1.6, 2)) * 7
      + Math.exp(-Math.pow((t - 32.0) * 1.6, 2)) * 8
      + Math.exp(-Math.pow((t - 35.9) * 1.5, 2)) * 11;
    fov = (isPortrait ? 82 : 74) + warp - levelOut * 14;

    scene.fog.density = lerp(0.0018, 0.0005, levelOut);
    scene.fog.color.setHex(0x010206);
    bloomPass.strength = 0.38;
  } else {
    // 第四幕（39-58s）：冲破火海进入澄澈高空星海！平缓呼吸悬停，呈现古诗敬己与 2027 夜空大祝福
    const p = Math.min(1, (t - 39.0) / 19.0);
    const swayX = Math.sin(p * Math.PI * 1.5) * 7.5;
    const swayY = 192.0 + Math.sin(p * Math.PI * 2.2) * 2.4;
    const z = -212.0 + p * 8.0;

    _camPos.set(swayX, swayY, z);
    _lookAt.set(0, 200.0, -305.0);
    roll = Math.cos(p * Math.PI * 1.5) * 0.015;
    fov = isPortrait ? 66 : 58;

    scene.fog.density = 0.00045;
    scene.fog.color.setHex(0x010207);
    bloomPass.strength = 0.28;
  }

  // 叠加冲击波剧烈抖动（烟花爆裂擦镜）
  if (shockImpulse > 0.002) {
    _camPos.x += Math.sin(t * 79.3) * shockImpulse * 1.65;
    _camPos.y += Math.cos(t * 97.1) * shockImpulse * 1.65;
    roll += Math.sin(t * 63.7) * shockImpulse * 0.14;
  }

  camera.position.copy(_camPos);
  camera.fov = clamp(fov + userFovBias, 42, 98);
  camera.updateProjectionMatrix();

  // 应用用户交互微调视角（仅网页交互模式生效）
  if (!IS_RENDER_MODE && (Math.abs(userYaw) > 0.001 || Math.abs(userPitch) > 0.001)) {
    const dir = _lookAt.clone().sub(_camPos);
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), userYaw);
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    dir.applyAxisAngle(right, userPitch);
    _lookAt.copy(_camPos).add(dir);
  }

  _upVec.set(Math.sin(roll), Math.cos(roll), 0);
  camera.up.copy(_upVec);
  camera.lookAt(_lookAt);
}

// ============================================================================
// 3. 精确同步事件编排表（与 make_audio.py V2 毫秒级对应！）
// ============================================================================
const pz = town.plazaCenterZ; // -78
const TIMELINE_EVENTS = [
  // 第一幕远景预告礼花（点缀灯会远方夜空，渲染元宵不夜天氛围）
  { t: 5.5, fn: () => fire.triggerFpvFirework(-38, 62, -98, 'gold_willow', 0.85, camera.position) },
  { t: 10.6, fn: () => fire.triggerFpvFirework(42, 66, -108, 'jade_peony', 0.85, camera.position) },

  // 第二幕：千年非遗“打铁花旋转飞舞”遮天蔽日金雨连发（BV1dR4y1e7gs！）
  { t: 15.80, fn: () => fire.triggerDatiehuaWall(0, pz, 1.15, 1300) },
  { t: 17.20, fn: () => {
    fire.triggerDatiehuaWall(-21, pz - 6, 1.05, 1000);
    fire.triggerDatiehuaWall(21, pz - 6, 1.05, 1000);
  }},
  { t: 18.60, fn: () => fire.triggerDatiehuaWall(0, pz, 1.32, 1750) },
  { t: 19.95, fn: () => {
    fire.triggerDatiehuaWall(-21, pz - 6, 1.12, 1100);
    fire.triggerDatiehuaWall(0, pz, 1.25, 1400);
    fire.triggerDatiehuaWall(21, pz - 6, 1.12, 1100);
  }},
  { t: 21.40, fn: () => fire.triggerDatiehuaWall(0, pz, 1.35, 1700) },
  { t: 22.75, fn: () => {
    fire.triggerDatiehuaWall(-18, pz - 4, 1.15, 1150);
    fire.triggerDatiehuaWall(18, pz - 4, 1.15, 1150);
  }},
  { t: 24.10, fn: () => {
    fire.triggerDatiehuaWall(-21, pz - 6, 1.18, 1200);
    fire.triggerDatiehuaWall(0, pz, 1.42, 1900);
    fire.triggerDatiehuaWall(21, pz - 6, 1.18, 1200);
  }},
  { t: 25.55, fn: () => fire.triggerDatiehuaWall(0, pz, 1.28, 1500) },

  // 第三幕：无人机“炸机视角”直穿万丈烟花！（BV1wMJv6WErL 精准视觉还原！）
  { t: 27.60, fn: () => {
    fire.triggerFpvFirework(-24, 58, -112, 'gold_willow', 0.95, camera.position);
    fire.triggerFpvFirework(24, 64, -118, 'gold_willow', 0.95, camera.position);
  }},
  // 穿越核心 #1：电光钴蓝冰白垂柳 + 紫蓝内发光体积烟云（直穿球心！）
  { t: 29.10, fn: () => fire.triggerFpvFirework(2, 86, -135, 'cobalt_willow', 1.28, camera.position) },
  // 穿越核心 #2：多色星暴隧道（银白/电青/翡翠绿/绯红/灿黄）
  { t: 31.35, fn: () => fire.triggerFpvFirework(-4, 126, -165, 'multihue_cluster', 1.32, camera.position) },
  // 穿越核心 #3：红绿蓝宽域余烬穿烟云
  { t: 33.45, fn: () => fire.triggerFpvFirework(6, 154, -188, 'rgb_ember_field', 1.26, camera.position) },
  // 穿越高潮 #4（炸机瞬间！）：正前方巨型鎏金朱砂锦冠贴脸炸裂 -> 剧烈抖动与金光洗屏 -> 冲出星海！
  { t: 35.40, fn: () => fire.triggerFpvFirework(0, 178, -206, 'golden_crash_climax', 1.48, camera.position) },
  { t: 36.85, fn: () => {
    fire.triggerFpvFirework(-46, 192, -265, 'cobalt_willow', 0.92, camera.position);
    fire.triggerFpvFirework(46, 192, -265, 'gold_willow', 0.92, camera.position);
  }},

  // 第四幕：夜空敬己一诗 & 2027 祝福终幕——左右翼优雅绽放，竖屏横屏均可欣赏！
  { t: 40.00, fn: () => {
    fire.triggerFpvFirework(-42, 232, -335, 'gold_willow', 0.95, camera.position);
    fire.triggerFpvFirework(42, 232, -335, 'jade_peony', 0.95, camera.position);
  }},
  { t: 43.30, fn: () => fire.triggerFpvFirework(-38, 236, -340, 'cobalt_willow', 0.92, camera.position) },
  { t: 47.20, fn: () => {
    fire.triggerFpvFirework(-44, 244, -335, 'golden_crash_climax', 0.96, camera.position);
    fire.triggerFpvFirework(44, 244, -335, 'cobalt_willow', 0.96, camera.position);
  }},
  { t: 50.25, fn: () => {
    fire.triggerFpvFirework(-40, 240, -345, 'jade_peony', 0.92, camera.position);
    fire.triggerFpvFirework(40, 240, -345, 'gold_willow', 0.92, camera.position);
  }},
  { t: 53.35, fn: () => {
    fire.triggerFpvFirework(-46, 246, -340, 'multihue_cluster', 0.95, camera.position);
    fire.triggerFpvFirework(46, 246, -340, 'gold_willow', 0.95, camera.position);
  }},
  { t: 55.60, fn: () => {
    fire.triggerFpvFirework(-36, 248, -350, 'gold_willow', 0.88, camera.position);
    fire.triggerFpvFirework(36, 248, -350, 'jade_peony', 0.88, camera.position);
  }}
];

let nextEventIdx = 0;
let simTime = 0;
let isPaused = false;
let postFinaleTimer = 0;
let lastFireState = { fireGlowIntensity: 0, fireGlowColor: new THREE.Color(1, 0.6, 0.2), shockwaveImpulse: 0, flashOverlayAlpha: 0, flashOverlayColor: new THREE.Color(1, 0.9, 0.6) };

function resetSimulation(startTime = 0) {
  fire.reset();
  nextEventIdx = 0;
  while (nextEventIdx < TIMELINE_EVENTS.length && TIMELINE_EVENTS[nextEventIdx].t < startTime) {
    nextEventIdx++;
  }
  updateDroneCamera(startTime, 0);
  if (startTime >= 15.0 && startTime < 27.0) {
    fire.triggerDatiehuaWall(0, pz, 1.25, 1500);
  } else if (startTime >= 27.0 && startTime < 39.0) {
    fire.triggerFpvFirework(0, 128, -165, 'multihue_cluster', 1.25, camera.position);
  } else if (startTime >= 46.8) {
    fire.triggerFpvFirework(-74, 230, -335, 'gold_willow', 1.0, camera.position);
    fire.triggerFpvFirework(74, 230, -335, 'cobalt_willow', 1.0, camera.position);
  }
}

function stepAll(dt) {
  simTime += dt;
  const t = IS_RENDER_MODE ? Math.min(simTime, TOTAL_DURATION) : simTime;

  // 先用上一帧冲击波值更新相机位置，确保事件触发时距离计算精准
  updateDroneCamera(Math.min(t, TOTAL_DURATION), lastFireState.shockwaveImpulse);

  while (nextEventIdx < TIMELINE_EVENTS.length && TIMELINE_EVENTS[nextEventIdx].t <= t) {
    const ev = TIMELINE_EVENTS[nextEventIdx];
    ev.fn();
    if (audioEngine.enabled) audioEngine.onCue(ev.t);
    nextEventIdx++;
  }

  // 网页交互模式 58 秒后保持夜空 2027 庆典持续放烟花
  if (!IS_RENDER_MODE && t > TOTAL_DURATION) {
    postFinaleTimer += dt;
    if (postFinaleTimer >= 2.6) {
      postFinaleTimer = 0;
      const side = Math.random() < 0.5 ? -1 : 1;
      const styles = ['gold_willow', 'cobalt_willow', 'jade_peony', 'multihue_cluster'];
      fire.triggerFpvFirework(
        side * (56 + Math.random() * 28),
        218 + Math.random() * 24,
        -335 - Math.random() * 25,
        styles[Math.floor(Math.random() * styles.length)],
        1.0,
        camera.position
      );
    }
  }

  lastFireState = fire.step(t, dt, camera, H > W);
  town.update(t, camera.position, lastFireState.fireGlowIntensity, lastFireState.fireGlowColor);

  if (audioEngine.enabled) audioEngine.update(t);
}

// ============================================================================
// 4. 2D 锐利电影字幕、书法古诗、朱砂印章与近镜烟光洗屏层
// ============================================================================
function splitCaptionForPortrait(str) {
  if (str.length <= 18) return [str];
  for (const sep of ['——', '。', '；']) {
    const idx = str.indexOf(sep);
    if (idx > 4 && idx < str.length - 4) {
      const cut = sep === '——' ? idx : idx + sep.length;
      return [str.slice(0, cut), str.slice(cut)];
    }
  }
  const mid = Math.floor(str.length / 2);
  const comma = str.indexOf('，', mid - 6);
  if (comma > 0 && comma < str.length - 3) return [str.slice(0, comma + 1), str.slice(comma + 1)];
  return [str.slice(0, mid), str.slice(mid)];
}

function drawVermilionSeal(ctx, cx, cy, size, top2, bot2, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.90)';
  ctx.strokeStyle = 'rgba(254, 202, 202, 0.70)';
  ctx.lineWidth = Math.max(1.2, size * 0.045);
  const r = size * 0.16, h = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(-h + r, -h); ctx.lineTo(h - r, -h); ctx.quadraticCurveTo(h, -h, h, -h + r);
  ctx.lineTo(h, h - r); ctx.quadraticCurveTo(h, h, h - r, h);
  ctx.lineTo(-h + r, h); ctx.quadraticCurveTo(-h, h, -h, h - r);
  ctx.lineTo(-h, -h + r); ctx.quadraticCurveTo(-h, -h, -h + r, -h);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#fff5f5';
  ctx.font = `bold ${Math.round(size * 0.38)}px "STLiti", "STSong", "SimSun", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(top2, 0, -size * 0.2);
  ctx.fillText(bot2, 0, size * 0.21);
  ctx.restore();
}

function renderHudOverlay(t) {
  const ctx = hudCtx;
  ctx.clearRect(0, 0, W, H);
  const isPortrait = H > W;
  const minDim = Math.min(W, H);
  const stageIdx = getStageIdx(t);

  // 1. 穿越机穿入烟花核心/浓烟瞬间的近镜辉光洗屏（还原 BV1wMJv6WErL 镜头穿烟过曝！）
  if (lastFireState.flashOverlayAlpha > 0.01) {
    const fc = lastFireState.flashOverlayColor;
    const r = Math.round(fc.r * 255), g = Math.round(fc.g * 255), b = Math.round(fc.b * 255);
    const rad = ctx.createRadialGradient(W * 0.5, H * 0.5, minDim * 0.05, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    rad.addColorStop(0, `rgba(${r},${g},${b},${(lastFireState.flashOverlayAlpha * 0.72).toFixed(3)})`);
    rad.addColorStop(0.55, `rgba(${r},${g},${b},${(lastFireState.flashOverlayAlpha * 0.28).toFixed(3)})`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. 电影级广角柔焦暗角
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, minDim * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.76);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,4,10,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // 3. 开篇电影片名水印（0.35s - 3.3s）
  if (t >= 0.3 && t <= 3.4) {
    const a = smoothstep(0.35, 1.05, t) * (1 - smoothstep(2.55, 3.35, t));
    if (a > 0.01) {
      ctx.save();
      ctx.globalAlpha = a;
      const titleSz = Math.round(isPortrait ? W * 0.095 : H * 0.088);
      const subSz = Math.round(titleSz * 0.28);
      const cy = isPortrait ? H * 0.23 : H * 0.26;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const grad = ctx.createLinearGradient(W * 0.5 - titleSz * 3, cy, W * 0.5 + titleSz * 3, cy);
      grad.addColorStop(0, '#fffbeb');
      grad.addColorStop(0.5, '#fde68a');
      grad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(245, 158, 11, 0.72)';
      ctx.shadowBlur = 24;
      ctx.font = `400 ${titleSz}px "STXingkai", "华文行楷", "STKaiti", "楷体", serif`;
      ctx.fillText('青玉案 · 丁未新岁', W * 0.5, cy);

      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.fillStyle = 'rgba(255, 244, 214, 0.92)';
      ctx.font = `400 ${subSz}px "STSong", "Songti SC", "SimSun", serif`;
      ctx.fillText('上 元 灯 会  ·  旋 转 铁 花  ·  穿 云 烟 火', W * 0.5, cy + titleSz * 0.84);
      ctx.restore();
    }
  }

  // 4. 第二、三幕章节小印
  if (stageIdx === 1 || stageIdx === 2) {
    const lt = t - STAGE_STARTS[stageIdx];
    if (lt >= 0.25 && lt <= 3.6) {
      const a = smoothstep(0.25, 0.85, lt) * (1 - smoothstep(2.75, 3.55, lt));
      if (a > 0.01) {
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        const px = isPortrait ? W * 0.08 : W * 0.055;
        const py = isPortrait ? H * 0.12 : H * 0.105;
        const fs = Math.round(isPortrait ? W * 0.044 : H * 0.036);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `400 ${fs}px "STXingkai", "华文行楷", "STKaiti", serif`;
        ctx.fillStyle = '#fde68a';
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 14;
        ctx.fillText(STAGE_TITLES[stageIdx], px, py);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py + fs * 0.68);
        ctx.lineTo(px + fs * 4.8, py + fs * 0.68);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 5. 第一～三幕底部诗意字幕
  if (stageIdx <= 2 && STAGE_CAPTIONS[stageIdx]) {
    const lt = t - STAGE_STARTS[stageIdx];
    const span = STAGE_STARTS[stageIdx + 1] - STAGE_STARTS[stageIdx];
    const startA = stageIdx === 0 ? 3.2 : 0.75;
    const a = smoothstep(startA, startA + 0.85, lt) * (1 - smoothstep(span - 0.9, span - 0.15, lt));
    if (a > 0.01) {
      ctx.save();
      ctx.globalAlpha = a;
      const capSz = Math.round(isPortrait ? W * 0.033 : Math.max(18, H * 0.025));
      const capY = isPortrait ? H * 0.85 : H * 0.895;
      const lines = isPortrait ? splitCaptionForPortrait(STAGE_CAPTIONS[stageIdx]) : [STAGE_CAPTIONS[stageIdx]];
      const lineH = capSz * 1.65;

      const bgH = lines.length * lineH + capSz * 1.1;
      const bg = ctx.createLinearGradient(0, capY - bgH * 0.6, 0, capY + bgH * 0.6);
      bg.addColorStop(0, 'rgba(2,4,10,0)');
      bg.addColorStop(0.5, 'rgba(2,4,10,0.62)');
      bg.addColorStop(1, 'rgba(2,4,10,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, capY - bgH * 0.6, W, bgH * 1.2);

      ctx.font = `500 ${capSz}px "STSong", "Songti SC", "SimSun", "Microsoft YaHei", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 249, 236, 0.96)';
      ctx.shadowColor = 'rgba(0,0,0,0.96)';
      ctx.shadowBlur = 14;
      lines.forEach((ln, i) => {
        ctx.fillText(ln, W * 0.5, capY + (i - (lines.length - 1) * 0.5) * lineH);
      });
      ctx.restore();
    }
  }

  // 6. 第四幕上（39.1s - 46.8s）：夜空敬己一诗 · 2027 水逆退散，前途似锦
  if (t >= 39.1 && t <= 46.85) {
    const lt = t - 39.0;
    const out = 1 - smoothstep(6.95, 7.8, lt);
    const a1 = smoothstep(0.35, 1.35, lt) * out;
    const a2 = smoothstep(0.95, 1.95, lt) * out;
    const a3 = smoothstep(1.90, 2.90, lt) * out;

    if (a1 > 0.01) {
      ctx.save();
      const cardY = isPortrait ? H * 0.45 : H * 0.46;
      const mainSz = Math.round(isPortrait ? W * 0.10 : H * 0.094);
      const srcSz = Math.round(mainSz * 0.25);
      const wishSz = Math.round(isPortrait ? W * 0.035 : Math.max(20, H * 0.029));

      const gold = ctx.createLinearGradient(W * 0.2, cardY - mainSz, W * 0.8, cardY + mainSz);
      gold.addColorStop(0, '#fffbeb');
      gold.addColorStop(0.4, '#fde68a');
      gold.addColorStop(0.75, '#fbbf24');
      gold.addColorStop(1, '#f59e0b');

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.globalAlpha = a1 * 0.88;
      ctx.font = `400 ${srcSz}px "STSong", "Songti SC", "SimSun", serif`;
      ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 10;
      ctx.fillText('✦   敬 己 一 诗  ·  2 0 2 7   ✦', W * 0.5, cardY - mainSz * 1.48);

      const s1 = (1 - easeOutCubic(clamp((lt - 0.35) / 1.0, 0, 1))) * 16;
      ctx.globalAlpha = a1;
      ctx.font = `400 ${mainSz}px "STXingkai", "华文行楷", "STKaiti", "楷体", serif`;
      ctx.fillStyle = gold;
      ctx.shadowColor = 'rgba(245, 158, 11, 0.72)';
      ctx.shadowBlur = 24;
      ctx.fillText(blessings.poemLine1, W * 0.5, cardY - mainSz * 0.55 + s1);

      const s2 = (1 - easeOutCubic(clamp((lt - 0.95) / 1.0, 0, 1))) * 16;
      ctx.globalAlpha = a2;
      ctx.fillText(blessings.poemLine2, W * 0.5, cardY + mainSz * 0.62 + s2);

      // 朱砂小印“丁未大吉”
      const sealSz = Math.round(mainSz * 0.48);
      const w2 = ctx.measureText(blessings.poemLine2).width;
      const sealX = Math.min(W - sealSz * 0.85, W * 0.5 + w2 * 0.5 + sealSz * 0.72);
      drawVermilionSeal(ctx, sealX, cardY + mainSz * 0.68, sealSz, '丁未', '大吉', a2 * 0.94);

      ctx.globalAlpha = a2 * 0.82;
      ctx.shadowBlur = 8;
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.fillStyle = 'rgba(254, 243, 199, 0.86)';
      ctx.font = `400 ${srcSz}px "STKaiti", "STSong", serif`;
      ctx.fillText(`—— ${blessings.poemSource}`, W * 0.5, cardY + mainSz * 1.42);

      ctx.globalAlpha = a3 * 0.55;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      const divW = isPortrait ? W * 0.24 : W * 0.14;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - divW, cardY + mainSz * 1.85);
      ctx.lineTo(W * 0.5 + divW, cardY + mainSz * 1.85);
      ctx.stroke();

      ctx.globalAlpha = a3;
      ctx.fillStyle = '#fffbeb';
      ctx.shadowBlur = 14;
      ctx.font = `500 ${wishSz}px "STSong", "Songti SC", "SimSun", "Microsoft YaHei", serif`;
      const sl = isPortrait ? splitCaptionForPortrait(blessings.selfWish) : [blessings.selfWish];
      sl.forEach((ln, i) => ctx.fillText(ln, W * 0.5, cardY + mainSz * 2.38 + i * wishSz * 1.65));
      ctx.restore();
    }
  }

  // 7. 第四幕下（46.9s - 结束）：夜空 2027 粒子雕塑 + 致所有人的跨年祝福
  if (t >= 46.9) {
    const lt = t - 46.8;
    const headA = smoothstep(0.55, 1.55, lt);
    ctx.save();

    const titleY = isPortrait ? H * 0.525 : H * 0.545;
    const titleSz = Math.round(isPortrait ? W * 0.084 : H * 0.072);
    const subSz = Math.round(titleSz * 0.31);
    const bodySz = Math.round(isPortrait ? W * 0.0325 : Math.max(19, H * 0.0275));

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (headA > 0.01) {
      const g = ctx.createLinearGradient(W * 0.3, titleY - titleSz, W * 0.7, titleY + titleSz);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.42, '#fde68a');
      g.addColorStop(0.78, '#fbbf24');
      g.addColorStop(1, '#fb7185');
      ctx.globalAlpha = headA;
      ctx.font = `400 ${titleSz}px "STXingkai", "华文行楷", "STKaiti", serif`;
      ctx.fillStyle = g;
      ctx.shadowColor = 'rgba(245, 158, 11, 0.72)';
      ctx.shadowBlur = 24;
      ctx.fillText('恭贺新禧 · 新年快乐', W * 0.5, titleY);

      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.fillStyle = 'rgba(165, 243, 252, 0.90)';
      ctx.font = `400 ${subSz}px "STSong", "Songti SC", "SimSun", serif`;
      ctx.fillText('岁 次 丁 未  ·  万 象 更 新  ·  顺 遂 安 康', W * 0.5, titleY + titleSz * 0.74);
    }

    const wishes = blessings.allWishes || DEFAULT_BLESSINGS.allWishes;
    const baseY = titleY + titleSz * (isPortrait ? 1.52 : 1.40);
    const lineGap = bodySz * (isPortrait ? 2.28 : 1.94);
    const maxW = W * 0.86;

    wishes.forEach((line, idx) => {
      const delay = 1.45 + idx * 1.32;
      const a = smoothstep(delay, delay + 0.95, lt);
      if (a <= 0.01) return;
      const rise = (1 - easeOutCubic(clamp((lt - delay) / 0.95, 0, 1))) * 14;
      const isLast = idx === wishes.length - 1;

      let fs = isLast ? Math.round(bodySz * 1.04) : bodySz;
      ctx.font = `${isLast ? 600 : 500} ${fs}px "STSong", "Songti SC", "SimSun", "Microsoft YaHei", serif`;
      const mw = ctx.measureText(line).width;
      if (mw > maxW) {
        fs = Math.max(14, Math.floor(fs * (maxW / mw)));
        ctx.font = `${isLast ? 600 : 500} ${fs}px "STSong", "Songti SC", "SimSun", "Microsoft YaHei", serif`;
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = isLast ? '#fde68a' : 'rgba(255, 249, 236, 0.95)';
      ctx.shadowColor = isLast ? 'rgba(245, 158, 11, 0.65)' : 'rgba(0,0,0,0.96)';
      ctx.shadowBlur = isLast ? 18 : 12;
      ctx.fillText(line, W * 0.5, baseY + idx * lineGap + rise);
    });

    if (blessings.signature) {
      const sigDelay = 1.45 + wishes.length * 1.32 + 0.35;
      const sigA = smoothstep(sigDelay, sigDelay + 1.0, lt);
      if (sigA > 0.01) {
        ctx.globalAlpha = sigA * 0.85;
        ctx.font = `400 ${Math.round(bodySz * 0.82)}px "STKaiti", "STSong", serif`;
        ctx.fillStyle = 'rgba(253, 230, 138, 0.88)';
        ctx.shadowBlur = 10;
        ctx.fillText(`— ${blessings.signature} —`, W * 0.5, baseY + wishes.length * lineGap + bodySz * 0.72);
      }
    }
    ctx.restore();
  }
}

function renderSceneFrame(t) {
  composer.render();
  renderHudOverlay(t);
}

// ============================================================================
// 5. 网页实时 Web Audio 国风古筝 / 锣鼓 / 旋转打铁花 / 穿越机烟花引擎
// ============================================================================
const audioEngine = {
  ctx: null,
  master: null,
  destNode: null,
  enabled: false,
  lastBeat: -1,
  noiseBuf: null,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.76;
    this.master.connect(this.ctx.destination);
    if (this.ctx.createMediaStreamDestination) {
      this.destNode = this.ctx.createMediaStreamDestination();
      this.master.connect(this.destNode);
    }
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  },

  toggle(force = null) {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = force !== null ? force : !this.enabled;
    this.lastBeat = Math.floor(simTime / 0.42);
    return this.enabled;
  },

  playPluck(freq, vol = 0.14, dur = 1.9, pan = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.gain.linearRampToValueAtTime(vol, now + 0.01);
    out.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = clamp(pan, -0.8, 0.8);
      out.connect(p);
      p.connect(this.master);
    } else {
      out.connect(this.master);
    }
    [1, 2, 3].forEach((r, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq * r;
      g.gain.value = 1 / (idx * 1.7 + 1);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    });
  },

  playBurst(isIron = false) {
    if (!this.ctx || !this.enabled || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isIron ? 140 : 92, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + (isIron ? 0.26 : 0.52));
    sg.gain.setValueAtTime(isIron ? 0.24 : 0.36, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    sub.connect(sg);
    sg.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.62);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = isIron ? 'bandpass' : 'lowpass';
    flt.frequency.setValueAtTime(isIron ? 2600 : 1200, now);
    flt.frequency.exponentialRampToValueAtTime(isIron ? 850 : 240, now + 1.2);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(isIron ? 0.18 : 0.26, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    src.connect(flt);
    flt.connect(ng);
    ng.connect(this.master);
    src.start(now);
    src.stop(now + 1.5);
  },

  onCue(evTime) {
    this.playBurst(evTime >= 15.0 && evTime < 27.0);
  },

  update(t) {
    const b = Math.floor(t / 0.42);
    if (b === this.lastBeat) return;
    this.lastBeat = b;
    const scale = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00, 987.77, 1174.66];
    const st = getStageIdx(t);
    const phrases = [
      [5, 6, 7, 9, 10, 9, 7, 6, 5, 7, 8, 10, 9, 7, 5, 3], // 上元灯会热闹古韵
      [0, 3, 5, 7, 8, 7, 5, 3, 2, 4, 7, 8, 10, 8, 7, 5],  // 旋转打铁花激昂
      [5, 7, 8, 10, 8, 7, 9, 10, 8, 7, 5, 7, 8, 10, 9, 8],// 穿云破火高燃
      [3, -1, 5, 7, 8, -1, 7, 5, 4, -1, 5, 7, 5, -1, 3, 2],// 敬己一诗深情
      [5, 7, 8, 10, 8, 7, 5, 3, 4, 5, 7, 8, 7, 5, 5, -1]   // 2027 终幕
    ];
    const note = (phrases[st] || phrases[4])[b % 16];
    if (note >= 0) {
      this.playPluck(scale[note], st === 0 || st === 2 ? 0.14 : 0.12, st === 3 ? 2.6 : 1.8, Math.sin(b * 0.7) * 0.45);
    }
  }
};

// ============================================================================
// 6. 尺寸适配、无头渲染 API 暴露与主循环
// ============================================================================
function resize() {
  if (IS_RENDER_MODE && FIXED_W > 0 && FIXED_H > 0) {
    W = FIXED_W;
    H = FIXED_H;
    dpr = 1;
  } else {
    const rect = glCanvas.parentElement.getBoundingClientRect();
    const isPreviewPortrait = document.body.classList.contains('portrait-preview');
    if (isPreviewPortrait) {
      H = Math.max(480, Math.round(rect.height));
      W = Math.round(H * 9 / 16);
      if (W > rect.width) {
        W = Math.round(rect.width);
        H = Math.round(W * 16 / 9);
      }
    } else {
      W = Math.max(320, Math.round(rect.width));
      H = Math.max(320, Math.round(rect.height));
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  glCanvas.style.width = W + 'px';
  glCanvas.style.height = H + 'px';
  hudCanvas.style.width = W + 'px';
  hudCanvas.style.height = H + 'px';

  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(dpr);
  composer.setSize(W, H);
  bloomPass.setSize(W, H);

  camera.aspect = W / H;
  camera.updateProjectionMatrix();

  hudCanvas.width = Math.round(W * dpr);
  hudCanvas.height = Math.round(H * dpr);
  hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  exportCanvas.width = W;
  exportCanvas.height = H;
}

window.addEventListener('resize', resize);
resize();
resetSimulation(0);

// 暴露给无头 RTX 4060 离线 MP4 渲染脚本的确定性逐帧接口
window.__FISH_DRAGON_API__ = {
  duration: TOTAL_DURATION,
  reset() {
    simTime = 0;
    resetSimulation(0);
  },
  renderAt(targetT, dt) {
    if (targetT <= 0.0001) {
      simTime = 0;
      resetSimulation(0);
      lastFireState = fire.step(0, dt, camera, H > W);
      town.update(0, camera.position, 0, lastFireState.fireGlowColor);
      renderSceneFrame(0);
    } else {
      stepAll(dt);
      renderSceneFrame(Math.min(simTime, TOTAL_DURATION));
    }
  },
  grabJpeg(quality = 0.95) {
    exportCtx.drawImage(glCanvas, 0, 0, W, H);
    exportCtx.drawImage(hudCanvas, 0, 0, W, H);
    return exportCanvas.toDataURL('image/jpeg', quality);
  }
};

// 实时交互主循环
const stageDots = document.querySelectorAll('#stageDots .dot');
const progressFill = document.getElementById('progressFill');
const timeLabel = document.getElementById('timeLabel');

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(Math.min(sec, TOTAL_DURATION)));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

let lastNow = performance.now();
function animate(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
  lastNow = now;
  if (!isPaused) {
    stepAll(dt);
  } else {
    updateDroneCamera(Math.min(simTime, TOTAL_DURATION), 0);
  }
  renderSceneFrame(simTime);

  const st = getStageIdx(simTime);
  stageDots.forEach((d, idx) => d.classList.toggle('active', idx === st));
  if (progressFill) progressFill.style.width = clamp((simTime / TOTAL_DURATION) * 100, 0, 100).toFixed(2) + '%';
  if (timeLabel) timeLabel.textContent = `${fmtTime(simTime)} / 00:58`;

  requestAnimationFrame(animate);
}

if (!IS_RENDER_MODE) {
  requestAnimationFrame(animate);
} else {
  window.__FISH_DRAGON_API__.renderAt(0, 1 / 30);
}

// ============================================================================
// 7. 网页交互绑定（拖拽云台、点击放烟花、画幅切换、自定义古诗与祝福、内置录屏）
// ============================================================================
if (!IS_RENDER_MODE) {
  let dragging = false, moved = false, lx = 0, ly = 0;
  const startHint = document.getElementById('startHint');
  const musicBtn = document.getElementById('musicBtn');

  function enableAudio() {
    if (!audioEngine.enabled) {
      audioEngine.toggle(true);
      musicBtn.classList.add('active');
      startHint.classList.add('hidden');
    }
  }
  startHint.addEventListener('click', (e) => { e.stopPropagation(); enableAudio(); });

  function spawnClickFirework(clientX, clientY) {
    const rect = hudCanvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    const ray = new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
    const target = camera.position.clone().addScaledVector(ray, 72);
    target.y = Math.max(18, target.y);
    const styles = ['cobalt_willow', 'multihue_cluster', 'golden_crash_climax', 'jade_peony'];
    fire.triggerFpvFirework(target.x, target.y, target.z, styles[Math.floor(Math.random() * styles.length)], 1.0, camera.position);
    if (audioEngine.enabled) audioEngine.playBurst(false);
  }

  hudCanvas.addEventListener('mousedown', (e) => { dragging = true; moved = false; lx = e.clientX; ly = e.clientY; });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    if (Math.hypot(dx, dy) > 4) moved = true;
    userYaw = clamp(userYaw - dx * 0.0038, -0.65, 0.65);
    userPitch = clamp(userPitch - dy * 0.003, -0.35, 0.35);
    lx = e.clientX; ly = e.clientY;
  });
  window.addEventListener('mouseup', (e) => {
    if (dragging && !moved) spawnClickFirework(e.clientX, e.clientY);
    dragging = false;
  });

  hudCanvas.addEventListener('wheel', (e) => {
    userFovBias = clamp(userFovBias + e.deltaY * 0.015, -18, 18);
  }, { passive: true });

  stageDots.forEach((dot) => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(dot.getAttribute('data-stage'), 10);
      simTime = STAGE_STARTS[idx];
      userYaw = 0; userPitch = 0;
      resetSimulation(simTime);
    });
  });

  document.getElementById('progressTrack').addEventListener('click', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    simTime = clamp((e.clientX - rect.left) / rect.width, 0, 1) * TOTAL_DURATION;
    resetSimulation(simTime);
  });

  const playPauseBtn = document.getElementById('playPauseBtn');
  playPauseBtn.addEventListener('click', () => {
    isPaused = !isPaused;
    playPauseBtn.innerHTML = isPaused
      ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"></polygon></svg>'
      : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
  });

  document.getElementById('replayBtn').addEventListener('click', () => {
    simTime = 0; isPaused = false; userYaw = 0; userPitch = 0; userFovBias = 0;
    resetSimulation(0);
  });

  musicBtn.addEventListener('click', () => {
    const on = audioEngine.toggle();
    musicBtn.classList.toggle('active', on);
    if (on) startHint.classList.add('hidden');
  });

  const aspectBtn = document.getElementById('aspectBtn');
  const aspectText = document.getElementById('aspectText');
  aspectBtn.addEventListener('click', () => {
    const p = document.body.classList.toggle('portrait-preview');
    aspectBtn.classList.toggle('active', p);
    aspectText.textContent = p ? '电影横屏' : '抖音竖屏';
    resize();
  });

  // 自定义古诗与祝福面板
  const drawer = document.getElementById('editorDrawer');
  const poemPreset = document.getElementById('poemPreset');
  const inpPoem = document.getElementById('inpPoem');
  const inpPoemSource = document.getElementById('inpPoemSource');
  const inpSelfWish = document.getElementById('inpSelfWish');
  const inpAllWishes = document.getElementById('inpAllWishes');
  const inpSignature = document.getElementById('inpSignature');

  function syncEditor() {
    inpPoem.value = `${blessings.poemLine1}，${blessings.poemLine2}`;
    inpPoemSource.value = blessings.poemSource;
    inpSelfWish.value = blessings.selfWish;
    inpAllWishes.value = (blessings.allWishes || []).join('\n');
    inpSignature.value = blessings.signature || '';
  }
  syncEditor();

  document.getElementById('editBtn').addEventListener('click', () => { syncEditor(); drawer.classList.toggle('open'); });
  document.getElementById('closeEditor').addEventListener('click', () => drawer.classList.remove('open'));
  poemPreset.addEventListener('change', () => {
    const p = POEM_PRESETS[parseInt(poemPreset.value, 10)] || POEM_PRESETS[0];
    inpPoem.value = `${p.line1}，${p.line2}`;
    inpPoemSource.value = p.source;
  });
  document.getElementById('applyCustomBtn').addEventListener('click', () => {
    const parts = inpPoem.value.split(/[，,\s]+/).filter(Boolean);
    blessings.poemLine1 = parts[0] || DEFAULT_BLESSINGS.poemLine1;
    blessings.poemLine2 = parts[1] || DEFAULT_BLESSINGS.poemLine2;
    blessings.poemSource = inpPoemSource.value.trim() || DEFAULT_BLESSINGS.poemSource;
    blessings.selfWish = inpSelfWish.value.trim() || DEFAULT_BLESSINGS.selfWish;
    const lines = inpAllWishes.value.split('\n').map(s => s.trim()).filter(Boolean);
    blessings.allWishes = lines.length ? lines : DEFAULT_BLESSINGS.allWishes;
    blessings.signature = inpSignature.value.trim();
    try { localStorage.setItem('fish_dragon_2027_v2_blessings', JSON.stringify(blessings)); } catch {}
    drawer.classList.remove('open');
    simTime = 39.2;
    resetSimulation(39.2);
  });
  document.getElementById('resetCustomBtn').addEventListener('click', () => {
    blessings = JSON.parse(JSON.stringify(DEFAULT_BLESSINGS));
    try { localStorage.removeItem('fish_dragon_2027_v2_blessings'); } catch {}
    syncEditor();
  });

  // 浏览器内一键合图录屏
  const recordBtn = document.getElementById('recordBtn');
  const recordText = document.getElementById('recordText');
  let recorder = null, recTimer = null, recChunks = [];
  recordBtn.addEventListener('click', () => {
    if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
    if (typeof MediaRecorder === 'undefined' || !exportCanvas.captureStream) {
      alert('当前浏览器不支持内置录屏，请直接使用文件夹内已生成的 1080P MP4 成片！');
      return;
    }
    enableAudio();
    simTime = 0; isPaused = false; userYaw = 0; userPitch = 0;
    resetSimulation(0);
    recTimer = setInterval(() => {
      exportCtx.drawImage(glCanvas, 0, 0, W, H);
      exportCtx.drawImage(hudCanvas, 0, 0, W, H);
    }, 33);
    const stream = exportCanvas.captureStream(30);
    if (audioEngine.destNode) audioEngine.destNode.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm';
    recChunks = [];
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
    recorder.ondataavailable = ev => { if (ev.data.size > 0) recChunks.push(ev.data); };
    recorder.onstop = () => {
      clearInterval(recTimer);
      recordBtn.classList.remove('recording');
      recordText.textContent = '录屏';
      const blob = new Blob(recChunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = '2027_上元灯会_打铁花_穿烟花.webm'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    };
    recorder.start(250);
    recordBtn.classList.add('recording');
    recordText.textContent = '停止';
    setTimeout(() => { if (recorder && recorder.state === 'recording') recorder.stop(); }, (TOTAL_DURATION + 0.3) * 1000);
  });
}
