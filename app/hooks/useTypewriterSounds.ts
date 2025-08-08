import { useCallback, useRef } from "react";

type Nullable<T> = T | null;

/**
 * Classic-typewriter SFX dialled to match **035385_long-sound-typewriter-76388.mp3**
 *
 * Key thock ➜ 4.5 kHz click / 92 Hz thud / 65 ms decay<br/>
 * Key-up ➜ 5.2 kHz tick / 30 ms<br/>
 * Backspace ➜ airy sweep + deep body hit<br/>
 * Carriage slide ➜ short gritty scrape<br/>
 * Carriage return bell ➜ unchanged<br/>
 * All sounds run through a built-in IR for subtle chassis resonance.
 */
export function useTypewriterSounds() {
  /* ─────────────── context helpers ─────────────── */

  const audioContextRef = useRef<Nullable<AudioContext>>(null);
  const bodyConvolverRef = useRef<Nullable<ConvolverNode>>(null);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioContextRef.current) {
      const Ctor =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return null;
      audioContextRef.current = new Ctor();
    }
    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume().catch(() => {});
    }
    return audioContextRef.current;
  }, []);

  /* ─────────────── body IR (slightly shorter, brighter) ─────────────── */

  const getBodyConvolver = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return null;
    if (bodyConvolverRef.current) return bodyConvolverRef.current;

    const dur = 0.14; // shorter tail than previous version
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const decay = Math.pow(1 - t, 2.4); // faster fade
        const lowBody =
          Math.sin(2 * Math.PI * 190 * (i / ctx.sampleRate)) * 0.17 +
          Math.sin(2 * Math.PI * 380 * (i / ctx.sampleRate)) * 0.1;
        const noise = (Math.random() * 2 - 1) * 0.55;
        data[i] = (noise * 0.6 + lowBody) * decay;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    bodyConvolverRef.current = conv;
    return conv;
  }, [ensureAudioContext]);

  const connectWithBody = (
    ctx: AudioContext,
    node: AudioNode,
    wet = 0.22,
    dry = 1
  ) => {
    const dryG = ctx.createGain();
    dryG.gain.value = dry;
    const wetG = ctx.createGain();
    wetG.gain.value = wet;
    const conv = getBodyConvolver();

    node.connect(dryG);
    dryG.connect(ctx.destination);

    if (conv) {
      node.connect(conv);
      conv.connect(wetG);
      wetG.connect(ctx.destination);
    }
  };

  /* ─────────────── deterministic pan by key position ─────────────── */

  function getPan(ctx: AudioContext, key: string) {
    if (!(ctx as any).createStereoPanner) return null;
    const left = "`12345qwertasdfgzxcvb";
    const right = `67890-=yuiophjklnm,./[]\\;'`;
    const k = key.length === 1 ? key.toLowerCase() : key.toLowerCase();
    let pan = 0;
    if (left.includes(k)) pan = -0.18;
    else if (right.includes(k)) pan = 0.18;
    const p = (ctx as any).createStereoPanner();
    p.pan.value = pan + (Math.random() * 2 - 1) * 0.035; // tiny wobble
    return p as StereoPannerNode;
  }

  /* ─────────────── key thock (main change) ─────────────── */

  const playKeyThock = useCallback(
    (key = "") => {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const rv = (b: number, s: number) => b + (Math.random() * 2 - 1) * s;

      /* hi-freq click: white-noise burst through tight band-pass */
      const clickNoise = ctx.createBufferSource();
      const clickDur = 0.05;
      const len = Math.floor(ctx.sampleRate * clickDur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
      clickNoise.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(rv(5200, 300), now); // centred ≈ 5.2 kHz
      bp.Q.value = 1.1;

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, now);
      clickGain.gain.exponentialRampToValueAtTime(rv(0.28, 0.05), now + 0.004);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + clickDur);

      /* thud: 92 Hz sine */
      const thud = ctx.createOscillator();
      thud.type = "sine";
      const f = rv(92, 4);
      thud.frequency.setValueAtTime(f, now);
      thud.frequency.exponentialRampToValueAtTime(f * 0.75, now + 0.04);

      const thudG = ctx.createGain();
      thudG.gain.setValueAtTime(0.0001, now);
      thudG.gain.exponentialRampToValueAtTime(rv(0.13, 0.025), now + 0.006);
      thudG.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

      /* key-up tick: short 5.2 kHz triangle */
      const rel = ctx.createOscillator();
      rel.type = "triangle";
      rel.frequency.setValueAtTime(rv(5200, 250), now + 0.018);
      const relG = ctx.createGain();
      relG.gain.setValueAtTime(0.0001, now + 0.018);
      relG.gain.exponentialRampToValueAtTime(rv(0.04, 0.01), now + 0.022);
      relG.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      const panner = getPan(ctx, key) ?? ctx.createGain();

      /* wire it up */
      clickNoise.connect(bp);
      bp.connect(clickGain);
      clickGain.connect(panner);

      thud.connect(thudG);
      thudG.connect(panner);

      rel.connect(relG);
      relG.connect(panner);

      const bus = ctx.createGain();
      panner.connect(bus);
      connectWithBody(ctx, bus);

      clickNoise.start(now);
      clickNoise.stop(now + clickDur);
      thud.start(now);
      thud.stop(now + 0.07);
      rel.start(now + 0.018);
      rel.stop(now + 0.05);
    },
    [ensureAudioContext]
  );

  /* ─────────────── return bell (unchanged) ─────────────── */

  const playReturnBell = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bellG = ctx.createGain();
    bellG.gain.setValueAtTime(0.0001, now);
    bellG.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
    bellG.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    const bellLP = ctx.createBiquadFilter();
    bellLP.type = "lowpass";
    bellLP.frequency.setValueAtTime(4500, now);

    const freqs = [988, 1480, 1976]; // B5 + partials
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? "sine" : "triangle";
      o.frequency.setValueAtTime(f * (1 + (Math.random() * 0.01 - 0.005)), now);
      o.connect(bellLP);
      o.start(now);
      o.stop(now + 0.75);
    });

    bellLP.connect(bellG);
    const bus = ctx.createGain();
    bellG.connect(bus);
    connectWithBody(ctx, bus, 0.25, 0.95);
  }, [ensureAudioContext]);

  /* ─────────────── backspace + slide (minor tweaks) ─────────────── */

  const playBackspace = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.15;

    const noise = ctx.createBufferSource();
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const arr = buf.getChannelData(0);
    for (let i = 0; i < len; i++) arr[i] = (Math.random() * 2 - 1) * 0.45;
    noise.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.value = 0.95;
    bp.frequency.linearRampToValueAtTime(900, now + dur * 0.6);

    const shelf = ctx.createBiquadFilter();
    shelf.type = "highshelf";
    shelf.frequency.setValueAtTime(2400, now);
    shelf.gain.setValueAtTime(3, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    /* deep thud */
    const th = ctx.createOscillator();
    th.type = "sine";
    th.frequency.setValueAtTime(80, now);
    th.frequency.exponentialRampToValueAtTime(70, now + 0.07);
    const thG = ctx.createGain();
    thG.gain.setValueAtTime(0.0001, now);
    thG.gain.exponentialRampToValueAtTime(0.1, now + 0.008);
    thG.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    /* shimmer */
    const sh = ctx.createOscillator();
    sh.type = "triangle";
    sh.frequency.setValueAtTime(2800, now);
    const shG = ctx.createGain();
    shG.gain.setValueAtTime(0.0001, now);
    shG.gain.exponentialRampToValueAtTime(0.05, now + 0.009);
    shG.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    noise.connect(bp);
    bp.connect(shelf);
    shelf.connect(g);

    th.connect(thG);
    sh.connect(shG);

    const bus = ctx.createGain();
    g.connect(bus);
    thG.connect(bus);
    shG.connect(bus);

    connectWithBody(ctx, bus, 0.3, 0.95);

    noise.start(now);
    noise.stop(now + dur);
    th.start(now);
    th.stop(now + 0.13);
    sh.start(now + 0.006);
    sh.stop(now + 0.065);
  }, [ensureAudioContext]);

  const playCarriageSlide = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.11;

    const src = ctx.createBufferSource();
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      data[i] = (Math.random() * 2 - 1) * 0.5 * Math.pow(1 - t, 2.4);
    }
    src.buffer = buf;

    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.setValueAtTime(460, now);
    band.Q.value = 0.9;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.13, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(band);
    band.connect(g);
    connectWithBody(ctx, g, 0.18, 1);

    src.start(now);
    src.stop(now + dur);
  }, [ensureAudioContext]);

  /* ─────────────── keyboard hook ─────────────── */

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      const { key } = e;
      if (key === "Enter") {
        playKeyThock(key);
        playCarriageSlide();
        playReturnBell();
        return;
      }
      if (key === "Backspace") {
        playBackspace();
        return;
      }
      if (key.length === 1 || key === " " || (e as any).code === "Space")
        playKeyThock(key);
    },
    [playKeyThock, playReturnBell]
  );

  return {
    handleKeyDown,
    playKeyThock,
    playReturnBell,
    playBackspace,
    playCarriageSlide,
    ensureAudioContext,
  };
}
