/* =========================================================
   js/script.js
   All UI logic: loader, theme, hamburger, typing, counters,
   GSAP reveals, Lenis, marquee, tilt, magnetic, cursor label.
   Depends on: gsap, ScrollTrigger, Lenis (defer, ordered).
   ========================================================= */
(function () {
    'use strict';

    const root   = document.documentElement;
    const body   = document.body;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer  = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const isLite = () => root.getAttribute('data-perf') === 'lite';
    const hasGSAP = () => !!window.gsap;

    /* =========================================================
       LOADER
    ========================================================= */
    body.classList.add('is-loading');

    const loader = document.getElementById('loader');
    const loaderFill  = loader ? loader.querySelector('.loader-bar-fill') : null;
    const loaderCount = loader ? loader.querySelector('.loader-count') : null;

    let loaderDone = false;
    let progress = 0;

    function hideLoader() {
        if (loaderDone) return;
        loaderDone = true;
        setTimeout(() => {
            if (loader) {
                loader.classList.add('is-hidden');
                setTimeout(() => {
                    if (loader.parentNode) loader.parentNode.removeChild(loader);
                }, 500);
            }
            body.classList.remove('is-loading');
        }, 220);
    }

    function animateLoader() {
        if (loaderDone) return;
        progress += (100 - progress) * 0.06 + 0.6;
        if (progress > 99.5) progress = 100;
        const p = Math.min(100, Math.round(progress));
        if (loaderFill)  loaderFill.style.width = p + '%';
        if (loaderCount) loaderCount.textContent = p + '%';
        if (p >= 100) hideLoader();
        else requestAnimationFrame(animateLoader);
    }

    // Safety net: hide loader even if later code throws
    window.addEventListener('error', hideLoader);
    window.addEventListener('load', () => setTimeout(hideLoader, 4000));

    if (reduceMotion) {
        if (loaderFill)  loaderFill.style.width = '100%';
        if (loaderCount) loaderCount.textContent = '100%';
        hideLoader();
        startSite();
    } else {
        requestAnimationFrame(animateLoader);
        // Wait for loader to look natural (min 1.6s), then start
        setTimeout(startSite, 1600);
    }

    function startSite() {
        initTheme();
        initContent();
        initYear();
        initHamburger();
        initNavHighlight();
        initScrollProgress();
        initTyping();
        initCounters();
        initCustomCursor();
        initGSAP();
        initMarquee();
        initLenis();
        initTilt();
        initMagnetic();
        const cue = document.querySelector('.scroll-cue');
        if (cue) cue.classList.add('is-ready');
    }

    /* =========================================================
       THEME
    ========================================================= */
    function initTheme() {
        const btn = document.getElementById('theme-toggle');
        if (!btn) return;

        function labelFor(theme) {
            return theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
        }

        function apply(theme) {
            if (theme === 'dark') {
                root.setAttribute('data-theme', 'dark');
            } else {
                root.removeAttribute('data-theme');
            }
            btn.textContent = labelFor(theme);
            try { localStorage.setItem('theme', theme); } catch (e) {}
            document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
        }

        const start = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        btn.textContent = labelFor(start);

        btn.addEventListener('click', () => {
            const isDark = root.getAttribute('data-theme') === 'dark';
            apply(isDark ? 'light' : 'dark');
        });
    }

    /* =========================================================
       CONTENT
    ========================================================= */
    function initContent() {
        if (!window.portfolioData) return;
        const about   = document.querySelector('.about-text');
        const contact = document.getElementById('contact-text');
        if (about && window.portfolioData.aboutText)     about.textContent = window.portfolioData.aboutText;
        if (contact && window.portfolioData.contactText) contact.textContent = window.portfolioData.contactText;
    }

    function initYear() {
        const y = document.getElementById('year');
        if (y) y.textContent = new Date().getFullYear();
    }

    /* =========================================================
       HAMBURGER
    ========================================================= */
    function initHamburger() {
        const btn  = document.getElementById('hamburger');
        const menu = document.getElementById('nav-menu');
        if (!btn || !menu) return;

        btn.setAttribute('role', 'button');
        btn.setAttribute('tabindex', '0');
        btn.setAttribute('aria-label', 'Toggle navigation menu');
        btn.setAttribute('aria-expanded', 'false');

        function toggle(force) {
            const isActive = typeof force === 'boolean' ? force : !btn.classList.contains('active');
            btn.classList.toggle('active', isActive);
            menu.classList.toggle('active', isActive);
            btn.setAttribute('aria-expanded', isActive ? 'true' : 'false');
        }

        btn.addEventListener('click', () => toggle());
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle();
            }
        });

        menu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => toggle(false));
        });
    }

    /* =========================================================
       NAV HIGHLIGHT
    ========================================================= */
    function initNavHighlight() {
        const sections = document.querySelectorAll('main section[id]');
        const links    = document.querySelectorAll('.nav-links a[href^="#"]');
        if (!sections.length || !links.length) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const id = entry.target.id;
                links.forEach(l => {
                    l.classList.toggle('active', l.getAttribute('href') === '#' + id);
                });
            });
        }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

        sections.forEach(s => observer.observe(s));
    }

    /* =========================================================
       SCROLL PROGRESS
    ========================================================= */
    function initScrollProgress() {
        const bar = document.querySelector('.scroll-progress');
        if (!bar) return;
        function update() {
            const top = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.transform = 'scaleX(' + (max > 0 ? top / max : 0) + ')';
        }
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        update();
    }

    /* =========================================================
       TYPING + ROLE ROTATOR
    ========================================================= */
    function initTyping() {
        const el = document.getElementById('typed-name');
        if (!el || !window.portfolioData) return;
        const name = window.portfolioData.typingName || 'Tanishq Kushwaha';

        if (reduceMotion) {
            el.textContent = name;
            startRoleRotation();
            return;
        }

        let i = 0;
        function type() {
            if (i < name.length) {
                el.textContent += name.charAt(i);
                i++;
                setTimeout(type, 55 + Math.random() * 55);
            } else {
                startRoleRotation();
            }
        }
        setTimeout(type, 500);
    }

    function startRoleRotation() {
        const el = document.getElementById('dynamic-role');
        if (!el || !window.portfolioData || !window.portfolioData.roles) return;
        const roles = window.portfolioData.roles;

        if (reduceMotion || !hasGSAP()) {
            el.textContent = roles[0];
            return;
        }

        let index = 0;
        function showNext() {
            const role = roles[index % roles.length];
            index++;
            el.textContent = role;
            gsap.fromTo(el,
                { opacity: 0, y: 12 },
                { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
            );
            setTimeout(() => {
                gsap.to(el, {
                    opacity: 0, y: -12, duration: 0.5, ease: 'power2.in',
                    onComplete: showNext
                });
            }, 2400);
        }
        showNext();
    }

    /* =========================================================
       COUNTERS
    ========================================================= */
    function initCounters() {
        const els = document.querySelectorAll('.stat-num[data-count]');
        if (!els.length) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        els.forEach(el => observer.observe(el));
    }

    function animateCounter(el) {
        const target = parseInt(el.getAttribute('data-count'), 10) || 0;
        const suffix = el.getAttribute('data-suffix') || '';

        if (reduceMotion || !hasGSAP()) {
            el.textContent = target + suffix;
            return;
        }

        const state = { val: 0 };
        gsap.to(state, {
            val: target,
            duration: 1.8,
            ease: 'power2.out',
            onUpdate: () => { el.textContent = Math.round(state.val) + suffix; },
            onComplete: () => { el.textContent = target + suffix; }
        });
    }

    /* =========================================================
       CUSTOM CURSOR (dot + ring + label mode)
    ========================================================= */
    function initCustomCursor() {
        if (!finePointer || reduceMotion) return;
        const dot   = document.querySelector('.cursor-dot');
        const ring  = document.querySelector('.cursor-ring');
        const label = document.querySelector('.cursor-label');
        if (!dot || !ring) return;

        // Centre the cursors before first move so they don't flash top-left
        dot.style.transform  = 'translate(-50%, -50%) translate(50vw, 50vh)';
        ring.style.transform = 'translate(-50%, -50%) translate(50vw, 50vh)';

        if (!hasGSAP()) {
            // Fallback: instant positioning
            window.addEventListener('pointermove', (e) => {
                dot.style.transform  = 'translate(-50%, -50%) translate(' + e.clientX + 'px,' + e.clientY + 'px)';
                ring.style.transform = 'translate(-50%, -50%) translate(' + e.clientX + 'px,' + e.clientY + 'px)';
            }, { passive: true });
            return;
        }

        const dotX  = gsap.quickTo(dot,  'x', { duration: 0.06, ease: 'power3' });
        const dotY  = gsap.quickTo(dot,  'y', { duration: 0.06, ease: 'power3' });
        const ringX = gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3' });
        const ringY = gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3' });

        gsap.set([dot, ring], { x: window.innerWidth / 2, y: window.innerHeight / 2 });

        let shown = false;
        window.addEventListener('pointermove', (e) => {
            if (!shown) {
                gsap.to([dot, ring], { opacity: 1, duration: 0.3 });
                shown = true;
            }
            dotX(e.clientX);  dotY(e.clientY);
            ringX(e.clientX); ringY(e.clientY);
        }, { passive: true });

        // Label mode on [data-cursor] elements
        document.querySelectorAll('[data-cursor]').forEach(el => {
            el.addEventListener('pointerenter', () => {
                ring.classList.add('label-mode');
                dot.classList.add('hidden');
                if (label) label.textContent = el.getAttribute('data-cursor') || '';
            });
            el.addEventListener('pointerleave', () => {
                ring.classList.remove('label-mode');
                dot.classList.remove('hidden');
            });
        });
    }

    /* =========================================================
       GSAP REVEALS
    ========================================================= */
    function initGSAP() {
        if (!hasGSAP()) return;
        if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

        if (reduceMotion || isLite()) {
            // Force all reveal-affected elements to their end state
            gsap.set(
                '.hero-eyebrow, .hero h1, #dynamic-role, .hero-buttons .btn, .hero-image, ' +
                '.section-head, .about-text, .skill-tag, .stat-item, ' +
                '.project-card, .cert-card, #contact-text, .contact-links .btn',
                { opacity: 1, y: 0, x: 0, scale: 1, clearProps: 'transform' }
            );
            return;
        }

        // Hero entrance
        const tl = gsap.timeline({ delay: 0.15 });
        tl.from('.hero-eyebrow',      { opacity: 0, y: 20, duration: 0.7, ease: 'power2.out' })
          .from('.hero h1',           { opacity: 0, y: 30, duration: 0.9, ease: 'power3.out' }, '-=0.5')
          .from('#dynamic-role',      { opacity: 0,             duration: 0.6 }, '-=0.4')
          .from('.hero-buttons .btn', { opacity: 0, y: 20, duration: 0.6, stagger: 0.1, ease: 'power2.out' }, '-=0.3')
          .from('.hero-image',        { opacity: 0, scale: 0.95, duration: 0.9, ease: 'power2.out' }, '-=0.8');

        const st = window.ScrollTrigger;

        gsap.utils.toArray('.section-head').forEach(head => {
            gsap.from(head, {
                scrollTrigger: st ? { trigger: head, start: 'top 85%' } : undefined,
                opacity: 0, y: 30, duration: 0.8, ease: 'power2.out'
            });
        });

        gsap.from('.about-text', {
            scrollTrigger: st ? { trigger: '.about-text', start: 'top 85%' } : undefined,
            opacity: 0, y: 20, duration: 0.8
        });

        gsap.from('.skill-tag', {
            scrollTrigger: st ? { trigger: '.skills-container', start: 'top 85%' } : undefined,
            opacity: 0, y: 10, scale: 0.9, duration: 0.5, stagger: 0.04
        });

        gsap.from('.stat-item', {
            scrollTrigger: st ? { trigger: '.stats-row', start: 'top 85%' } : undefined,
            opacity: 0, y: 20, duration: 0.7, stagger: 0.1
        });

        gsap.from('.project-card', {
            scrollTrigger: st ? { trigger: '.projects-grid', start: 'top 80%' } : undefined,
            opacity: 0, y: 40, duration: 0.8, stagger: 0.12, ease: 'power2.out'
        });

        gsap.from('.cert-card', {
            scrollTrigger: st ? { trigger: '.certificates-grid', start: 'top 80%' } : undefined,
            opacity: 0, y: 30, duration: 0.7, stagger: 0.1
        });

        gsap.from('#contact-text', {
            scrollTrigger: st ? { trigger: '.contact-section', start: 'top 80%' } : undefined,
            opacity: 0, y: 20, duration: 0.7
        });

        gsap.from('.contact-links .btn', {
            scrollTrigger: st ? { trigger: '.contact-links', start: 'top 85%' } : undefined,
            opacity: 0, y: 15, duration: 0.5, stagger: 0.06
        });
    }

    /* =========================================================
       MARQUEE
    ========================================================= */
    function initMarquee() {
        if (!hasGSAP()) return;
        const track = document.querySelector('.marquee-track');
        if (!track) return;

        // Duplicate once for seamless loop
        if (!track.dataset.duplicated) {
            track.innerHTML += track.innerHTML;
            track.dataset.duplicated = '1';
        }

        if (reduceMotion || isLite()) return;

        const start = () => {
            const half = track.scrollWidth / 2;
            if (!half) return;
            gsap.to(track, {
                x: -half,
                duration: half / 60,
                ease: 'none',
                repeat: -1
            });
        };

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(start);
        } else {
            start();
        }
    }

    /* =========================================================
       LENIS + anchor navigation
    ========================================================= */
    function initLenis() {
        if (reduceMotion || !window.Lenis) return;

        const lenis = new window.Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true
        });

        if (hasGSAP() && window.ScrollTrigger) {
            lenis.on('scroll', window.ScrollTrigger.update);
            gsap.ticker.add((time) => lenis.raf(time * 1000));
            gsap.ticker.lagSmoothing(0);
        } else {
            (function raf(time) {
                lenis.raf(time);
                requestAnimationFrame(raf);
            })(performance.now());
        }

        // Anchor links
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (!href || href === '#') return;
                const target = document.querySelector(href);
                if (!target) return;
                e.preventDefault();
                lenis.scrollTo(target, { offset: -80 });
            });
        });
    }

    /* =========================================================
       3D TILT
    ========================================================= */
    function initTilt() {
        if (!finePointer || reduceMotion || isLite() || !hasGSAP()) return;

        document.querySelectorAll('.project-card, .cert-card').forEach(card => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                gsap.to(card, {
                    rotationX: -y * 6,
                    rotationY: x * 6,
                    transformPerspective: 900,
                    duration: 0.4,
                    ease: 'power2.out',
                    overwrite: 'auto'
                });
            });
            card.addEventListener('pointerleave', () => {
                gsap.to(card, {
                    rotationX: 0, rotationY: 0,
                    duration: 0.6, ease: 'power2.out',
                    overwrite: 'auto'
                });
            });
        });
    }

    /* =========================================================
       MAGNETIC BUTTONS
    ========================================================= */
    function initMagnetic() {
        if (!finePointer || reduceMotion || isLite() || !hasGSAP()) return;

        document.querySelectorAll('.btn, .btn-small').forEach(btn => {
            btn.addEventListener('pointermove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                gsap.to(btn, { x: x * 0.22, y: y * 0.32, duration: 0.4, ease: 'power2.out' });
            });
            btn.addEventListener('pointerleave', () => {
                gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
            });
        });
    }
})();