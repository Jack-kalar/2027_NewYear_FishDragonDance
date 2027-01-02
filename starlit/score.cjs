// Silky, velvety cinematic film score + golden black-hole wormhole soundscape (108s, 48kHz stereo).
// ZERO metallic chimes, ZERO plinky bells, ZERO "ding-dang" percussion.
// Built solely from warm low-passed cello/string orchestra, breathy solo Chinese Xiao (legato flute),
// deep muffled festival timpani (dragon act only), and an Interstellar-style golden singularity warp.
const HZ = 48000, PI = Math.PI, TAU = 2 * PI
const { sin, cos, exp, pow, sqrt, min, max, floor, round } = Math
const S = (a, b, t) => { const x = max(0, min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x) }

const midi = m => 440 * pow(2, (m - 69) / 12)
const NOTE = {
  D1:26, G1:31, A1:33, B1:35,
  D2:38, E2:40, Fs2:42, G2:43, A2:45, B2:47,
  Cs3:49, D3:50, E3:52, Fs3:54, G3:55, A3:57, B3:59,
  Cs4:61, D4:62, E4:64, Fs4:66, G4:67, A4:69, B4:71,
  Cs5:73, D5:74, E5:76, Fs5:78, G5:79, A5:81, B5:83
}

let seed = 20270808
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1

function addScore(outL, outR, totalSec = 108) {
  const N = HZ * totalSec
  const dryL = new Float32Array(N)
  const dryR = new Float32Array(N)
  const wetL = new Float32Array(N)
  const wetR = new Float32Array(N)

  function panGains(pan) {
    const a = (pan * 0.5 + 0.5) * (PI * 0.5)
    return [cos(a), sin(a)]
  }

  // 1. Velvety Warm Cello & Orchestral String Section (3-pole warm filter, silky long swells)
  function warmStrings(t0, dur, notes, vel = 0.22, atkSec = 1.8, relSec = 2.4, warmth = 0.42) {
    const off = round(t0 * HZ)
    const len = min(N - off, round((dur + relSec) * HZ))
    if (off >= N || len <= 0) return
    const detune = [-0.0042, -0.0021, -0.0007, 0.0007, 0.0022, 0.0043]
    const pans = [-0.76, -0.45, -0.15, 0.15, 0.45, 0.76]
    const voiceNorm = 1 / sqrt(notes.length * 6)
    for (let ni = 0; ni < notes.length; ni++) {
      const baseF = midi(NOTE[notes[ni]])
      for (let vi = 0; vi < 6; vi++) {
        const f = baseF * (1 + detune[vi])
        const [gL, gR] = panGains(pans[vi])
        const vibRate = 4.4 + 0.21 * vi + 0.13 * ni
        const vibPhase = (ni * 1.9 + vi * 2.1) % TAU
        let ph = rand() * TAU
        let lp1 = 0, lp2 = 0, lp3 = 0
        // Velvety 3-pole cutoff strictly keeps upper harmonics smooth & orchestral (zero shrillness)
        const cut = min(0.16, 0.032 + 0.085 * warmth)
        for (let i = 0; i < len; i++) {
          const idx = off + i
          if (idx < 0) continue
          const u = i / HZ
          const env = S(0, atkSec, u) * (u <= dur ? 1.0 : exp(-(u - dur) / (relSec * 0.42)))
          if (u > dur && env < 1e-4) break
          const vib = 1 + 0.0024 * sin(TAU * vibRate * u + vibPhase) * S(0.5, 1.8, u)
          ph += TAU * f * vib / HZ
          // Warm cello/viola bow spectrum: strong fundamental + gentle 2nd & 3rd
          const raw = sin(ph) + 0.38 * sin(2 * ph + 0.25) + 0.13 * sin(3 * ph + 0.6)
          lp1 += cut * (raw - lp1)
          lp2 += cut * (lp1 - lp2)
          lp3 += cut * (lp2 - lp3)
          const v = lp3 * env * vel * voiceNorm * 0.88
          dryL[idx] += v * gL * 0.52; dryR[idx] += v * gR * 0.52
          wetL[idx] += v * gL * 0.85; wetR[idx] += v * gR * 0.85
        }
      }
    }
  }

  // 2. Breathy Legato Chinese Xiao (Bamboo Flute) — continuous expressive phrasing, zero clicks
  // phrase: array of [startSec, endSec, noteName, velocity]
  function xiaoPhrase(phrase, pan = 0.06, breathiness = 0.11) {
    if (!phrase.length) return
    const tStart = phrase[0][0]
    const tEnd = phrase[phrase.length - 1][1] + 0.6
    const off = round(tStart * HZ)
    const len = min(N - off, round((tEnd - tStart) * HZ))
    if (off >= N || len <= 0) return
    const [gL, gR] = panGains(pan)
    let ph = 0, curF = midi(NOTE[phrase[0][2]])
    let bp1 = 0, bp2 = 0, toneLP = 0
    for (let i = 0; i < len; i++) {
      const idx = off + i
      if (idx < 0) continue
      const t = tStart + i / HZ
      // Find active note in phrase
      let targetF = curF, amp = 0, noteAge = 0
      for (let k = 0; k < phrase.length; k++) {
        const [a, b, nt, vel] = phrase[k]
        if (t >= a && t <= b + 0.35) {
          targetF = midi(NOTE[nt])
          const atk = S(a, a + min(0.32, (b - a) * 0.35), t)
          const rel = t <= b ? 1.0 : exp(-(t - b) / 0.18)
          // Gentle expressive swell in middle of long notes
          const midSwell = 0.82 + 0.22 * sin(PI * max(0, min(1, (t - a) / max(0.01, b - a))))
          amp = max(amp, vel * atk * rel * midSwell)
          noteAge = max(0, t - a)
        }
      }
      if (amp < 1e-5) { toneLP *= 0.99; continue }
      // Smooth portamento glide between legato bamboo flute notes
      curF += 0.00055 * (targetF - curF)
      const vib = 1 + 0.0042 * sin(TAU * 4.9 * t) * S(0.35, 1.1, noteAge)
      ph += TAU * curF * vib / HZ
      // Pure warm flute hollow tone (fundamental + faint airy octave + tiny 3rd)
      const pure = sin(ph) + 0.16 * sin(2 * ph + 0.1) + 0.035 * sin(3 * ph)
      // Band-passed warm bamboo breath air
      const n0 = rand()
      bp1 += 0.095 * (n0 - bp1)
      bp2 += 0.025 * (bp1 - bp2)
      const breath = (bp1 - bp2) * breathiness * (0.7 + 0.5 * sin(ph))
      toneLP += 0.18 * (pure + breath - toneLP)
      const v = toneLP * amp * 0.42
      dryL[idx] += v * gL * 0.48; dryR[idx] += v * gR * 0.48
      wetL[idx] += v * gL * 0.95; wetR[idx] += v * gR * 0.95
    }
  }

  // 3. Ultra-Soft Warm Muffled Festival Timpani / Taiko (dragon majesty only)
  function softDrum(t0, vel = 0.22, pan = 0) {
    const off = round(t0 * HZ)
    const len = min(N - off, round(1.8 * HZ))
    if (off >= N || len <= 0) return
    const [gL, gR] = panGains(pan)
    let ph = 0, lp = 0
    for (let i = 0; i < len; i++) {
      const idx = off + i
      if (idx < 0) continue
      const u = i / HZ
      const freq = 48 + 38 * exp(-u * 12)
      ph += TAU * freq / HZ
      const body = sin(ph) * exp(-u / 0.44)
      lp += 0.025 * (rand() - lp)
      const thump = lp * exp(-u / 0.09) * 0.55
      const atk = S(0, 0.018, u)
      const v = (body + thump) * atk * vel * 0.78
      dryL[idx] += v * gL; dryR[idx] += v * gR
      wetL[idx] += v * gL * 0.45; wetR[idx] += v * gR * 0.45
    }
  }

  // 4. Golden Black-Hole Singularity & Spacetime Wormhole Traversal SFX (playT = 65.5 .. 71.4s)
  function wormholeSfx() {
    const t0 = 65.5, t1 = 71.4
    const off = round(t0 * HZ), len = min(N - off, round((t1 - t0) * HZ))
    let ph1 = 0, ph2 = 0, ph3 = 0
    let wL1 = 0, wL2 = 0, wR1 = 0, wR2 = 0
    for (let i = 0; i < len; i++) {
      const idx = off + i
      const t = t0 + i / HZ
      // Gravity pull builds 65.6 -> 68.8s, breathless horizon dip 69.85 -> 70.12s, supernova exit into Blue Tears 70.12 -> 71.2s
      const pull = S(65.6, 68.8, t) * (1 - S(69.75, 70.02, t))
      const warp = S(68.0, 69.70, t) * (1 - S(69.85, 70.08, t))
      const bloom = S(70.06, 70.30, t) * exp(-max(0, t - 70.30) / 0.85)

      // Rising gravitational sub-bass harmonic choir (D1=36.7Hz -> A1 -> D2)
      const fBase = 36.71 * (1 + 0.5 * warp * warp)
      ph1 += TAU * fBase / HZ
      ph2 += TAU * (fBase * 1.501) / HZ
      ph3 += TAU * (fBase * 2.003) / HZ
      const grav = (sin(ph1) * 0.65 + sin(ph2) * 0.25 + sin(ph3) * 0.14) * (pull * 0.34 + bloom * 0.38)

      // Swirling stereo spacetime wind (band-pass sweeping upward as we enter the wormhole)
      const panSwirl = sin((t - 65.5) * (1.8 + 4.5 * warp))
      const cutHi = 0.015 + 0.14 * warp + 0.09 * bloom
      const cutLo = 0.004 + 0.025 * warp
      const nL = rand(), nR = rand()
      wL1 += cutHi * (nL - wL1); wL2 += cutLo * (wL1 - wL2)
      wR1 += cutHi * (nR - wR1); wR2 += cutLo * (wR1 - wR2)
      const windEnv = (0.14 * pull + 0.42 * warp + 0.26 * bloom)
      const sL = (wL1 - wL2) * windEnv * (0.75 + 0.25 * panSwirl)
      const sR = (wR1 - wR2) * windEnv * (0.75 - 0.25 * panSwirl)

      dryL[idx] += grav * 0.85 + sL * 0.55
      dryR[idx] += grav * 0.85 + sR * 0.55
      wetL[idx] += grav * 0.40 + sL * 0.85
      wetR[idx] += grav * 0.40 + sR * 0.85
    }
  }

  // =========================================================================
  // ACT 1 (0 - 13s): TELESCOPE & OPENING GOLDEN SHELLS — Warm Nostalgic Breath
  // =========================================================================
  warmStrings(0.2, 7.6, ['D2', 'A2', 'D3', 'Fs3'], 0.14, 2.2, 2.6, 0.30)
  warmStrings(7.6, 5.6, ['G2', 'D3', 'A3', 'B3'], 0.19, 1.8, 2.4, 0.42)
  // Quiet breathy Xiao answering the first golden fireworks (t=3.4..11.8s)
  xiaoPhrase([
    [3.6, 5.5, 'Fs4', 0.16],
    [5.4, 7.1, 'E4', 0.14],
    [7.0, 9.2, 'D4', 0.15],
    [9.4, 11.4, 'A4', 0.18],
    [11.3, 12.9, 'B4', 0.19]
  ], 0.12, 0.13)

  // =========================================================================
  // ACT 2 (13 - 27.9s): RIVER FLIGHT, BLUE METEOR RAIN & SEVEN-COLOR CLOUD
  // =========================================================================
  warmStrings(13.0, 4.4, ['D2', 'A2', 'D3', 'Fs4', 'A4'], 0.25, 1.4, 2.0, 0.56)
  warmStrings(16.6, 3.6, ['B2', 'Fs3', 'D4', 'A4'], 0.24, 1.2, 2.0, 0.52)
  // Blooming 7-color auspicious cloud opens at playT=19.4s!
  warmStrings(19.2, 5.0, ['G2', 'D3', 'B3', 'Fs4', 'A4', 'D5'], 0.30, 1.3, 2.4, 0.72)
  warmStrings(23.6, 4.4, ['A2', 'E3', 'A3', 'D4', 'Fs4'], 0.22, 1.4, 2.4, 0.48)

  xiaoPhrase([
    [13.4, 15.2, 'D5', 0.22],
    [15.1, 16.5, 'A4', 0.20],
    [16.4, 18.0, 'B4', 0.21],
    [17.9, 19.4, 'D5', 0.24],
    [19.4, 21.8, 'Fs5', 0.27],
    [21.7, 23.3, 'E5', 0.23],
    [23.2, 25.2, 'D5', 0.20],
    [25.1, 27.2, 'A4', 0.16]
  ], -0.08, 0.12)

  // =========================================================================
  // ACT 3 (27.9 - 40.0s): LOWER TELESCOPE -> LUMINOUS JELLYFISH SHOAL
  // =========================================================================
  warmStrings(27.9, 3.4, ['D2', 'A2', 'E3', 'Fs4'], 0.18, 1.2, 2.2, 0.38)
  warmStrings(30.6, 5.0, ['G2', 'D3', 'B3', 'D4', 'Fs4'], 0.24, 1.4, 2.2, 0.52)
  warmStrings(35.0, 4.6, ['E2', 'B2', 'G3', 'D4', 'Fs4'], 0.22, 1.4, 1.8, 0.50)

  xiaoPhrase([
    [31.2, 33.1, 'B4', 0.20],
    [33.0, 34.8, 'D5', 0.22],
    [34.7, 36.8, 'E5', 0.21],
    [36.7, 38.8, 'D5', 0.18]
  ], 0.10, 0.13)

  // =========================================================================
  // ACT 4 (40.0 - 49.0s): MASSIVE GOLDEN BURST & SAPPHIRE SKYFALL WATERFALL
  // =========================================================================
  warmStrings(40.3, 4.8, ['D2', 'A2', 'Fs3', 'A3', 'D4', 'A4'], 0.28, 1.1, 2.4, 0.68)
  warmStrings(44.4, 4.8, ['B2', 'Fs3', 'A3', 'D4', 'Fs4'], 0.21, 1.3, 2.6, 0.48)
  xiaoPhrase([
    [41.2, 43.4, 'A5', 0.21],
    [43.3, 45.4, 'Fs5', 0.19],
    [45.3, 47.6, 'E5', 0.16]
  ], -0.10, 0.14)

  // =========================================================================
  // ACT 5 (49.0 - 59.1s): BOY & GOLDEN KOI — Whisper-Soft Tender Intimacy
  // (Drops gently under boy's voice line "它游过来了。" at 53.95..55.02s!)
  // =========================================================================
  warmStrings(49.2, 5.4, ['G2', 'D3', 'A3', 'B3'], 0.14, 1.8, 2.4, 0.28)
  warmStrings(54.8, 4.5, ['D2', 'A2', 'D3', 'Fs4', 'A4'], 0.22, 1.6, 2.0, 0.48)
  // Tender breathy Xiao before his line, then blooming softly as he smiles!
  xiaoPhrase([
    [50.0, 51.8, 'D5', 0.17],
    [51.7, 53.4, 'E5', 0.16]
  ], 0.14, 0.15)
  xiaoPhrase([
    [55.35, 57.1, 'Fs5', 0.21],
    [57.0, 58.9, 'A5', 0.25]
  ], 0.12, 0.13)

  // =========================================================================
  // ACT 6 (59.1 - 70.1s): CELESTIAL DRAGON -> GOLDEN BLACK HOLE WARP
  // =========================================================================
  warmStrings(59.1, 3.2, ['D2', 'A2', 'D3', 'Fs3', 'A4', 'D5'], 0.34, 0.9, 1.8, 0.80)
  warmStrings(61.9, 2.8, ['G2', 'D3', 'G3', 'B4', 'D5'], 0.35, 0.8, 1.8, 0.84)
  warmStrings(64.4, 2.8, ['B2', 'Fs3', 'B3', 'D4', 'Fs4', 'A4'], 0.36, 0.8, 1.8, 0.86)
  // Rising tense suspension as dragon dives into the golden black hole (66.6..70.0s)
  warmStrings(66.6, 3.4, ['A1', 'A2', 'E3', 'A3', 'D4', 'E4'], 0.34, 0.8, 0.9, 0.82)

  // Deep velvety festival drum heartbeats during dragon coils
  for (const [dt, dv, dp] of [
    [59.2, 0.25, 0.0], [60.7, 0.18, -0.22], [62.0, 0.26, 0.0], [63.4, 0.19, 0.22],
    [64.6, 0.27, 0.0], [66.0, 0.20, -0.18]
  ]) softDrum(dt, dv, dp)

  xiaoPhrase([
    [59.4, 61.0, 'D5', 0.27],
    [60.9, 62.3, 'Fs5', 0.28],
    [62.2, 64.0, 'A5', 0.30],
    [63.9, 65.5, 'B5', 0.28],
    [65.4, 67.1, 'A5', 0.26],
    [67.0, 68.7, 'E5', 0.22]
  ], -0.06, 0.11)

  // Interstellar-inspired Golden Black-Hole Wormhole Traversal SFX (65.5..71.4s)
  wormholeSfx()

  // =========================================================================
  // ACT 6.5 (70.2 - 75.2s): FULL-SCREEN "BLUE TEARS" FIREWORKS BLOOM
  // =========================================================================
  warmStrings(70.25, 2.8, ['G2', 'D3', 'B3', 'Fs4', 'A4', 'D5'], 0.34, 0.55, 2.0, 0.84)
  warmStrings(72.6,  2.8, ['E2', 'B2', 'G3', 'D4', 'Fs4', 'A4'], 0.31, 0.85, 2.2, 0.74)
  xiaoPhrase([
    [70.8, 72.8, 'B5', 0.26],
    [72.7, 74.9, 'A5', 0.24]
  ], 0.10, 0.13)

  // =========================================================================
  // ACT 7 (75.2 - 96.0s): 2027 LITERARY BLESSINGS — Grand Warm Lyrical Anthem
  // Exact chapter alignment: 75.20 | 79.15 | 83.10 | 87.05 | 91.00 - 96.00s
  // =========================================================================
  warmStrings(75.20, 4.3, ['D2', 'A2', 'D3', 'Fs4', 'A4', 'D5'], 0.34, 0.7, 2.1, 0.80)
  warmStrings(79.15, 4.3, ['B2', 'Fs3', 'D4', 'A4', 'B4'], 0.31, 0.9, 2.1, 0.72)
  warmStrings(83.10, 4.3, ['G2', 'D3', 'B3', 'Fs4', 'A4', 'D5'], 0.32, 0.9, 2.1, 0.76)
  warmStrings(87.05, 4.3, ['A2', 'E3', 'G3', 'D4', 'Fs4', 'A4'], 0.31, 0.9, 2.1, 0.70)
  warmStrings(91.00, 5.8, ['D2', 'A2', 'D3', 'Fs3', 'A4', 'E5', 'Fs5'], 0.34, 1.0, 3.8, 0.82)

  // Soulful slow Chinese Xiao singing gracefully over all 5 poetic blessings
  xiaoPhrase([
    [75.5, 77.5, 'A5', 0.25], [77.4, 79.0, 'Fs5', 0.23],
    [79.2, 81.2, 'E5', 0.23], [81.1, 82.9, 'Fs5', 0.24],
    [83.2, 85.2, 'A5', 0.26], [85.1, 86.9, 'B5', 0.25],
    [87.2, 89.2, 'A5', 0.24], [89.1, 90.9, 'Fs5', 0.23],
    [91.1, 93.4, 'D5', 0.25], [93.3, 95.6, 'E5', 0.20]
  ], 0.08, 0.13)

  // =========================================================================
  // ACT 8 (96.0 - 108.0s): WEB EDITION GOLDEN METEOR EPILOGUE — Serene Peace
  // =========================================================================
  warmStrings(96.0, 10.2, ['D2', 'A2', 'D3', 'Fs4', 'A4'], 0.22, 1.8, 4.2, 0.42)
  xiaoPhrase([
    [97.2, 100.2, 'Fs5', 0.18],
    [100.1, 103.2, 'E5', 0.16],
    [103.1, 106.4, 'D5', 0.14]
  ], -0.06, 0.15)

  // =========================================================================
  // SILKY CONCERT-HALL STEREO REVERB (4-channel damped FDN, ultra-warm tail)
  // =========================================================================
  const dLens = [2111, 2909, 4127, 5413] // 44ms, 61ms, 86ms, 113ms lush hall
  const dBufs = dLens.map(n => new Float32Array(n))
  const dPtrs = [0, 0, 0, 0]
  const dLP = [0, 0, 0, 0]
  const fb = 0.74, damp = 0.26 // darker, warmer reverb damping (zero metallic ring!)
  const revL = new Float32Array(N), revR = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const inL = wetL[i], inR = wetR[i]
    const y0 = dBufs[0][dPtrs[0]], y1 = dBufs[1][dPtrs[1]]
    const y2 = dBufs[2][dPtrs[2]], y3 = dBufs[3][dPtrs[3]]
    const m0 = 0.5 * (y0 + y1 + y2 + y3)
    const m1 = 0.5 * (y0 - y1 + y2 - y3)
    const m2 = 0.5 * (y0 + y1 - y2 - y3)
    const m3 = 0.5 * (y0 - y1 - y2 + y3)
    const inputs = [m0 * fb + inL * 0.5, m1 * fb + inR * 0.5, m2 * fb + inL * 0.5, m3 * fb + inR * 0.5]
    for (let c = 0; c < 4; c++) {
      dLP[c] += damp * (inputs[c] - dLP[c])
      dBufs[c][dPtrs[c]] = dLP[c]
      dPtrs[c] = (dPtrs[c] + 1) % dLens[c]
    }
    revL[i] = (y0 + y2) * 0.44
    revR[i] = (y1 + y3) * 0.44
  }

  // Sum smoothly into main bus, ducking subtly under the retimed children's voices & massive 40s shell!
  for (let i = 0; i < N; i++) {
    const t = i / HZ
    const blastDuck = 1 - 0.34 * exp(-pow((t - 40.08) / 0.55, 2))
    const line1Duck = 1 - 0.32 * S(0.0, 0.10, t) * (1 - S(2.15, 2.75, t)) - 0.12 * S(2.80, 3.15, t) * (1 - S(5.75, 6.40, t))
    const line2Duck = 1 - 0.36 * S(51.45, 51.85, t) * (1 - S(55.85, 56.60, t))
    const master = 1.05 * blastDuck * line1Duck * line2Duck * S(0, 0.25, t)
    outL[i] += (dryL[i] + revL[i] * 0.65) * master
    outR[i] += (dryR[i] + revR[i] * 0.65) * master
  }
}

module.exports = { addScore }
