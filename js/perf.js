/* =========================================================
   js/perf.js
   Frame-rate watchdog. Downgrades to lite mode only if the
   page consistently fails to hold 40 FPS for ~6 seconds.
   Never upgrades back (avoids thrashing).
   ========================================================= */
(function () {
    'use strict';

    const root = document.documentElement;

    // Don't downgrade if the head heuristic already decided, or user forced a mode
    if (root.getAttribute('data-perf') === 'lite') return;
    if (root.getAttribute('data-perf') === 'full') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const WINDOW_MS  = 2000;
    const SLOW_FPS   = 40;
    const SLOW_HITS  = 3;       // consecutive slow windows required
    const WARMUP_MS  = 4500;    // skip loader + initial animations

    let frames = 0;
    let windowStart = 0;
    let slowWindows = 0;
    let running = false;

    function downgrade() {
        running = false;
        root.setAttribute('data-perf', 'lite');
        window.dispatchEvent(new CustomEvent('perfchange'));
    }

    function tick(now) {
        if (!running) return;
        if (document.hidden) {
            requestAnimationFrame(tick);
            return;
        }

        frames++;
        if (!windowStart) windowStart = now;

        const elapsed = now - windowStart;
        if (elapsed >= WINDOW_MS) {
            const fps = (frames * 1000) / elapsed;

            if (fps < SLOW_FPS) {
                slowWindows++;
                if (slowWindows >= SLOW_HITS) {
                    downgrade();
                    return;
                }
            } else {
                // Partial recovery
                slowWindows = Math.max(0, slowWindows - 1);
            }

            frames = 0;
            windowStart = now;
        }
        requestAnimationFrame(tick);
    }

    function start() {
        if (running) return;
        running = true;
        frames = 0;
        windowStart = 0;
        requestAnimationFrame(tick);
    }

    window.addEventListener('load', () => {
        setTimeout(start, WARMUP_MS);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !running) start();
    });
})();