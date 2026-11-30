const COIN_COLORS = ['#f5c542', '#ffe9a8', '#b8862b'];
const BURST_COLORS = ['#ffe9a8', '#ff8b9a', '#7fd7c0', '#fff3d0', '#f5c542'];

export function startCoinFinale(canvas, { duration = 9000, reducedMotion = false } = {}) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = false;
  if (reducedMotion) return () => {};

  let width = 0;
  let height = 0;
  let frameId = 0;
  let stopped = false;
  let lastTime = 0;
  let lastBurst = 0;
  const startedAt = performance.now();
  const coins = [];
  const particles = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.imageSmoothingEnabled = false;
  }

  function spawnCoin() {
    return {
      x: Math.random() * width,
      y: -10 - Math.random() * height * 0.4,
      speed: 42 + Math.random() * 95,
      spin: Math.random() * Math.PI * 2,
      size: 4 + Math.random() * 3,
    };
  }

  function burst(x, y) {
    const color = BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];
    const count = 40 + Math.floor(Math.random() * 20);
    const speed = 55 + Math.random() * 70;
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.08;
      const velocity = speed * (0.55 + Math.random() * 0.7);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 1,
        decay: 0.45 + Math.random() * 0.45,
        color,
      });
    }
  }

  function drawCoin(coin) {
    const thin = Math.sin(coin.spin) > 0;
    const w = thin ? 3 : 6;
    const h = thin ? 7 : 4;
    const x = Math.round(coin.x);
    const y = Math.round(coin.y);

    context.fillStyle = COIN_COLORS[1];
    context.fillRect(x, y, w, h);
    context.fillStyle = COIN_COLORS[0];
    context.fillRect(x, y, Math.max(1, w - 1), Math.max(1, h - 1));
    context.fillStyle = COIN_COLORS[2];
    context.fillRect(x + w - 1, y + h - 1, 1, 1);
    context.fillStyle = '#fff8dd';
    context.fillRect(x, y, 1, 1);
  }

  function frame(now) {
    if (stopped) return;
    const delta = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;

    context.clearRect(0, 0, width, height);

    for (const coin of coins) {
      coin.y += coin.speed * delta;
      coin.spin += delta * 9;
      if (coin.y > height + 12) Object.assign(coin, spawnCoin(), { y: -12 });
      drawCoin(coin);
    }

    if (now - lastBurst > 600 && now - startedAt < duration - 1200) {
      lastBurst = now;
      burst(width * (0.18 + Math.random() * 0.64), height * (0.12 + Math.random() * 0.36));
    }

    for (const particle of particles) {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 45 * delta;
      particle.vx *= 0.99;
      particle.vy *= 0.99;
      particle.life -= particle.decay * delta;
      if (particle.life <= 0) continue;
      context.globalAlpha = Math.max(0, particle.life);
      context.fillStyle = particle.color;
      context.fillRect(Math.round(particle.x), Math.round(particle.y), 2, 2);
    }
    context.globalAlpha = 1;

    for (let index = particles.length - 1; index >= 0; index -= 1) {
      if (particles[index].life <= 0) particles.splice(index, 1);
    }

    const elapsed = now - startedAt;
    if (elapsed < duration || particles.length > 0) {
      frameId = requestAnimationFrame(frame);
    } else {
      context.clearRect(0, 0, width, height);
    }
  }

  function stop() {
    stopped = true;
    cancelAnimationFrame(frameId);
    window.removeEventListener('resize', resize);
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  resize();
  for (let index = 0; index < 60; index += 1) coins.push(spawnCoin());
  window.addEventListener('resize', resize);
  frameId = requestAnimationFrame(frame);
  return stop;
}
