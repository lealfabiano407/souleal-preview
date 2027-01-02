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
    }, { threshold: 0.06 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  // 3. Active nav highlight (hash anchors only; page URLs use aria-current)
  const navLinks = Array.from(document.querySelectorAll('.nav a'));
  const hashLinks = navLinks.filter((a) => (a.getAttribute('href') || '').startsWith('#'));
  const targets = hashLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && targets.length) {
    const intersectingIds = new Set();
    const nio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const id = '#' + e.target.id;
        if (e.isIntersecting) intersectingIds.add(id);
        else intersectingIds.delete(id);
      });
      const activeId = hashLinks.map((a) => a.getAttribute('href')).find((h) => intersectingIds.has(h)) || null;
      hashLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === activeId));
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
      menuBtn.setAttribute('aria-label', 'Abrir menu');
    };
    menuBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    });
    drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  }

  // 7. Chips King eagle wink: ONCE when the stage locks cleanly in frame, then ONLY on direct hover/tap/click/keyboard
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eagleWraps = document.querySelectorAll('.ck-eagle-wrap');
  if (eagleWraps.length && !reduceMotion) {
    eagleWraps.forEach((wrap) => {
      let lastWink = 0;
      const triggerWink = () => {
        const now = Date.now();
        if (wrap.classList.contains('is-winking') || now - lastWink < 500) return;
        lastWink = now;
        void wrap.offsetWidth;
        wrap.classList.add('is-winking');
      };
      wrap.addEventListener('animationend', (e) => {
        if (e.animationName === 'ckEagleBlink' || e.animationName === 'ckEagleBlinkSmooth') {
          wrap.classList.remove('is-winking');
        }
      });
      wrap.addEventListener('pointerenter', () => triggerWink());
      wrap.addEventListener('click', () => triggerWink());
      if (wrap.tagName !== 'BUTTON') {
        wrap.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerWink();
          }
        });
      }

      // Arrival wink ONCE per visit when #chips-king locks cleanly in frame; resets after leaving the screen completely
      const stage = wrap.closest('.ck-stage');
      const bridge = stage && stage.closest('.ck-rec-bridge');
      if (stage && bridge) {
        let hasWinkedThisVisit = false;
        let arrivalTimer = null;
        const slab = bridge.querySelector('.rec-slab-section');
        const ctas = stage.querySelector('.ck-stage-actions');
        const isStageFramed = () => {
          const stickyTop = window.innerWidth <= 900 ? 64 : 72;
          const bRect = bridge.getBoundingClientRect();
          const eRect = wrap.getBoundingClientRect();
          const locked = bRect.top <= stickyTop + 12;
          const eagleInView = eRect.top >= stickyTop - 8 && eRect.bottom <= window.innerHeight - 16;
          let slabClear = true;
          if (slab && ctas) {
            slabClear = slab.getBoundingClientRect().top > ctas.getBoundingClientRect().bottom + 10;
          }
          return locked && eagleInView && slabClear;
        };
        const isCompletelyLeft = () => {
          const stickyTop = window.innerWidth <= 900 ? 64 : 72;
          const bRect = bridge.getBoundingClientRect();
          const vh = window.innerHeight || 820;
          return bRect.bottom <= stickyTop || bRect.top >= vh;
        };
        function checkFramed() {
          if (isCompletelyLeft()) {
            hasWinkedThisVisit = false;
            if (arrivalTimer) {
              clearTimeout(arrivalTimer);
              arrivalTimer = null;
            }
            return;
          }
          if (hasWinkedThisVisit) return;
          if (isStageFramed()) {
            if (!arrivalTimer) {
              arrivalTimer = setTimeout(() => {
                arrivalTimer = null;
                if (!hasWinkedThisVisit && !document.hidden && isStageFramed()) {
                  hasWinkedThisVisit = true;
                  triggerWink();
                }
              }, 280);
            }
          } else if (arrivalTimer) {
            clearTimeout(arrivalTimer);
            arrivalTimer = null;
          }
        }
        window.addEventListener('scroll', checkFramed, { passive: true });
        window.addEventListener('resize', checkFramed, { passive: true });
        checkFramed();
      }
    });
  }

  // 8. Kidzz banana squad wave (5x) on scroll enter, hover, click/tap & keyboard
  const squadWraps = document.querySelectorAll('.banana-squad-center');
  if (squadWraps.length && !reduceMotion) {
    const triggerWave = (wrap) => {
      wrap.classList.remove('is-waving');
      void wrap.offsetWidth;
      wrap.classList.add('is-waving');
    };
    squadWraps.forEach((wrap) => {
      wrap.addEventListener('animationend', (e) => {
        if (e.animationName === 'kidzzArmWave' || e.animationName === 'kzArmWave5') {
          wrap.classList.remove('is-waving');
        }
      });
      wrap.addEventListener('click', () => triggerWave(wrap));
      wrap.addEventListener('mouseenter', () => {
        if (!wrap.classList.contains('is-waving')) triggerWave(wrap);
      });
      wrap.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerWave(wrap);
        }
      });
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
  const btn = form.querySelector('.ct-open-btn, .cf-btn');
  if (!btn) return;
  const btnHTML = btn.innerHTML;
  const setStatus = (html, cls) => {
    if (!status) return;
    status.className = 'cf-status ' + (cls || '');
    status.innerHTML = html;
  };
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

// 10. Verde Essência v13 — garrafa e líquido 100% fixos; somente as 4 rodelas 4K em 3D seguro (nunca encostam na garrafa)
(() => {
  const section = document.getElementById('verde-essencia');
  if (!section || !section.classList.contains('ve-v11')) return;
  const layers = Array.from(section.querySelectorAll('[data-ve-parallax]'));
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
    const raw = (rect.top + rect.height / 2 - vh / 2) / (vh * 0.62 + rect.height * 0.18);
    const p = Math.max(-1.15, Math.min(1.15, raw));
    const pop = Math.max(0, 1 - Math.abs(p) * 0.95);
    const isMob = window.matchMedia('(max-width: 900px)').matches;
    const amp = isMob ? 0.62 : 1.0;

    if (finePointer && !isMob) {
      curMx += (targetMx - curMx) * 0.08;
      curMy += (targetMy - curMy) * 0.08;
    } else {
      curMx = 0; curMy = 0;
    }

    layers.forEach((el) => {
      const py = parseFloat(el.dataset.py || '0') * amp;
      const px = parseFloat(el.dataset.px || '0') * amp;
      const zMax = parseFloat(el.dataset.z || '36') * (isMob ? 0.6 : 1.0);
      const rxAmp = parseFloat(el.dataset.rx || '10') * (isMob ? 0.65 : 1.0);
      const ryAmp = parseFloat(el.dataset.ry || '12') * (isMob ? 0.65 : 1.0);
      const baseRot = parseFloat(el.dataset.baseRot || '0');
      const rot = parseFloat(el.dataset.rot || '0');
      const scPeak = parseFloat(el.dataset.scale || '1.05');
      const mAmp = parseFloat(el.dataset.mouse || '12');
      const shBase = parseFloat(el.dataset.shadow || '12');
      
      // Strictly positive Z planes so no slice ever slips behind the plaster wall photo
      const tz = Math.max(8, (pop * zMax) + (1 - Math.abs(p)) * 6);
      const tx = (p * -px) + (curMx * mAmp);
      const ty = (p * -py) + (curMy * mAmp * 0.8);
      const rx = (p * -rxAmp) + (-curMy * 11);
      const ry = (p * ryAmp) + (curMx * 14);
      const rz = baseRot + p * rot;
      // Gentle controlled scale surge so slices stay refined and NEVER crowd the bottle
      const sc = 0.94 + (scPeak - 0.94) * pop;

      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    });

    if (finePointer && !isMob && (Math.abs(targetMx - curMx) > 0.002 || Math.abs(targetMy - curMy) > 0.002)) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  const schedule = () => { if (!rafId) rafId = requestAnimationFrame(renderFrame); };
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

// 11. Kidzz — Maquete 3D limpa em 4 planos no scroll (+ leve paralaxe de mouse no PC; sem nuvens, sem sol, sem recorte)
(() => {
  const section = document.getElementById('kidzz');
  if (!section || !section.classList.contains('kz-stage')) return;
  const layers = Array.from(section.querySelectorAll('[data-kz-parallax]'));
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
    const vh = window.innerHeight || 820;
    const raw = (rect.top + rect.height / 2 - vh / 2) / (vh * 0.65 + rect.height * 0.25);
    const p = Math.max(-1.05, Math.min(1.05, raw));
    const isMob = window.matchMedia('(max-width: 900px)').matches;
    const amp = isMob ? 0.45 : 1.0;

    if (finePointer && !isMob) {
      curMx += (targetMx - curMx) * 0.08;
      curMy += (targetMy - curMy) * 0.08;
    } else {
      curMx = 0; curMy = 0;
    }

    layers.forEach((el) => {
      const isSquad = el.classList.contains('kz-squad-stage');
      const py = parseFloat(el.dataset.kzPy || '0') * (isMob ? (isSquad ? 0.25 : 0.45) : 1.0);
      const rotAmp = parseFloat(el.dataset.kzRot || '0') * (isMob ? 0.4 : 1.0);
      const mxAmp = parseFloat(el.dataset.kzMx || '0') * (isMob ? 0 : 1);
      const myAmp = parseFloat(el.dataset.kzMy || '0') * (isMob ? 0 : 1);

      const tx = curMx * mxAmp;
      const rawTy = p * -py + curMy * myAmp;
      const ty = isMob && isSquad ? Math.min(0, rawTy) : rawTy;
      const rz = p * rotAmp + curMx * (rotAmp ? 0.8 : 0);

      el.style.transform = rz
        ? `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rz.toFixed(2)}deg)`
        : `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    });

    if (finePointer && !isMob && (Math.abs(targetMx - curMx) > 0.002 || Math.abs(targetMy - curMy) > 0.002)) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  const schedule = () => { if (!rafId) rafId = requestAnimationFrame(renderFrame); };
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

// 12. Home v2 — Slider full-bleed "Uma fruta, quatro caminhos" (setas, abas, teclado e swipe no celular)
(() => {
  const slider = document.getElementById('brand-slider');
  if (!slider) return;
  const slides = Array.from(slider.querySelectorAll('.hm-slide'));
  const dots = Array.from(slider.querySelectorAll('.hm-dot'));
  const prevBtn = document.getElementById('sl-prev');
  const nextBtn = document.getElementById('sl-next');
  if (!slides.length) return;

  const AUTO_MS = 6500;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = slides.findIndex((s) => s.classList.contains('is-active'));
  if (current < 0) current = 0;
  let timer = null;
  let paused = false;

  const stopAuto = () => {
    if (timer) { clearTimeout(timer); timer = null; }
  };

  const scheduleAuto = () => {
    stopAuto();
    if (reduceMotion || paused || document.hidden) return;
    timer = setTimeout(() => go(current + 1), AUTO_MS);
  };

  const setPaused = (next) => {
    paused = next;
    slider.classList.toggle('is-paused', paused);
    if (paused) stopAuto();
    else scheduleAuto();
  };

  const go = (idx) => {
    current = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => {
      const active = i === current;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    dots.forEach((d, i) => {
      const active = i === current;
      d.classList.remove('is-active');
      if (active) {
        void d.offsetWidth;
        d.classList.add('is-active');
      }
      d.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    slider.classList.toggle('is-light', slides[current].dataset.theme === 'light');
    if (slides[current].classList.contains('hm-slide--chips') && !reduceMotion) {
      const slideEagle = slides[current].querySelector('.ck-eagle-wrap');
      if (slideEagle) {
        slideEagle.classList.remove('is-winking');
        clearTimeout(slideEagle._enterWinkTimer);
        slideEagle._enterWinkTimer = setTimeout(() => {
          if (!slides[current].classList.contains('hm-slide--chips')) return;
          void slideEagle.offsetWidth;
          slideEagle.classList.add('is-winking');
        }, 320);
      }
    }
    scheduleAuto();
  };

  if (prevBtn) prevBtn.addEventListener('click', () => go(current - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => go(current + 1));
  dots.forEach((d) => {
    d.addEventListener('click', () => go(parseInt(d.dataset.slide || '0', 10)));
  });

  slider.addEventListener('mouseenter', () => setPaused(true));
  slider.addEventListener('mouseleave', () => setPaused(false));
  slider.addEventListener('focusin', () => setPaused(true));
  slider.addEventListener('focusout', () => {
    if (!slider.contains(document.activeElement)) setPaused(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAuto();
    else scheduleAuto();
  });

  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
  });

  let startX = 0;
  let startY = 0;
  slider.addEventListener('touchstart', (e) => {
    if (!e.touches.length) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    stopAuto();
  }, { passive: true });
  slider.addEventListener('touchend', (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? current + 1 : current - 1);
    } else {
      scheduleAuto();
    }
  }, { passive: true });

  go(current);
})();

/* Ciclo clicável em 3 etapas — Nada vai fora (#impacto) */
(function () {
  const root = document.getElementById('impact-cycle');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('.hm-cycle-tab'));
  const panels = Array.from(root.querySelectorAll('.hm-cycle-panel'));
  const imgs = Array.from(document.querySelectorAll('#cycle-frame .hm-cycle-img'));
  const badge = document.getElementById('cycle-badge');
  const frame = document.getElementById('cycle-frame');
  const nextBtn = document.getElementById('cycle-next');
  const labels = [
    '<b>01 / 03</b> · Do bananal',
    '<b>02 / 03</b> · Novos produtos',
    '<b>03 / 03</b> · Na comunidade',
  ];
  let active = Math.max(0, tabs.findIndex((t) => t.classList.contains('is-active')));

  function setStep(idx) {
    active = (idx + tabs.length) % tabs.length;
    tabs.forEach((tab, i) => {
      const on = i === active;
      tab.classList.toggle('is-active', on);
      tab.classList.toggle('is-done', i < active);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, i) => {
      const on = i === active;
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    imgs.forEach((im, i) => {
      im.classList.toggle('is-active', i === active);
    });
    if (badge) badge.innerHTML = labels[active];
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => setStep(i));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); setStep(active + 1); tabs[active].focus(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setStep(active - 1); tabs[active].focus(); }
    });
  });

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setStep(active + 1);
    });
  }
  if (frame) {
    frame.addEventListener('click', () => setStep(active + 1));
  }

  setStep(active);
})();

