export const tuning = {
  duration: 60,
  startWater: 0.84,
  redLine: 0.23,
  repair: 0.52,
  warning: 0.95,
  rescue: 2,
  refill: 0.074,
  seep: 0.013,
  pressure: 0.11,
  seamFlow: 0.065,
  firstLeakAt: 1.6,
  firstRepairGrace: 2.2,
  stages: [
    { until: 13, cap: 1, gap: 4.8 },
    { until: 15, cap: 2, gap: 4.8 },
    { until: 39, cap: 2, gap: 3.7 },
    { until: Infinity, cap: 3, gap: 2.35 },
  ],
};
export type Phase = 'ready' | 'running' | 'paused' | 'won' | 'lost';
export type Crack = {
  id: number;
  x: number;
  y: number;
  seam: boolean;
  age: number;
  progress: number;
  fixed: boolean;
  fixedAt: number;
};
export type Action = { kind: 'pump' } | { kind: 'patch'; id: number } | null;
export class Game {
  phase: Phase = 'ready';
  water = tuning.startWater;
  elapsed = 0;
  emptyFor = 0;
  cracks: Crack[] = [];
  action: Action = null;
  patches = 0;
  next = tuning.firstLeakAt;
  seq = 0;
  selected = -1;
  start() {
    Object.assign(this, new Game());
    this.phase = 'running';
  }
  get active() {
    return this.cracks.filter((c) => !c.fixed);
  }
  release() {
    this.action = null;
    for (const c of this.active) c.progress = 0;
  }
  pause() {
    if (this.phase === 'running') {
      this.release();
      this.phase = 'paused';
    }
  }
  depth(c: Crack) {
    return Math.max(0, this.water - (c.seam ? 0 : 1 - c.y));
  }
  flow(c: Crack) {
    if (c.fixed || c.age < tuning.warning || !this.depth(c)) return 0;
    return (
      tuning.seep +
      tuning.pressure * this.depth(c) +
      (c.seam ? tuning.seamFlow : 0)
    );
  }
  spawn() {
    const i = this.seq++;
    const seam = i % 4 === 1 || (i > 2 && i % 5 === 3);
    const spots = [0.32, 0.72, 0.51, 0.2, 0.81, 0.42, 0.62];
    const y = seam ? 1 : [0.49, 0.68, 0.72, 0.55, 0.62][i % 5];
    const free = [...spots].sort((a, b) => {
      const clearance = (x: number) =>
        Math.min(
          ...this.active.map((c) => Math.hypot(x - c.x, (y - c.y) * 0.9)),
          0.32,
        );
      return clearance(b) - clearance(a);
    });
    const desired = spots[i % spots.length];
    const x = this.active.some(
      (c) => Math.hypot(c.x - desired, (c.y - y) * 0.9) < 0.25,
    )
      ? free[0]
      : desired;
    this.cracks.push({
      id: i,
      x,
      y,
      seam,
      age: 0,
      progress: 0,
      fixed: false,
      fixedAt: 0,
    });
    if (!this.active.some((c) => c.id === this.selected)) this.selected = i;
  }
  step(dt: number) {
    if (this.phase !== 'running') return;
    this.elapsed += dt;
    this.next -= dt;
    const stage = tuning.stages.find((stage) => this.elapsed < stage.until)!;
    if (
      this.next <= 0 &&
      this.active.length < stage.cap &&
      this.elapsed < tuning.duration
    ) {
      this.spawn();
      this.next = stage.gap;
    }
    let drain = 0;
    for (const c of this.active) {
      c.age += dt;
      if (this.action?.kind === 'patch' && this.action.id === c.id) {
        c.progress += dt;
        if (c.progress >= tuning.repair) {
          c.fixed = true;
          c.fixedAt = this.elapsed;
          this.patches++;
          this.release();
          this.selected = this.active[0]?.id ?? -1;
          if (this.patches === 1)
            this.next = Math.max(this.next, tuning.firstRepairGrace);
          continue;
        }
      }
      drain += this.flow(c);
      // A bottom seam spills incoming pump water even when the pane is empty.
      if (c.seam && !this.water && c.age >= tuning.warning)
        drain += tuning.seep + tuning.seamFlow;
    }
    this.water = Math.max(
      0,
      Math.min(
        1,
        this.water +
          dt * ((this.action?.kind === 'pump' ? tuning.refill : 0) - drain),
      ),
    );
    this.emptyFor = this.water > 0 ? 0 : this.emptyFor + dt;
    if (this.emptyFor >= tuning.rescue) this.phase = 'lost';
    else if (this.elapsed >= tuning.duration && this.water > 0)
      this.phase = 'won';
    if (this.phase !== 'running') this.release();
  }
}
