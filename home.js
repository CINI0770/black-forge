/* BLACK FORGE — comportamentos da página inicial.
   1) Banner em carrossel acessível (setas, pontos, toque, teclado, pausa).
   2) Faixa promocional com a condição comercial VIGENTE: lê black5.js e black-friday.js;
      não define descontos nem condições próprias. */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- 1. Banner ----------
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    const slides = [...hero.querySelectorAll('.fx-slide')];
    const dots = [...hero.querySelectorAll('[data-go]')];
    const pause = hero.querySelector('.fx-hero-pause');
    const DELAY = 7000;
    let index = 0, timer = 0, stopped = reduce.matches, hovering = false;

    // Imagens dos outros slides só carregam quando forem aparecer (economiza dados no celular).
    const load = slide => slide && slide.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
    const show = i => {
      index = (i + slides.length) % slides.length;
      load(slides[index]);
      slides.forEach((slide, n) => {
        const on = n === index;
        slide.classList.toggle('is-active', on);
        slide.setAttribute('aria-hidden', String(!on));
        slide.inert = !on;
      });
      dots.forEach((dot, n) => dot.setAttribute('aria-current', String(n === index)));
    };
    const schedule = () => {
      clearTimeout(timer);
      if (!stopped) setTimeout(() => load(slides[(index + 1) % slides.length]), DELAY - 1500);
      if (!stopped && !hovering && !document.hidden) timer = setTimeout(() => { show(index + 1); schedule(); }, DELAY);
    };
    const setStopped = value => {
      stopped = value;
      pause.setAttribute('aria-pressed', String(value));
      pause.setAttribute('aria-label', value ? 'Retomar troca automática' : 'Pausar troca automática');
      hero.classList.toggle('is-paused', value);
      schedule();
    };
    const go = i => { show(i); schedule(); };

    hero.querySelector('.fx-hero-prev').addEventListener('click', () => go(index - 1));
    hero.querySelector('.fx-hero-next').addEventListener('click', () => go(index + 1));
    dots.forEach(dot => dot.addEventListener('click', () => go(Number(dot.dataset.go))));
    pause.addEventListener('click', () => setStopped(!stopped));
    hero.addEventListener('mouseenter', () => { hovering = true; schedule(); });
    hero.addEventListener('mouseleave', () => { hovering = false; schedule(); });
    hero.addEventListener('focusin', () => { hovering = true; schedule(); });
    hero.addEventListener('focusout', e => { if (!hero.contains(e.relatedTarget)) { hovering = false; schedule(); } });
    hero.addEventListener('keydown', e => {
      if (e.target.closest('input,select,textarea')) return;
      if (e.key === 'ArrowLeft') go(index - 1);
      if (e.key === 'ArrowRight') go(index + 1);
    });
    document.addEventListener('visibilitychange', schedule);
    reduce.addEventListener?.('change', e => { if (e.matches) setStopped(true); });

    // Deslizar no celular
    let startX = null, startY = 0;
    hero.addEventListener('touchstart', e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', e => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    show(0);
    setStopped(stopped);
  }

  // ---------- 2. Faixa promocional ----------
  const strip = document.getElementById('faixaPromo');
  if (strip) {
    const black5 = strip.querySelector('[data-strip="black5"]');
    const friday = strip.querySelector('[data-strip="friday"]');
    const update = () => {
      const bf = window.BFBlackFriday, promo = window.BFPromo;
      const isFriday = !!(bf && bf.active());
      const isBlack5 = !isFriday && !!(promo && promo.active());
      friday.hidden = !isFriday;
      black5.hidden = !isBlack5;
      if (isFriday) friday.querySelector('[data-bf-discount]').textContent = bf.config.discount + '%';
      // Sem condição vigente: a faixa fica só com o gato (sem texto promocional).
      strip.classList.toggle('is-empty', !isFriday && !isBlack5);
    };
    update();
    document.addEventListener('bf:campaign-updated', update);
  }
})();
