(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.fluid-canvas');
  const ctx = canvas?.getContext('2d', { alpha: true });
  if (!hero || !ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, energy: 0, goal: 0, vx: 0, vy: 0 };

  let width = 0;
  let height = 0;
  let frame = 0;
  let inView = true;
  let colors = getPalette();

  function getPalette() {
    return document.documentElement.dataset.theme === 'dark'
      ? { ink: '#bed59a', lime: '#d4f078', shade: '#526d45', line: '#d0e6b8' }
      : { ink: '#23382e', lime: '#b5d73e', shade: '#8aab75', line: '#536956' };
  }

  function start() {
    if (!frame && !reduced && inView && !document.hidden) {
      frame = requestAnimationFrame(paint);
    }
  }

  function stop() {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    width = box.width;
    height = box.height;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pointer.x = pointer.tx = width * 0.72;
    pointer.y = pointer.ty = height * 0.5;
  }

  function flow(x, y, time, phase) {
    if (pointer.energy < 0.001) return 0;
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const radiusX = Math.max(190, width * 0.19);
    const radiusY = Math.max(170, height * 0.27);
    const near = Math.exp(-2.1 * ((dx / radiusX) ** 2 + (dy / radiusY) ** 2));
    const wake = Math.sin(dx * 0.016 - time * 2.2 + phase) * 34;
    const pull = Math.max(-1, Math.min(1, dx / radiusX)) * (45 + Math.abs(pointer.vx) * 1.8);
    return pointer.energy * near * (wake + pull);
  }

  function baseline(x, index, time) {
    const u = x / width;
    const lanes = [
      height * (0.22 + u * 0.28),
      height * (0.53 - u * 0.12),
      height * (0.78 - u * 0.12)
    ];
    return (
      lanes[index] +
      Math.sin(u * 8.2 + index * 2.7 + time * 0.48) * height * 0.055 +
      Math.sin(u * 18.5 - index * 1.6 - time * 0.31) * height * 0.018
    );
  }

  function trace(index, offset, time) {
    ctx.beginPath();
    for (let x = -24; x <= width + 24; x += 14) {
      const base = baseline(x, index, time) + offset;
      const y = base + flow(x, base, time, index * 1.5);
      if (x === -24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }

  function band(index, top, bottom, color, opacity, time) {
    ctx.beginPath();
    for (let x = -24; x <= width + 24; x += 14) {
      const base = baseline(x, index, time) + top;
      const y = base + flow(x, base, time, index * 1.5);
      if (x === -24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = width + 24; x >= -24; x -= 14) {
      const base = baseline(x, index, time) + bottom;
      ctx.lineTo(x, base + flow(x, base, time, index * 1.5));
    }
    ctx.closePath();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.fill();
  }

  function paint(now) {
    frame = 0;
    const time = reduced ? 0 : now * 0.001;
    ctx.clearRect(0, 0, width, height);

    const lastX = pointer.x;
    const lastY = pointer.y;
    pointer.x += (pointer.tx - pointer.x) * 0.13;
    pointer.y += (pointer.ty - pointer.y) * 0.13;
    pointer.vx = pointer.x - lastX;
    pointer.vy = pointer.y - lastY;
    pointer.energy += (pointer.goal - pointer.energy) * 0.09;

    band(0, -height * 0.11, height * 0.095, colors.shade, 0.19, time);
    band(1, -height * 0.075, height * 0.075, colors.ink, 0.2, time);
    band(2, -height * 0.043, height * 0.035, colors.lime, 0.52, time);

    for (let i = 0; i < 3; i++) {
      for (let j = -2; j <= 2; j++) {
        trace(i, j * 13, time);
        ctx.globalAlpha = j === 0 ? 0.27 : 0.12;
        ctx.strokeStyle = i === 2 ? colors.ink : colors.line;
        ctx.lineWidth = j === 0 ? 1.5 : 0.8;
        ctx.stroke();
      }
    }

    if (pointer.energy > 0.02) {
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        const radius = 42 + ring * 29;
        for (let i = 0; i <= 56; i++) {
          const angle = (i / 56) * Math.PI * 2;
          const r = radius + Math.sin(angle * 3 + time * 1.8 + ring) * (8 + ring * 2);
          const x = pointer.x + Math.cos(angle) * r * 1.45;
          const y = pointer.y + Math.sin(angle) * r * 0.66;
          if (!i) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.globalAlpha = pointer.energy * (0.24 - ring * 0.055);
        ctx.strokeStyle = ring === 1 ? colors.lime : colors.ink;
        ctx.lineWidth = ring === 1 ? 2 : 1;
        ctx.stroke();
      }
    }

    ctx.globalAlpha = 1;
    start();
  }

  if (fine && !reduced) {
    hero.addEventListener(
      'pointermove',
      (event) => {
        const box = canvas.getBoundingClientRect();
        pointer.tx = event.clientX - box.left;
        pointer.ty = event.clientY - box.top;
        pointer.goal = 1;
      },
      { passive: true }
    );
    hero.addEventListener('pointerleave', () => {
      pointer.goal = 0;
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
        else stop();
      },
      { threshold: 0 }
    ).observe(hero);
  }

  new MutationObserver(() => {
    colors = getPalette();
    if (reduced) paint(0);
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  window.addEventListener(
    'resize',
    () => {
      resize();
      if (reduced) paint(0);
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  resize();
  if (reduced) paint(0);
  else start();
})();
