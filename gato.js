/* BLACK FORGE — o gato escondido (easter eggs do mascote).
   Tudo é decorativo e opcional: nada bloqueia cliques, esconde preços ou altera o carrinho.
   - Respeita prefers-reduced-motion (sem piscadas automáticas nem pegadas animadas).
   - Não roda na página da BALCKER (body.bk), que tem identidade própria.
   - O "gato do carrinho" só reage DEPOIS que o carrinho aceitou o item (evento não cancelado). */
(() => {
  'use strict';
  const start = () => {
  if (document.body.classList.contains('bk')) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paw = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><ellipse cx="5.4" cy="10.2" rx="2" ry="2.6"/><ellipse cx="9.4" cy="5.9" rx="2" ry="2.7"/><ellipse cx="14.6" cy="5.9" rx="2" ry="2.7"/><ellipse cx="18.6" cy="10.2" rx="2" ry="2.6"/></svg>';
  const inView = node => {
    const r = node.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };

  // 1. Olhos no escuro: piscam ao passar o mouse (CSS), ao tocar e, de vez em quando, sozinhos.
  const blink = eyes => {
    eyes.classList.remove('is-blink'); void eyes.offsetWidth;
    eyes.classList.add('is-blink');
    setTimeout(() => eyes.classList.remove('is-blink'), 600);
  };
  document.addEventListener('pointerdown', e => {
    const eyes = e.target.closest?.('.bf-eyes');
    if (eyes) blink(eyes);
  }, { passive: true });
  if (!reduce) {
    const tick = () => {
      if (!document.hidden) document.querySelectorAll('.bf-eyes').forEach(eyes => { if (inView(eyes) && Math.random() < .5) blink(eyes); });
      setTimeout(tick, 5000 + Math.random() * 5000);
    };
    setTimeout(tick, 3500);
  }

  // 2. Cauda: mexe ao passar o mouse na faixa (CSS); no celular, uma vez quando a faixa aparece.
  const strip = document.getElementById('faixaPromo');
  if (strip && !reduce && 'IntersectionObserver' in window && matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      setTimeout(() => { strip.classList.add('is-wag'); setTimeout(() => strip.classList.remove('is-wag'), 1400); }, 400);
    }, { threshold: .8 });
    io.observe(strip);
  }

  // 3. Pegadas: aparecem por instantes ao tocar na patinha da faixa.
  const pawBtn = document.querySelector('.fx-paw-btn');
  if (pawBtn && strip) {
    let busy = false;
    pawBtn.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      const layer = document.createElement('span');
      layer.className = 'bf-paws-layer'; layer.setAttribute('aria-hidden', 'true');
      const steps = 7, width = strip.clientWidth;
      for (let i = 0; i < steps; i++) {
        const p = document.createElement('span');
        p.className = 'bf-paw'; p.innerHTML = paw;
        p.style.left = (width - 70 - (i + 1) * (width - 140) / steps) + 'px';
        p.style.top = (i % 2 ? 40 : 18) + 'px';
        p.style.setProperty('--r', '-90deg');
        if (reduce) p.style.cssText += ';opacity:.6';
        else p.style.animationDelay = (i * .16) + 's';
        layer.append(p);
      }
      strip.append(layer);
      setTimeout(() => { layer.remove(); busy = false; }, reduce ? 1600 : 2400 + steps * 160);
    });
  }

  // 4. Guardião escondido no rodapé
  let toast;
  const say = text => {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'bf-cat-toast'; toast.setAttribute('role', 'status');
      document.body.append(toast);
    }
    toast.textContent = text;
    requestAnimationFrame(() => toast.classList.add('is-on'));
    clearTimeout(say.t);
    say.t = setTimeout(() => toast.classList.remove('is-on'), 4200);
  };
  document.addEventListener('click', e => {
    if (e.target.closest?.('.bf-hidden-cat')) say('Você encontrou o guardião da Black Forge. 🐈‍⬛');
  });

  // 5. Microinteração do carrinho: orelhinhas e patinha no contador após adicionar com sucesso.
  //    Este ouvinte é registrado depois do selecao.js; evento cancelado = carrinho recusou.
  document.addEventListener('bf:add-to-cart', e => {
    if (e.defaultPrevented) return;
    const cart = document.getElementById('cartToggle');
    if (!cart) return;
    if (!cart.querySelector('.bf-cart-paw')) cart.insertAdjacentHTML('beforeend', '<span class="bf-cart-paw" aria-hidden="true">' + paw + '</span>');
    cart.classList.remove('bf-cat-pop'); void cart.offsetWidth;
    cart.classList.add('bf-cat-pop');
    setTimeout(() => cart.classList.remove('bf-cat-pop'), 1300);
  });
  };
  // O ouvinte do carrinho é registrado depois do selecao.js em qualquer caso (script carregado após ele).
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
