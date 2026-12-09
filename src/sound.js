import gunfireUrl from "../gun-fire.mp3?url";

// The recording contains several shots. This region isolates the first crack and its tail.
const shotStart = 0.13;
const shotDuration = 0.89;

export class Soundscape {
  enabled = false;
  playing = true;
  async toggle() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext()),
        master = (this.master = ctx.createGain()),
        lim = ctx.createDynamicsCompressor();
      master.gain.value = 0;
      master.connect(lim);
      lim.threshold.value = -12;
      lim.ratio.value = 5;
      lim.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      src.buffer = this.noise;
      src.loop = true;
      f.type = "bandpass";
      f.frequency.value = 3900;
      f.Q.value = 0.53;
      gain.gain.value = 0.078;
      src.connect(f).connect(gain).connect(master);
      src.start();
      const hiss = ctx.createBiquadFilter(),
        hissGain = ctx.createGain(),
        pan = ctx.createStereoPanner();
      hiss.type = "highpass";
      hiss.frequency.value = 5500;
      hissGain.gain.value = 0.021;
      pan.pan.value = 0.3;
      src.connect(hiss).connect(hissGain).connect(pan).connect(master);
      this.delay = ctx.createDelay(1);
      this.delay.delayTime.value = 0.32;
      const feedback = ctx.createGain(),
        damp = ctx.createBiquadFilter();
      feedback.gain.value = 0.29;
      damp.frequency.value = 1740;
      this.delay.connect(damp).connect(feedback);
      feedback.connect(this.delay);
      feedback.connect(master);
    }
    await this.ctx.resume();
    if (!this.shotBuffer) {
      const response = await fetch(gunfireUrl);
      if (!response.ok) throw new Error("Could not load the gunfire recording");
      this.shotBuffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
    }
    this.enabled = !this.enabled;
    this.level();
    return this.enabled;
  }
  level() {
    if (this.ctx)
      this.master.gain.setTargetAtTime(
        this.enabled && this.playing ? 0.51 : 0,
        this.ctx.currentTime,
        0.09,
      );
  }
  pulse(freq, duration, amp, pan = 0, echo = false, tone = false) {
    if (!this.enabled || !this.playing) return;
    const c = this.ctx,
      t = c.currentTime,
      source = tone ? c.createOscillator() : c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain(),
      p = c.createStereoPanner();
    if (tone) {
      source.type = "sine";
      source.frequency.setValueAtTime(freq, t);
      source.frequency.exponentialRampToValueAtTime(
        Math.max(36, freq * 0.3),
        t + duration,
      );
    } else {
      source.buffer = this.noise;
      source.loop = true;
    }
    filter.type = "lowpass";
    filter.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(amp, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    p.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(filter).connect(gain).connect(p).connect(this.master);
    if (echo) p.connect(this.delay);
    source.start(t);
    source.stop(t + duration + 0.025);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      p.disconnect();
    };
  }
  shot(x, heavy) {
    if (!this.enabled || !this.playing || !this.shotBuffer) return;
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    const pan = ctx.createStereoPanner();
    source.buffer = this.shotBuffer;
    source.playbackRate.value = heavy ? 0.94 : 1;
    pan.pan.value = Math.max(-1, Math.min(1, x / 8));
    source.connect(pan);
    pan.connect(this.master);
    pan.connect(this.delay);
    source.onended = () => {
      source.disconnect();
      pan.disconnect();
    };
    source.start(ctx.currentTime, shotStart, shotDuration);
  }
  tick(t, dt) {
    if (Math.random() < dt * 7)
      this.pulse(1800 + Math.random() * 3500, 0.057, 0.025, Math.sin(t * 6));
    if (Math.floor(t / 16) !== Math.floor((t - dt) / 16))
      this.pulse(125, 3.4, 0.55, -0.3, true);
  }
}
