export class Sound {
  ctx?: AudioContext;
  whistle?: OscillatorNode;
  gain?: GainNode;
  constructor(public muted: boolean) {}
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.whistle = this.ctx.createOscillator();
        this.gain = this.ctx.createGain();
        this.gain.gain.value = 0;
        this.whistle.connect(this.gain).connect(this.ctx.destination);
        this.whistle.start();
      }
      if (this.ctx.state === 'suspended')
        void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional. */
    }
  }
  leak(power: number) {
    if (!this.ctx || !this.whistle || !this.gain) return;
    const now = this.ctx.currentTime;
    this.whistle.frequency.setTargetAtTime(950 + power * 530, now, 0.04);
    this.gain.gain.setTargetAtTime(
      this.muted ? 0 : Math.min(0.018, power * 0.1),
      now,
      0.015,
    );
  }
  tape(slap = false) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx,
      len = slap ? 0.085 : 0.16,
      buffer = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] =
        (Math.random() * 2 - 1) *
        (slap
          ? Math.exp((-i / data.length) * 7)
          : 0.35 * Math.sin(i * 0.009) ** 2);
    const src = c.createBufferSource(),
      gain = c.createGain(),
      filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = slap ? 1500 : 4400;
    gain.gain.value = slap ? 0.32 : 0.055;
    src.buffer = buffer;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }
}
