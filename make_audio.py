# -*- coding: utf-8 -*-
"""
《青玉案 · 2027 一夜鱼龙舞》V2 — 四幕一镜到底毫秒级同步立体声配乐与特效音合成器
采样率: 48,000 Hz · 16-bit Stereo WAV · 58.0 秒
精确同步 V2 四幕时间轴:
  00:00 - 00:15  第一幕 · 上元灯会人头攒动（盛唐宋韵古筝、玉磬、灯会鼓点与远景礼花）
  00:15 - 00:27  第二幕 · 千年非遗旋转打铁花（疾风堂鼓、旋风火壶呼啸、8 轮 1600°C 熔金撞击与星雨滋啦）
  00:27 - 00:39  第三幕 · 穿越机“炸机视角”穿烟花（高燃爬升风啸、蓝烟/彩暴/鎏金贴脸爆破与冲击波、冲出星海骤静升华）
  00:39 - 00:58  第四幕 · 夜空敬己一诗与 2027 终幕同庆（深情独奏古筝、跨年古钟、侧翼礼花与温暖收尾）
"""

import math
import os
import wave
import numpy as np

SR = 48000
DURATION = 58.0
N_SAMPLES = int(SR * DURATION)

PENTA_SCALE = [
    146.83, 164.81, 185.00, 220.00, 246.94,
    293.66, 329.63, 369.99, 440.00, 493.88,
    587.33, 659.25, 739.99, 880.00, 987.77,
    1174.66, 1318.51, 1479.98,
]


def pan_gains(pan: float):
    p = max(-1.0, min(1.0, pan))
    ang = (p + 1.0) * math.pi * 0.25
    return math.cos(ang), math.sin(ang)


def mix_stereo(buf_l, buf_r, start_sec, sig, gain=1.0, pan=0.0):
    i0 = int(start_sec * SR)
    if i0 >= N_SAMPLES:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(len(sig), N_SAMPLES - i0)
    if n <= 0:
        return
    gl, gr = pan_gains(pan)
    buf_l[i0:i0 + n] += sig[:n] * (gain * gl)
    buf_r[i0:i0 + n] += sig[:n] * (gain * gr)


def one_pole_lp(x, cutoff_hz):
    freqs = np.fft.rfftfreq(len(x), 1.0 / SR)
    spec = np.fft.rfft(x)
    resp = 1.0 / np.sqrt(1.0 + (freqs / max(20.0, cutoff_hz)) ** 4)
    return np.fft.irfft(spec * resp, n=len(x))


def bandpass_fft(x, lo_hz, hi_hz):
    freqs = np.fft.rfftfreq(len(x), 1.0 / SR)
    spec = np.fft.rfft(x)
    hi_r = 1.0 / np.sqrt(1.0 + (freqs / max(50.0, hi_hz)) ** 4)
    lo_r = 1.0 / np.sqrt(1.0 + (max(20.0, lo_hz) / np.maximum(1.0, freqs)) ** 4)
    return np.fft.irfft(spec * hi_r * lo_r, n=len(x))


def synth_guzheng(freq, dur=2.2, bright=1.0, vibrato=True):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    vib = (1.0 + 0.0038 * np.sin(2.0 * np.pi * 5.2 * t) * np.minimum(1.0, t / 0.35)) if vibrato else 1.0
    phase = 2.0 * np.pi * freq * np.cumsum(vib if isinstance(vib, np.ndarray) else np.ones(n)) / SR
    sig = np.zeros(n, dtype=np.float64)
    for h, amp, dec in [(1.0, 1.0, 1.35), (2.0, 0.44 * bright, 2.2), (3.0, 0.24 * bright, 3.4), (4.01, 0.12 * bright, 4.8)]:
        if freq * h < SR * 0.42:
            sig += amp * np.sin(phase * h) * np.exp(-dec * t)
    sig += 0.16 * bright * np.sin(2.0 * np.pi * freq * 3.5 * t) * np.exp(-110.0 * t)
    return sig * np.minimum(1.0, t / 0.0055) * np.clip((dur - t) / 0.08, 0.0, 1.0)


def synth_jade_chime(freq, dur=2.8):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    sig = (
        np.sin(2 * np.pi * freq * t) * np.exp(-1.2 * t)
        + 0.32 * np.sin(2 * np.pi * freq * 2.756 * t) * np.exp(-2.8 * t)
        + 0.14 * np.sin(2 * np.pi * freq * 5.404 * t) * np.exp(-5.0 * t)
    )
    return sig * np.minimum(1.0, t / 0.004) * np.clip((dur - t) / 0.08, 0.0, 1.0)


def synth_bell_drum(bell_freq=146.83, dur=3.8):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    drum_f = 42.0 + 78.0 * np.exp(-11.0 * t)
    drum = np.sin(2.0 * np.pi * np.cumsum(drum_f) / SR) * np.exp(-3.4 * t) * 0.92
    bell = (
        0.52 * np.sin(2 * np.pi * bell_freq * t) * np.exp(-0.95 * t)
        + 0.28 * np.sin(2 * np.pi * bell_freq * 2.005 * t) * np.exp(-1.55 * t)
        + 0.16 * np.sin(2 * np.pi * bell_freq * 2.99 * t) * np.exp(-2.3 * t)
    )
    return (drum + bell) * np.minimum(1.0, t / 0.006) * np.clip((dur - t) / 0.12, 0.0, 1.0)


def synth_taiko(pitch=68.0, dur=0.72):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = pitch * 0.62 + pitch * 1.15 * np.exp(-16.0 * t)
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-5.6 * t) + 0.22 * np.sin(ph * 1.52) * np.exp(-14.0 * t)) * np.minimum(1.0, t / 0.004)


def synth_datiehua_sfx(seed=1, power=1.0):
    dur = 2.4
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(seed)
    f = 48.0 + 135.0 * np.exp(-24.0 * t)
    thwack = np.sin(2.0 * np.pi * np.cumsum(f) / SR) * np.exp(-11.0 * t) * 0.72
    whoosh = bandpass_fft(rng.standard_normal(n), 320, 1850) * np.minimum(1.0, t / 0.04) * np.exp(-3.4 * t) * 0.66
    raw = rng.standard_normal(n)
    pops = (np.abs(raw) > 2.32).astype(np.float64) * np.sign(raw) * (np.abs(raw) - 2.0)
    crackle = bandpass_fft(pops * 0.85 + raw * 0.24, 1900, 9600)
    sizzle = crackle * np.clip((t - 0.05) / 0.12, 0.0, 1.0) * np.exp(-1.4 * np.maximum(0.0, t - 0.16)) * 0.80
    return (thwack + whoosh + sizzle) * power * np.clip((dur - t) / 0.12, 0.0, 1.0)


def synth_fire_spin_bed(dur=11.6):
    """第二幕 15.2s-26.8s 持续旋转火壶风啸与漫天细碎火星底噪"""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(1520)
    env = np.minimum(1.0, t / 1.2) * np.clip((dur - t) / 1.4, 0.0, 1.0)
    mod_l = 0.65 + 0.35 * np.sin(2.0 * np.pi * 1.15 * t)
    mod_r = 0.65 + 0.35 * np.sin(2.0 * np.pi * 1.15 * t + math.pi * 0.85)
    raw = rng.standard_normal(n)
    swirl = bandpass_fft(raw, 280, 1400) * 0.28 + bandpass_fft((np.abs(raw) > 2.6) * raw, 2400, 9000) * 0.35
    return swirl * env * mod_l, swirl * env * mod_r


def synth_firework_boom(seed=1, power=1.0, flythrough=False, is_crash=False):
    dur = 2.8 if is_crash else 2.5
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(seed)

    f_sub = 26.0 + (108.0 if is_crash else (92.0 if flythrough else 74.0)) * np.exp(-13.0 * t)
    boom = np.sin(2.0 * np.pi * np.cumsum(f_sub) / SR) * np.exp(-3.8 * t) * (1.28 if is_crash else (1.02 if flythrough else 0.78))

    burst = one_pole_lp(rng.standard_normal(n), 1300 if flythrough else 850) * np.minimum(1.0, t / 0.006) * np.exp(-5.0 * t) * (1.05 if is_crash else 0.82)

    raw = rng.standard_normal(n)
    sparks = (np.abs(raw) > 2.48).astype(np.float64) * raw
    tail = bandpass_fft(sparks * 0.75 + raw * 0.16, 2200, 10500) * np.clip((t - 0.16) / 0.22, 0.0, 1.0) * np.exp(-1.3 * np.maximum(0.0, t - 0.32)) * 0.58

    fly = np.zeros(n, dtype=np.float64)
    if flythrough:
        wind_peak = 0.52 if is_crash else 0.62
        fly = bandpass_fft(rng.standard_normal(n), 240, 1950) * np.exp(-((t - wind_peak) / 0.26) ** 2) * (0.78 if is_crash else 0.55)

    return (boom + burst + tail + fly) * power * np.clip((dur - t) / 0.12, 0.0, 1.0)


def add_glissando(buf_l, buf_r, start_sec, direction="up", count=13, span=0.62, gain=0.15):
    idxs = list(range(4, 4 + count)) if direction == "up" else list(range(4 + count - 1, 3, -1))
    for k, idx in enumerate(idxs):
        idx = max(0, min(len(PENTA_SCALE) - 1, idx))
        dt = (k / max(1, len(idxs) - 1)) * span
        pan = -0.55 + (k / max(1, len(idxs) - 1)) * 1.1
        mix_stereo(buf_l, buf_r, start_sec + dt, synth_guzheng(PENTA_SCALE[idx], dur=1.7, bright=1.15, vibrato=False),
                   gain=gain * (0.72 + 0.28 * (k / len(idxs))), pan=pan)


def build_pads(buf_l, buf_r):
    chords = [
        (0.0, 15.4, [146.83, 220.00, 293.66, 369.99, 440.00], 0.125),     # 第一幕 上元灯会温暖繁华
        (14.8, 27.4, [123.47, 185.00, 293.66, 440.00], 0.145),            # 第二幕 打铁花炽烈
        (26.8, 39.2, [196.00, 293.66, 369.99, 493.88, 587.33], 0.155),    # 第三幕 穿云破火高燃
        (38.6, 47.2, [110.00, 164.81, 293.66, 369.99], 0.135),            # 第四幕上 敬己一诗辽阔深情
        (46.5, 58.0, [146.83, 220.00, 293.66, 369.99, 587.33], 0.155),    # 第四幕下 2027 圆满华章
    ]
    for s, e, freqs, vol in chords:
        dur = e - s
        n = int(dur * SR)
        t = np.arange(n, dtype=np.float64) / SR
        env = np.minimum(1.0, t / 1.4) * np.clip((dur - t) / 1.6, 0.0, 1.0)
        pl = np.zeros(n, dtype=np.float64)
        pr = np.zeros(n, dtype=np.float64)
        for idx, f in enumerate(freqs):
            det = 1.0 + (idx - len(freqs) * 0.5) * 0.0018
            w = 1.0 / (1.0 + idx * 0.25)
            pl += (np.sin(2 * np.pi * f * det * t) + 0.18 * np.sin(4 * np.pi * f * det * t)) * w
            pr += (np.sin(2 * np.pi * f / det * t + 0.4) + 0.18 * np.sin(4 * np.pi * f / det * t + 0.4)) * w
        norm = max(1.0, len(freqs) * 0.72)
        i0 = int(s * SR)
        m = min(n, N_SAMPLES - i0)
        buf_l[i0:i0 + m] += (pl[:m] / norm) * env[:m] * vol
        buf_r[i0:i0 + m] += (pr[:m] / norm) * env[:m] * vol


def apply_reverb(buf_l, buf_r):
    ol, or_ = buf_l.copy(), buf_r.copy()
    for ds, dec, cross in [(0.067, 0.20, True), (0.131, 0.14, False), (0.223, 0.10, True), (0.351, 0.065, False)]:
        d = int(ds * SR)
        if d < N_SAMPLES:
            if cross:
                ol[d:] += buf_r[:-d] * dec
                or_[d:] += buf_l[:-d] * dec
            else:
                ol[d:] += buf_l[:-d] * dec
                or_[d:] += buf_r[:-d] * dec
    return ol, or_


def generate_soundtrack(out_wav_path):
    buf_l = np.zeros(N_SAMPLES, dtype=np.float64)
    buf_r = np.zeros(N_SAMPLES, dtype=np.float64)

    build_pads(buf_l, buf_r)

    # 1. 四幕演进国风古筝 + 玉磬 + 堂鼓节拍
    beat = 0.42
    sections = [
        (0.2, 14.8, [10, 11, 12, 14, 15, 14, 12, 11, 10, 12, 13, 15, 14, 12, 10, 8], 0.18, 4, 4),   # 上元灯会热闹欢欣
        (15.0, 26.8, [5, 8, 10, 12, 13, 12, 10, 8, 7, 9, 12, 13, 15, 13, 12, 10], 0.19, 2, 8),      # 旋转打铁花疾鼓高燃
        (27.0, 36.2, [10, 12, 13, 15, 13, 12, 14, 15, 13, 12, 10, 12, 13, 15, 14, 13], 0.20, 2, 6), # 穿烟花冲刺高潮
        (39.0, 46.6, [8, -1, 10, 12, 13, -1, 12, 10, 9, -1, 10, 12, 10, -1, 8, 7], 0.19, 0, 6),     # 冲出星海 · 敬己一诗
        (46.8, 55.8, [10, 12, 13, 15, 13, 12, 10, 8, 9, 10, 12, 13, 12, 10, 10, -1], 0.19, 4, 4),   # 2027 祝福终幕
    ]
    for s, e, notes, vol, drum_step, chime_step in sections:
        k = 0
        t = s
        while t < e:
            ni = notes[k % len(notes)]
            if ni >= 0:
                pan = math.sin(k * 0.65) * 0.42
                dur = 2.6 if s >= 38.5 else 1.85
                mix_stereo(buf_l, buf_r, t, synth_guzheng(PENTA_SCALE[ni], dur=dur, bright=1.08), gain=vol, pan=pan)
                if k % 4 == 0:
                    mix_stereo(buf_l, buf_r, t, synth_guzheng(PENTA_SCALE[max(0, ni - 5)], dur=2.4, bright=0.72, vibrato=False),
                               gain=vol * 0.72, pan=-pan * 0.5)
                if chime_step > 0 and k % chime_step == 0:
                    mix_stereo(buf_l, buf_r, t, synth_jade_chime(PENTA_SCALE[min(len(PENTA_SCALE) - 1, ni + 5)], dur=2.5),
                               gain=vol * 0.34, pan=-pan * 0.7)
            if drum_step > 0 and k % drum_step == 0:
                mix_stereo(buf_l, buf_r, t, synth_taiko(64.0 if k % 4 == 0 else 86.0), gain=0.20 if k % 4 == 0 else 0.12)
            k += 1
            t += beat

    # 2. 华彩转场刮奏与跨年古钟
    add_glissando(buf_l, buf_r, 14.55, "up", 13, 0.60, gain=0.16)
    add_glissando(buf_l, buf_r, 26.55, "up", 14, 0.55, gain=0.17)
    add_glissando(buf_l, buf_r, 38.35, "down", 12, 0.70, gain=0.15)
    add_glissando(buf_l, buf_r, 46.30, "up", 14, 0.68, gain=0.18)

    mix_stereo(buf_l, buf_r, 15.00, synth_bell_drum(146.83), gain=0.34)
    mix_stereo(buf_l, buf_r, 27.00, synth_bell_drum(164.81), gain=0.34)
    mix_stereo(buf_l, buf_r, 39.00, synth_bell_drum(146.83), gain=0.30)
    mix_stereo(buf_l, buf_r, 46.80, synth_bell_drum(220.00), gain=0.38)
    mix_stereo(buf_l, buf_r, 55.60, synth_jade_chime(587.33, dur=2.3), gain=0.17, pan=-0.25)
    mix_stereo(buf_l, buf_r, 56.05, synth_jade_chime(880.00, dur=1.9), gain=0.14, pan=0.25)

    # 3. 第二幕旋转火壶立体声旋风铺底 (15.2s - 26.8s)
    spin_l, spin_r = synth_fire_spin_bed(11.6)
    i0 = int(15.2 * SR)
    m = min(len(spin_l), N_SAMPLES - i0)
    buf_l[i0:i0 + m] += spin_l[:m] * 0.28
    buf_r[i0:i0 + m] += spin_r[:m] * 0.28

    # 4. 精确同步 src/main.js TIMELINE_EVENTS 的所有打铁花与烟花音效！
    # 第一幕远景礼花
    mix_stereo(buf_l, buf_r, 5.50, synth_firework_boom(55, 0.72, False), gain=0.26, pan=-0.45)
    mix_stereo(buf_l, buf_r, 10.60, synth_firework_boom(106, 0.72, False), gain=0.26, pan=0.45)

    # 第二幕旋转打铁花 8 轮炽烈爆发
    dt_cues = [
        (15.80, 0.0, 1.05),
        (17.20, -0.5, 0.90), (17.24, 0.5, 0.90),
        (18.60, 0.0, 1.25),
        (19.95, -0.55, 0.85), (19.98, 0.0, 1.15), (20.02, 0.55, 0.85),
        (21.40, 0.0, 1.28),
        (22.75, -0.48, 0.95), (22.79, 0.48, 0.95),
        (24.10, -0.58, 0.92), (24.13, 0.0, 1.35), (24.16, 0.58, 0.92),
        (25.55, 0.0, 1.20),
    ]
    for idx, (ts, pan, pwr) in enumerate(dt_cues):
        mix_stereo(buf_l, buf_r, ts, synth_datiehua_sfx(300 + idx, pwr), gain=0.34, pan=pan)

    # 第三幕穿越机“炸机视角”连续穿烟花（含近镜气浪与 35.4s 终极震撼炸机冲击波！）
    fw_cues = [
        (27.60, -0.45, 0.90, False, False), (27.64, 0.45, 0.90, False, False),
        (29.10, 0.05, 1.26, True, False),   # 钴蓝冰白烟云核心穿越！
        (31.35, -0.05, 1.30, True, False),  # 多色星暴隧道穿越！
        (33.45, 0.08, 1.22, True, False),   # RGB 烟云穿越！
        (35.40, 0.00, 1.50, True, True),    # 终极“炸机瞬间”鎏金锦冠贴脸冲击！
        (36.85, -0.52, 0.78, False, False), (36.89, 0.52, 0.78, False, False),
        # 第四幕夜空优雅侧翼礼花
        (40.00, -0.55, 0.65, False, False), (40.04, 0.55, 0.65, False, False),
        (43.30, -0.50, 0.60, False, False),
        (47.20, -0.55, 0.85, False, False), (47.24, 0.55, 0.85, False, False),
        (50.25, -0.52, 0.78, False, False), (50.29, 0.52, 0.78, False, False),
        (53.35, -0.55, 0.80, False, False), (53.39, 0.55, 0.80, False, False),
        (55.60, -0.48, 0.70, False, False), (55.64, 0.48, 0.70, False, False),
    ]
    for idx, (ts, pan, pwr, fly, crash) in enumerate(fw_cues):
        mix_stereo(buf_l, buf_r, ts, synth_firework_boom(700 + idx, pwr, fly, crash), gain=0.35, pan=pan)

    # 5. 江天夜空自然混响 + 温暖母带软限幅
    ol, or_ = apply_reverb(buf_l, buf_r)
    t_all = np.arange(N_SAMPLES, dtype=np.float64) / SR
    env = np.minimum(1.0, t_all / 0.55) * (np.clip((DURATION - t_all) / 2.2, 0.0, 1.0) ** 1.4)
    ol = np.tanh(ol * env * 1.15)
    or_ = np.tanh(or_ * env * 1.15)
    peak = max(1e-6, float(np.max(np.abs(ol))), float(np.max(np.abs(or_))))
    scale = 0.89 / peak
    ol *= scale
    or_ *= scale

    pcm = np.empty((N_SAMPLES, 2), dtype=np.int16)
    pcm[:, 0] = np.clip(ol * 32767.0, -32767, 32767).astype(np.int16)
    pcm[:, 1] = np.clip(or_ * 32767.0, -32767, 32767).astype(np.int16)

    with wave.open(out_wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    rms_db = 20.0 * math.log10(float(np.sqrt(np.mean(ol ** 2 + or_ ** 2) * 0.5)) + 1e-9)
    print(f"V2_AUDIO_READY: {out_wav_path} | duration={DURATION:.1f}s | peak=-1.0dBFS | rms={rms_db:.1f}dBFS")


if __name__ == "__main__":
    generate_soundtrack(os.path.join(os.path.dirname(os.path.abspath(__file__)), "soundtrack_2027.wav"))
