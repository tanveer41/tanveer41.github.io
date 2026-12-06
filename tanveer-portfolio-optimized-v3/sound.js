class Soundscape {
  ctx = null;
  master = null;
  bgm = null;
  fadeTimer = null;
  active = false;
  last = -1;
  targetVol = 0.28;

  initBgm() {
    if (this.bgm) return;
    this.bgm = new Audio('sound.mp3');
    this.bgm.loop = true;
    this.bgm.preload = 'none';
    this.bgm.volume = 0;
  }

  fadeBgm(to, onDone) {
    if (!this.bgm) return;
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    const step = (to - this.bgm.volume) / 12;
    let ticks = 0;
    this.fadeTimer = setInterval(() => {
      ticks++;
      const next = this.bgm.volume + step;
      this.bgm.volume = Math.max(0, Math.min(1, next));
      if (ticks >= 12) {
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        this.bgm.volume = to;
        onDone?.();
      }
    }, 25);
  }

  async enable() {
    try {
      this.initBgm();
      await this.bgm.play();

      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.16;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') await this.ctx.resume();

      this.active = true;
      return true;
    } catch {
      this.active = false;
      return false;
    }
  }

  mute() {
    this.active = false;
    this.fadeBgm(0, () => {
      if (!this.active && this.bgm) this.bgm.pause();
    });
    if (this.ctx?.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  unmute() {
    this.active = true;
    if (this.bgm) {
      if (this.bgm.paused) this.bgm.play().catch(() => {});
      this.fadeBgm(this.targetVol);
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  play(kind = 'click') {
    const c = this.ctx;
    const m = this.master;
    if (!this.active || !c || !m || c.state !== 'running') return;
    const t = c.currentTime;
    if (t - this.last < 0.05) return;
    this.last = t;

    const notes =
      kind === 'theme' ? [220, 330, 494, 660] :
      kind === 'on' ? [196, 294, 392, 523] :
      kind === 'nav' ? [260, 390] :
      kind === 'success' ? [330, 494, 740] :
      [480, 720];

    notes.forEach((f, i) => {
      const start = t + i * (kind === 'click' ? 0.014 : 0.045);
      const dur = kind === 'click' ? 0.1 : 0.22;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f, start);
      o.frequency.exponentialRampToValueAtTime(f * 0.86, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.09 / (i + 1), start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(m);
      o.start(start);
      o.stop(start + dur + 0.02);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
    });
  }
}
