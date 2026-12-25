(function () {
  'use strict';
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSubpage = document.body.classList.contains('subpage');
  const topbar = document.getElementById('topbar');

  // 1. Sticky topbar + subtle parallax (rAF + desktop only)
  const parallaxEls = Array.from(document.querySelectorAll('.parallax'));
  const isMobileView = () => window.matchMedia('(max-width: 900px)').matches;
  let scrollTicking = false;
  const updateScroll = () => {
    scrollTicking = false;
    const y = window.scrollY;
    if (topbar) topbar.classList.toggle('scrolled', isSubpage || y > 24);
    if (!prefersReduced && !isMobileView()) {
      parallaxEls.forEach((el) => {
        const pRect = el.parentElement.getBoundingClientRect();
        const speed = parseFloat(el.dataset.speed || '0.05');
        const raw = (pRect.top + pRect.height / 2 - window.innerHeight / 2) * speed;
        const shift = Math.max(-28, Math.min(28, raw));
        const rot = el.dataset.rot || '0deg';
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) rotate(${rot})`;
      });
    }
  };
  const onScroll = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScroll);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  updateScroll();

  // 2. Smooth scroll reveals
  if (!prefersReduced && 'IntersectionObserver' in window && !isSubpage) {
    document.documentElement.classList.add('js-anim');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.14 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  // 3. Active nav highlight (hash anchors only; page URLs use aria-current)
  const navLinks = Array.from(document.querySelectorAll('.nav a'));
  const hashLinks = navLinks.filter((a) => (a.getAttribute('href') || '').startsWith('#'));
  const targets = hashLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && targets.length) {
    const nio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const id = '#' + e.target.id;
          hashLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === id));
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    targets.forEach((t) => nio.observe(t));
  }

  // 4. Cosmic Teaser Video Modal (root-relative paths work on every page)
  const openBtn = document.getElementById('open-video-btn');
  const modal = document.getElementById('video-modal');
  const closeBtn = document.getElementById('close-video-btn');
  const video = document.getElementById('cosmos-video');
  const modalTitle = document.getElementById('cosmos-modal-title');
  const openModal = () => {
    if (!modal) return;
    const isMob = window.matchMedia('(max-width: 900px)').matches;
    const basePrefix = isSubpage ? '../' : '';
    const desiredSrc = isMob ? `${basePrefix}assets/video/teaser-cosmos-mobile.mp4` : `${basePrefix}assets/video/teaser-cosmos-4k-audio.mp4`;
    if (modalTitle) {
      modalTitle.textContent = isMob ? 'Verde Essência — Filme de apresentação' : 'Verde Essência — Filme de apresentação (4K)';
    }
    if (video && video.getAttribute('src') !== desiredSrc) {
      video.setAttribute('src', desiredSrc);
      video.load();
    }
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (video) { video.currentTime = 0; video.play().catch(() => {}); }
  };
  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
    if (video) video.pause();
  };
  if (openBtn) openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  // 5. Copy-to-clipboard toast hint on phone/email double-action
  const toast = document.getElementById('toast');
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };
  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.addEventListener('click', () => {
      const val = el.dataset.copy;
      if (navigator.clipboard && val) {
        navigator.clipboard.writeText(val).then(() => showToast(`Copiado: ${val}`)).catch(() => {});
      }
    });
  });

  // 6. Mobile hamburger drawer
  const menuBtn = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    const closeDrawer = () => {
      drawer.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
    drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  }

  // 7. Chips King eagle wink when scrolling past (and on click/tap)
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eagleWraps = document.querySelectorAll('.ck-eagle-wrap');
  if (eagleWraps.length && !reduceMotion) {
    const triggerWink = (wrap) => {
      wrap.classList.remove('is-winking');
      void wrap.offsetWidth;
      wrap.classList.add('is-winking');
    };
    eagleWraps.forEach((wrap) => {
      wrap.addEventListener('animationend', (e) => {
        if (e.animationName === 'ckEagleBlink') wrap.classList.remove('is-winking');
      });
      wrap.addEventListener('click', () => triggerWink(wrap));
    });
    if ('IntersectionObserver' in window) {
      const timers = new WeakMap();
      const winkObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            if (!el.dataset.winkDone) {
              el.dataset.winkDone = '1';
              const tid = setTimeout(() => triggerWink(el), 360);
              timers.set(el, tid);
            }
          } else {
            const tid = timers.get(el);
            if (tid) clearTimeout(tid);
            delete el.dataset.winkDone;
            el.classList.remove('is-winking');
          }
        });
      }, { threshold: 0.45 });
      eagleWraps.forEach((wrap) => winkObs.observe(wrap));
    }
  }

  // 8. Kidzz banana squad wave + gentle sway on scroll (and click/tap)
  const squadWraps = document.querySelectorAll('.banana-squad-center');
  if (squadWraps.length && !reduceMotion) {
    const triggerWave = (wrap) => {
      wrap.classList.remove('is-waving');
      void wrap.offsetWidth;
      wrap.classList.add('is-waving');
    };
    squadWraps.forEach((wrap) => {
      wrap.addEventListener('animationend', (e) => {
        if (e.animationName === 'kidzzArmWave') wrap.classList.remove('is-waving');
      });
      wrap.addEventListener('click', () => triggerWave(wrap));
    });
    if ('IntersectionObserver' in window) {
      const waveTimers = new WeakMap();
      const waveObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            if (!el.dataset.waveDone) {
              el.dataset.waveDone = '1';
              const tid = setTimeout(() => triggerWave(el), 300);
              waveTimers.set(el, tid);
            }
          } else {
            const tid = waveTimers.get(el);
            if (tid) clearTimeout(tid);
            delete el.dataset.waveDone;
            el.classList.remove('is-waving');
          }
        });
      }, { threshold: 0.35 });
      squadWraps.forEach((wrap) => waveObs.observe(wrap));
    }
  }
})();

// 9. Formulário de contato -> contato@souleal.com (via FormSubmit)
(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = document.getElementById('cf-status');
  const btn = form.querySelector('.cf-btn');
  const btnHTML = btn.innerHTML;
  const setStatus = (html, cls) => { status.className = 'cf-status ' + (cls || ''); status.innerHTML = html; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = ['nome', 'contato', 'mensagem'].map((n) => form.elements[n]);
    fields.forEach((f) => f.classList.remove('cf-invalid'));
    const bad = fields.filter((f) => f.value.trim().length < (f.name === 'mensagem' ? 5 : 3));
    if (bad.length) {
      bad.forEach((f) => f.classList.add('cf-invalid'));
      bad[0].focus();
      setStatus('Preencha nome, contato e mensagem para enviar.', 'err');
      return;
    }
    if (form.elements._honey.value) return; // bot
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    setStatus('');
    try {
      const res = await fetch('https://formsubmit.co/ajax/contato@souleal.com', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === 'false' || data.success === false) throw new Error('send failed');
      form.reset();
      setStatus('Mensagem enviada! Entraremos em contato em breve.', 'ok');
    } catch (err) {
      setStatus('Não foi possível enviar agora. Fale com a gente pelo <a href="https://wa.me/5551996015945" target="_blank" rel="noopener noreferrer">WhatsApp</a> ou em <a href="mailto:contato@souleal.com">contato@souleal.com</a>.', 'err');
    } finally {
      btn.disabled = false;
      btn.innerHTML = btnHTML;
    }
  });
})();

// 10. Verde Essência v12 — efeito 3D real "saltando da tela" (scroll + inclinação do mouse + sombra dinâmica a 60fps)
(() => {
  const section = document.getElementById('verde-essencia');
  if (!section || !section.classList.contains('ve-v11')) return;
  const layers = Array.from(section.querySelectorAll('[data-ve-parallax]'));
  const bottleGroup = section.querySelector('[data-ve-bottle-group]');
  if (!layers.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const finePointer = window.matchMedia('(pointer: fine)').matches;
  let targetMx = 0, targetMy = 0;
  let curMx = 0, curMy = 0;
  let rafId = null;

  const renderFrame = () => {
    rafId = null;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    // Normalized scroll progress: 0 when centered in viewport, +1 entering from bottom, -1 leaving upward
    const raw = (rect.top + rect.height / 2 - vh / 2) / (vh * 0.72 + rect.height * 0.28);
    const p = Math.max(-1.25, Math.min(1.25, raw));
    // Pop curve peaks cleanly at 1.0 when section is centered in front of the viewer
    const pop = Math.max(0, 1 - Math.abs(p) * 1.15);
    const isMob = window.matchMedia('(max-width: 900px)').matches;
    const amp = isMob ? 0.54 : 1.0;

    // Smooth mouse lerp on desktop
    if (finePointer && !isMob) {
      curMx += (targetMx - curMx) * 0.085;
      curMy += (targetMy - curMy) * 0.085;
    } else {
      curMx = 0; curMy = 0;
    }

    layers.forEach((el) => {
      const py = parseFloat(el.dataset.py || '0') * amp;
      const px = parseFloat(el.dataset.px || '0') * amp;
      const zMax = parseFloat(el.dataset.z || '40') * (isMob ? 0.65 : 1.0);
      const rxAmp = parseFloat(el.dataset.rx || '10') * (isMob ? 0.7 : 1.0);
      const ryAmp = parseFloat(el.dataset.ry || '12') * (isMob ? 0.7 : 1.0);
      const rot = parseFloat(el.dataset.rot || '0');
      const scPeak = parseFloat(el.dataset.scale || '1.08');
      const mAmp = parseFloat(el.dataset.mouse || '14');
      const shBase = parseFloat(el.dataset.shadow || '14');

      // Depth surges forward cleanly toward the viewer as section centers!
      const tz = Math.max(6, (pop * zMax) + (1 - Math.abs(p)) * 8);
      const tx = (p * -px) + (curMx * mAmp);
      const ty = (p * -py) + (curMy * mAmp * 0.85);
      const rx = (p * -rxAmp) + (-curMy * 14);
      const ry = (p * ryAmp) + (curMx * 18);
      const rz = p * rot;
      // Smooth scale pop: slightly recessed entering/exiting, boldly jumping out when centered!
      const sc = 0.92 + (scPeak - 0.92) * pop;

      // Dynamic realistic studio drop shadow grows softer/further as slice jumps forward off the wall
      const shX = (6 + pop * shBase * 0.55) - curMx * 10;
      const shY = (8 + pop * shBase * 1.15) - curMy * 10;
      const shBlur = 10 + pop * shBase * 1.15;
      const shOp = (0.30 + pop * 0.14).toFixed(2);

      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      el.style.filter = `drop-shadow(${shX.toFixed(1)}px ${shY.toFixed(1)}px ${shBlur.toFixed(1)}px rgba(5,16,9,${shOp}))`;
    });

    // Subtle grounded micro-shift on bottle + foreground splash together (zero seam!)
    if (bottleGroup) {
      const bx = curMx * -5;
      const by = (p * -8 * amp) + (curMy * -4);
      bottleGroup.style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 0)`;
    }

    // Keep animating smoothly while pointer eases toward target
    if (finePointer && !isMob && (Math.abs(targetMx - curMx) > 0.002 || Math.abs(targetMy - curMy) > 0.002)) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  const schedule = () => {
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  if (finePointer) {
    section.addEventListener('mousemove', (e) => {
      const r = section.getBoundingClientRect();
      targetMx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetMy = ((e.clientY - r.top) / r.height - 0.5) * 2;
      schedule();
    }, { passive: true });
    section.addEventListener('mouseleave', () => {
      targetMx = 0; targetMy = 0;
      schedule();
    }, { passive: true });
  }
  schedule();
})();
