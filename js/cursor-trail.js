/* =========================================================
   js/cursor-trail.js — complete
   Premium cursor particle trail. (theme-aware, capped, guarded)
   ========================================================= */
(function () {
    'use strict';

    /* ---------- Guards ---------- */
    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (reduceMotionQuery.matches) return;
    if (!finePointerQuery.matches) return;
    if (document.documentElement.getAttribute('data-perf') === 'lite') return;

    /* ---------- Tunables ---------- */
    const MAX_PARTICLES = 50;
    const DPR_CAP = 2;
    const MAX_SPAWNS_PER_FRAME = 8;

    /* Sync with styles.css:
       light --accent #c2410c, --accent-strong #9a3412
       dark  --accent #ff9a5c, --accent-strong #ffb77a */
    const THEME_COLORS = {
        light: { primary: '194, 65, 12',  secondary: '154, 52, 18' },
        dark:  { primary: '255, 154, 92', secondary: '255, 183, 122' }
    };

    let currentTheme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    let trailEnabled = true;

    /* ---------- Canvas ---------- */
    const canvas = document.createElement('canvas');
    canvas.id = 'cursor-trail-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
        'position:fixed;inset:0;width:100%;height:100%;' +
        'pointer-events:none;z-index:9998;';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d', { alpha: true });
    let dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    let width = window.innerWidth;
    let height = window.innerHeight;

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /* ---------- Pre-rendered glow sprites ---------- */
    function buildGlowSprite(rgb) {
        const size = 96;
        const off = document.createElement('canvas');
        off.width = size; off.height = size;
        const octx = off.getContext('2d');
        const cx = size / 2;
        const grad = octx.createRadialGradient(cx, cx, 0, cx, cx, cx);
        grad.addColorStop(0,    'rgba(' + rgb + ', 1)');
        grad.addColorStop(0.30, 'rgba(' + rgb + ', 0.55)');
        grad.addColorStop(0.65, 'rgba(' + rgb + ', 0.12)');
        grad.addColorStop(1,    'rgba(' + rgb + ', 0)');
        octx.fillStyle = grad;
        octx.fillRect(0, 0, size, size);
        return off;
    }

    const sprites = {
        light: buildGlowSprite(THEME_COLORS.light.primary),
        dark:  buildGlowSprite(THEME_COLORS.dark.primary)
    };

    /* ---------- State ---------- */
    const particles = [];
    let lastMouseX = -1000;
    let lastMouseY = -1000;
    let lastSpawnX = 0;
    let lastSpawnY = 0;
    let animId = null;
    let prevTime = 0;

    /* ---------- Spawn ---------- */
    function spawnParticle(x, y, dx, dy, speed) {
        if (particles.length >= MAX_PARTICLES) particles.shift();

        const r = Math.random();
        const type = r < 0.74 ? 'dot' : (r < 0.94 ? 'line' : 'tri');

        const moveAngle = Math.atan2(dy, dx) || Math.random() * Math.PI * 2;
        const backAngle = moveAngle + Math.PI + (Math.random() - 0.5) * 0.9;
        const backSpeed = (0.3 + Math.random() * 1.0) * Math.min(1 + speed * 0.08, 3.2);

        const life = 0.5 + Math.random() * 0.55;
        const size =
            type === 'dot'  ? 1   + Math.random() * 2.4 :
            type === 'line' ? 0.9 + Math.random() * 1.4 :
                              2   + Math.random() * 2.2;

        particles.push({
            type,
            x: x + (Math.random() - 0.5) * 5,
            y: y + (Math.random() - 0.5) * 5,
            vx: Math.cos(backAngle) * backSpeed + (Math.random() - 0.5) * 0.35,
            vy: Math.sin(backAngle) * backSpeed + (Math.random() - 0.5) * 0.35,
            size,
            len: 5 + Math.random() * 9 + Math.min(speed * 0.6, 14),
            age: 0,
            life,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 2.4
        });
    }

    /* ---------- Physics ---------- */
    function updateParticles(dt) {
        const step = dt * 60;
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.age += dt;
            if (p.age >= p.life) { particles.splice(i, 1); continue; }

            const driftX = Math.sin(p.age * 3.1 + p.phase) * 0.18;
            const driftY = Math.cos(p.age * 2.6 + p.phase * 1.3) * 0.18;

            p.x += (p.vx + driftX) * step;
            p.y += (p.vy + driftY) * step;

            p.vx *= 0.965;
            p.vy *= 0.965;

            if (p.type === 'tri') p.rot += p.rotSpeed * dt;
        }
    }

    /* ---------- Draw ---------- */
    function drawParticles() {
        ctx.clearRect(0, 0, width, height);
        if (!particles.length) return;

        const colors = THEME_COLORS[currentTheme];
        const sprite = sprites[currentTheme];

        ctx.globalCompositeOperation =
            currentTheme === 'dark' ? 'lighter' : 'source-over';

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const lifeT = p.age / p.life;
            const lifeAlpha = 1 - lifeT;
            const alpha = lifeAlpha * lifeAlpha * 0.9;
            if (alpha <= 0.01) continue;

            if (p.type === 'dot') {
                const s = p.size * 5 * (1 + lifeT * 0.4);
                ctx.globalAlpha = alpha;
                ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);

            } else if (p.type === 'line') {
                const angle = Math.atan2(p.vy, p.vx);
                const half = (p.len * (0.3 + lifeAlpha * 0.7)) / 2;
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = 'rgb(' + colors.secondary + ')';
                ctx.lineWidth = p.size;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(p.x - Math.cos(angle) * half, p.y - Math.sin(angle) * half);
                ctx.lineTo(p.x + Math.cos(angle) * half, p.y + Math.sin(angle) * half);
                ctx.stroke();

            } else {
                const sz = p.size * (0.5 + lifeAlpha * 0.5);
                ctx.globalAlpha = alpha * 0.85;
                ctx.fillStyle = 'rgb(' + colors.primary + ')';
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.beginPath();
                ctx.moveTo(0, -sz);
                ctx.lineTo(sz * 0.866, sz * 0.5);
                ctx.lineTo(-sz * 0.866, sz * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------- Loop ---------- */
    function loop(now) {
        if (!prevTime) prevTime = now;
        let dt = (now - prevTime) / 1000;
        prevTime = now;
        if (dt > 0.05) dt = 0.05;

        updateParticles(dt);
        drawParticles();

        if (particles.length === 0) {
            animId = null;
            ctx.clearRect(0, 0, width, height);
            return;
        }
        animId = requestAnimationFrame(loop);
    }

    /* ---------- Events ---------- */
    function onPointerMove(e) {
        if (!trailEnabled) return;

        const x = e.clientX;
        const y = e.clientY;

        if (lastMouseX === -1000) {
            lastMouseX = x; lastMouseY = y;
            lastSpawnX = x; lastSpawnY = y;
            return;
        }

        const dx = x - lastMouseX;
        const dy = y - lastMouseY;
        const dist = Math.hypot(dx, dy);

        lastMouseX = x;
        lastMouseY = y;

        if (dist < 1.5) return;

        const travelled = Math.hypot(x - lastSpawnX, y - lastSpawnY);
        if (travelled < 4) return;

        const count = Math.min(MAX_SPAWNS_PER_FRAME, 1 + Math.floor(dist / 12));
        for (let i = 0; i < count; i++) {
            const t = count === 1 ? 1 : i / (count - 1);
            spawnParticle(
                lastSpawnX + (x - lastSpawnX) * t,
                lastSpawnY + (y - lastSpawnY) * t,
                dx, dy, dist
            );
        }

        lastSpawnX = x;
        lastSpawnY = y;

        if (animId === null) {
            prevTime = 0;
            animId = requestAnimationFrame(loop);
        }
    }

    function onPointerLeave() {
        lastMouseX = -1000;
        lastMouseY = -1000;
    }

    function onThemeChange(e) {
        if (e.detail && e.detail.theme) currentTheme = e.detail.theme;
    }

    function onPerfChange() {
        if (document.documentElement.getAttribute('data-perf') === 'lite') {
            trailEnabled = false;
            particles.length = 0;
            if (animId !== null) { cancelAnimationFrame(animId); animId = null; }
            ctx.clearRect(0, 0, width, height);
            canvas.style.display = 'none';
        }
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('themechange', onThemeChange);
    window.addEventListener('perfchange', onPerfChange);

    /* ---------- Boot ---------- */
    resize();
})();