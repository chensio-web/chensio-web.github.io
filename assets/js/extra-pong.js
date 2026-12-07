const RetroPong = (() => {
  const btnPlay = document.querySelector('a[href="#pong"]');
  let section = null, canvas = null, ctx = null, controller = null;
  let bg = '#FFFFFF', fg = '#000000';

  function syncTheme() {
    if (!canvas) return;
    const styles = getComputedStyle(canvas);
    bg = styles.backgroundColor || '#FFFFFF';
    fg = styles.color || '#000000';
  }

  let animId = null, exitTimer = null;
  let enteredGame = false, pointerInside = false, keyboardPlaying = false;
  const EXIT_DELAY_MS = 1500;
  let lastTime = 0, accumulator = 0;
  const FIXED_DT = 1 / 120;
  let width = 0, height = 0;

  const PADDLE_W = 8, PADDLE_H = 54, BALL_SIZE = 8, BASE_SPEED = 340;
  let scorePlayer = 0, scoreCPU = 0, speedMultiplier = 1.0;

  const player = { x: 14, y: 100, prevY: 100, vy: 0, targetY: 100 };
  const cpu = { x: 0, y: 100, prevY: 100 };
  const ball = { x: 0, y: 0, prevX: 0, prevY: 0, vx: 0, vy: 0, spin: 0 };
  const keys = { up: false, down: false };

  function resize() {
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cpu.x = width - 14 - PADDLE_W;
  }

  function resetBall(direction = 1) {
    speedMultiplier = 1.0;
    ball.x = ball.prevX = width / 2;
    ball.y = ball.prevY = height / 2;
    ball.spin = 0;
    const angle = (Math.random() * 0.8 - 0.4);
    ball.vx = Math.cos(angle) * BASE_SPEED * direction;
    ball.vy = Math.sin(angle) * BASE_SPEED;
  }

  function stepPhysics(dt) {
    player.prevY = player.y;
    cpu.prevY = cpu.y;
    ball.prevX = ball.x;
    ball.prevY = ball.y;

    const keySpeed = 420;
    if (keys.up) player.targetY -= keySpeed * dt;
    if (keys.down) player.targetY += keySpeed * dt;

    player.targetY = Math.max(0, Math.min(height - PADDLE_H, player.targetY));
    player.y += (player.targetY - player.y) * Math.min(1, dt * 30);
    player.vy = (player.y - player.prevY) / dt;

    const cpuCenter = cpu.y + PADDLE_H / 2;
    const cpuSpeed = Math.min(380, 240 + (speedMultiplier - 1) * 140);
    if (ball.vx > 0) {
      if (cpuCenter < ball.y - 6) cpu.y += cpuSpeed * dt;
      else if (cpuCenter > ball.y + 6) cpu.y -= cpuSpeed * dt;
    } else {
      if (cpuCenter < height / 2 - 4) cpu.y += 140 * dt;
      else if (cpuCenter > height / 2 + 4) cpu.y -= 140 * dt;
    }
    cpu.y = Math.max(0, Math.min(height - PADDLE_H, cpu.y));

    ball.vy += ball.spin * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.y <= BALL_SIZE / 2) {
      ball.y = BALL_SIZE / 2;
      ball.vy = Math.abs(ball.vy);
      ball.spin *= 0.6;
    } else if (ball.y >= height - BALL_SIZE / 2) {
      ball.y = height - BALL_SIZE / 2;
      ball.vy = -Math.abs(ball.vy);
      ball.spin *= 0.6;
    }

    if (ball.vx < 0 &&
        ball.x - BALL_SIZE / 2 <= player.x + PADDLE_W &&
        ball.x + BALL_SIZE / 2 >= player.x &&
        ball.y + BALL_SIZE / 2 >= player.y &&
        ball.y - BALL_SIZE / 2 <= player.y + PADDLE_H) {
      ball.x = player.x + PADDLE_W + BALL_SIZE / 2;
      accelerateAndBounce(player, 1, player.vy);
    }

    if (ball.vx > 0 &&
        ball.x + BALL_SIZE / 2 >= cpu.x &&
        ball.x - BALL_SIZE / 2 <= cpu.x + PADDLE_W &&
        ball.y + BALL_SIZE / 2 >= cpu.y &&
        ball.y - BALL_SIZE / 2 <= cpu.y + PADDLE_H) {
      ball.x = cpu.x - BALL_SIZE / 2;
      accelerateAndBounce(cpu, -1, 0);
    }

    if (ball.x < -BALL_SIZE) { scoreCPU++; resetBall(1); }
    else if (ball.x > width + BALL_SIZE) { scorePlayer++; resetBall(-1); }
  }

  function accelerateAndBounce(paddle, dirX, paddleVy) {
    speedMultiplier = Math.min(2.8, speedMultiplier + 0.06);
    const hitPos = (ball.y - (paddle.y + PADDLE_H / 2)) / (PADDLE_H / 2);
    const clampedHit = Math.max(-1, Math.min(1, hitPos));
    const bounceAngle = clampedHit * (Math.PI / 3.2);
    const currentSpeed = BASE_SPEED * speedMultiplier;
    ball.vx = Math.cos(bounceAngle) * currentSpeed * dirX;
    ball.vy = Math.sin(bounceAngle) * currentSpeed;
    ball.spin = paddleVy * 0.45;
  }

  function draw(alpha) {
    const renderBallX = ball.prevX + (ball.x - ball.prevX) * alpha;
    const renderBallY = ball.prevY + (ball.y - ball.prevY) * alpha;
    const renderPlayerY = player.prevY + (player.y - player.prevY) * alpha;
    const renderCpuY = cpu.prevY + (cpu.y - cpu.prevY) * alpha;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = fg;
    ctx.strokeStyle = fg;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(Math.floor(width / 2) + 0.5, 0);
    ctx.lineTo(Math.floor(width / 2) + 0.5, height);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '24px "Times New Roman", Times, serif';
    ctx.textAlign = 'center';
    ctx.fillText(scorePlayer, width / 2 - 40, 32);
    ctx.fillText(scoreCPU, width / 2 + 40, 32);

    ctx.fillRect(player.x, renderPlayerY, PADDLE_W, PADDLE_H);
    ctx.fillRect(cpu.x, renderCpuY, PADDLE_W, PADDLE_H);
    ctx.fillRect(renderBallX - BALL_SIZE / 2, renderBallY - BALL_SIZE / 2, BALL_SIZE, BALL_SIZE);
  }

  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const frameTime = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;
    accumulator += frameTime;
    while (accumulator >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      accumulator -= FIXED_DT;
    }
    draw(accumulator / FIXED_DT);
    animId = requestAnimationFrame(loop);
  }

  function clearExitTimer() {
    if (exitTimer !== null) clearTimeout(exitTimer);
    exitTimer = null;
  }

  function scheduleExit() {
    clearExitTimer();
    if (!animId || !enteredGame || pointerInside || keyboardPlaying) return;
    exitTimer = setTimeout(() => {
      if (!pointerInside && !keyboardPlaying) stop();
    }, EXIT_DELAY_MS);
  }

  function start() {
    if (animId) { stop(); return; }
    enteredGame = pointerInside = keyboardPlaying = false;
    clearExitTimer();

    const host = document.querySelector('main > section') || document.querySelector('main');
    if (!host) return;

    section = document.createElement('section');
    section.id = 'retro-pong-panel';
    section.setAttribute('aria-label', 'Pong retro');
    const hr = document.createElement('hr');
    canvas = document.createElement('canvas');
    canvas.id = 'retro-pong-canvas';
    canvas.width = 640;
    canvas.height = 280;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Pong: mueve la paleta con el ratón, con el dedo o con las flechas arriba y abajo');
    section.append(hr, canvas);
    host.appendChild(section);
    ctx = canvas.getContext('2d', { alpha: false });

    controller = new AbortController();
    const { signal } = controller;

    canvas.addEventListener('pointerenter', () => { pointerInside = enteredGame = true; clearExitTimer(); }, { signal });
    canvas.addEventListener('pointerleave', () => { pointerInside = false; scheduleExit(); }, { signal });
    canvas.addEventListener('touchstart', () => { enteredGame = true; clearExitTimer(); }, { passive: true, signal });
    canvas.addEventListener('touchend', scheduleExit, { passive: true, signal });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      player.targetY = e.clientY - rect.top - PADDLE_H / 2;
    }, { signal });

    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      player.targetY = e.touches[0].clientY - rect.top - PADDLE_H / 2;
    }, { passive: false, signal });

    document.addEventListener('pointerdown', (e) => {
      if (canvas.contains(e.target) || btnPlay?.contains(e.target)) return;
      stop();
    }, { capture: true, signal });

    window.addEventListener('resize', resize, { signal });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme, { signal });

    const themeObs = new MutationObserver(syncTheme);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    signal.addEventListener('abort', () => themeObs.disconnect());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { stop(e); return; }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault(); keys.up = enteredGame = keyboardPlaying = true; clearExitTimer();
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault(); keys.down = enteredGame = keyboardPlaying = true; clearExitTimer();
      }
    }, { signal });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
      keyboardPlaying = keys.up || keys.down;
      if (!keyboardPlaying) scheduleExit();
    }, { signal });

    resize();
    syncTheme();
    scorePlayer = scoreCPU = 0;
    resetBall(1);
    section.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    lastTime = accumulator = 0;
    animId = requestAnimationFrame(loop);
  }

  function stop(event) {
    event?.preventDefault();
    clearExitTimer();
    if (animId) { cancelAnimationFrame(animId); animId = null; }
    controller?.abort();
    controller = null;
    keys.up = keys.down = false;
    section?.remove();
    section = canvas = ctx = null;
  }

  return { start, stop };
})();

export default RetroPong;
