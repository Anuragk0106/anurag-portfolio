/* Shared 3D particle canvas, subtle tilt, scroll reveal, and modal/video logic
   for isolated portfolio pages. ZERO cross-track links or references. */

(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* --- 1. Subtle 3D Parallax Floating Particles Canvas --- */
  const canvas = document.getElementById('bgParticles');
  if (canvas && !reduced) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1;
    let mx = 0, my = 0, tmx = 0, tmy = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const COUNT = Math.min(62, Math.max(30, Math.floor((window.innerWidth * window.innerHeight) / 28000)));
    const particles = [];
    for (let i = 0; i < COUNT; i++) {
      const z = 0.25 + Math.random() * 0.95; // depth layer
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        z: z,
        vx: (Math.random() - 0.5) * 0.28 * z,
        vy: (Math.random() - 0.5) * 0.24 * z,
        r: (0.9 + Math.random() * 1.9) * z,
        gold: i % 3 === 0,
      });
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', function (e) {
      tmx = (e.clientX / w - 0.5) * 28;
      tmy = (e.clientY / h - 0.5) * 20;
    }, { passive: true });

    function tick() {
      mx += (tmx - mx) * 0.045;
      my += (tmy - my) * 0.045;
      ctx.clearRect(0, 0, w, h);

      // Move particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -30) p.x = w + 30;
        if (p.x > w + 30) p.x = -30;
        if (p.y < -30) p.y = h + 30;
        if (p.y > h + 30) p.y = -30;
      }

      // Soft depth-linked constellation lines
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x + mx * a.z;
        const ay = a.y + my * a.z;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const bx = b.x + mx * b.z;
          const by = b.y + my * b.z;
          const dx = ax - bx;
          const dy = ay - by;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.14 * Math.min(a.z, b.z);
            ctx.strokeStyle = a.gold
              ? 'rgba(201, 164, 92,' + alpha.toFixed(3) + ')'
              : 'rgba(131, 182, 176,' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      // Draw glowing particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const px = p.x + mx * p.z;
        const py = p.y + my * p.z;
        const alpha = 0.25 + p.z * 0.42;
        ctx.fillStyle = p.gold
          ? 'rgba(201, 164, 92,' + alpha.toFixed(3) + ')'
          : 'rgba(131, 182, 176,' + (alpha * 0.85).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* --- 2. Restrained 3D Tilt on Cards & Hero Stage --- */
  if (finePointer && !reduced) {
    document.querySelectorAll('.visual-stage, .p-card').forEach(function (el) {
      const amt = el.classList.contains('visual-stage') ? 2.4 : 3.6;
      el.addEventListener('pointermove', function (e) {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--tilt-x', (x * amt).toFixed(2) + 'deg');
        el.style.setProperty('--tilt-y', (-y * amt).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', function () {
        el.style.removeProperty('--tilt-x');
        el.style.removeProperty('--tilt-y');
      });
    });
  }

  /* --- 3. Scroll Reveal --- */
  const reveals = document.querySelectorAll('.proof-cell, .section-head, .p-card, .exp-panel, .method-strip, .demo-band, .contact-band');
  if (!reduced && 'IntersectionObserver' in window) {
    document.body.classList.add('motion-ready');
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });
    reveals.forEach(function (el) {
      const idx = el.matches('.proof-cell, .p-card') && el.parentElement
        ? Array.from(el.parentElement.children).indexOf(el)
        : 0;
      el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', Math.min(idx * 75, 280) + 'ms');
      io.observe(el);
    });
  }

  /* --- 4. Active Rail Navigation Highlight --- */
  const navLinks = Array.from(document.querySelectorAll('.rail-link[href^="#"]'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    const sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
    const navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
          });
        }
      });
    }, { rootMargin: '-25% 0px -60% 0px' });
    sections.forEach(function (s) { navIO.observe(s); });
  }

  /* --- 5. Modal Dossier & Video Player --- */
  const backdrop = document.getElementById('modalBackdrop');
  const body = document.getElementById('modalBody');
  const closeBtn = document.getElementById('modalClose');
  if (!backdrop || !body || !closeBtn) return;

  function openModal(html) {
    body.innerHTML = html;
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    backdrop.classList.remove('open');
    body.innerHTML = '';
    document.body.style.overflow = '';
  }
  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && backdrop.classList.contains('open')) closeModal(); });

  function renderVideo(cfg) {
    const title = cfg.title || 'Intro Pitch';
    const sub = cfg.subtitle || '';
    const url = (cfg.embedUrl || '').trim();
    if (!url) {
      openModal(
        '<div class="eyebrow" style="color:var(--gold);margin-bottom:8px;">VIDEO SLOT READY</div>' +
        '<h3>' + title + '</h3>' +
        (sub ? '<p class="modal-sub">' + sub + '</p>' : '') +
        '<div class="video-placeholder"><strong>Recording Dropping Shortly</strong>' +
        '<p>Paste your YouTube/Loom embed URL or MP4 path into <code>embedUrl</code> inside <code>window.PAGE_DATA.videos</code> on this page to activate playback immediately.</p></div>'
      );
      return;
    }
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
      openModal('<h3>' + title + '</h3>' + (sub ? '<p class="modal-sub">' + sub + '</p>' : '') +
        '<video class="video-embed" src="' + url + '" controls autoplay playsinline></video>');
    } else {
      const sep = url.includes('?') ? '&' : '?';
      openModal('<h3>' + title + '</h3>' + (sub ? '<p class="modal-sub">' + sub + '</p>' : '') +
        '<iframe class="video-embed" src="' + url + sep + 'autoplay=1&rel=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>');
    }
  }

  function renderCase(item) {
    openModal(
      '<div class="eyebrow" style="color:var(--gold);margin-bottom:6px;">' + item.tag + '</div>' +
      '<h3>' + item.title + '</h3>' +
      '<p class="modal-sub">' + item.subtitle + '</p>' +
      '<div class="modal-grid">' +
        '<div class="m-box"><h4>Challenge &amp; Context</h4><p>' + item.problem + '</p></div>' +
        '<div class="m-box"><h4>What Made My Approach Different</h4><p>' + item.unique + '</p></div>' +
      '</div>' +
      (item.execution ? '<div class="m-box"><h4>Execution &amp; Stakeholders</h4><p>' + item.execution + '</p></div>' : '') +
      '<div class="m-outcome"><strong>Outcome:</strong> ' + item.outcome + '</div>'
    );
  }

  document.querySelectorAll('[data-video-trigger]').forEach(function (el) {
    el.addEventListener('click', function () {
      const key = el.getAttribute('data-video-trigger');
      const videos = (window.PAGE_DATA && window.PAGE_DATA.videos) || {};
      if (videos[key]) renderVideo(videos[key]);
    });
  });

  document.querySelectorAll('[data-case-id]').forEach(function (el) {
    el.addEventListener('click', function () {
      const id = el.getAttribute('data-case-id');
      const cases = (window.PAGE_DATA && window.PAGE_DATA.cases) || {};
      if (cases[id]) renderCase(cases[id]);
    });
  });
})();
