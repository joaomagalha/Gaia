/* ===================================
   COMO TRABALHAMOS · camadas do terreno (v8, 09/12/2026)
   - entrada da seção quando ela aparece (IntersectionObserver)
   - troca automática das etapas pelo fim da linha de progresso (CSS)
   - pausa com mouse em cima, foco, fora da tela ou aba escondida
   - clique ou toque numa etapa para o automático de vez
   - movimento reduzido: sem automático, troca seca no clique
=================================== */
(function () {
  const secao = document.querySelector('.metodo');
  if (!secao) return;
  const palco = secao.querySelector('.metodo__palco');
  const corpo = secao.querySelector('.metodo__corpo');
  const itens = Array.from(secao.querySelectorAll('.metodo__item'));
  const botoes = itens.map((li) => li.querySelector('.metodo__botao'));
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temObs = 'IntersectionObserver' in window;

  let atual = 1;
  let automatico = !reduz && temObs;
  const pausa = { fora: true, mouse: false, foco: false, aba: document.hidden };

  let iniciou = false;
  function mostra(n) {
    // a partir da 1ª troca, o texto da etapa entra junto com a lâmina
    if (iniciou) secao.classList.add('metodo--trocou');
    iniciou = true;
    atual = n;
    palco.dataset.estado = String(n);
    itens.forEach((li, k) => {
      const ativo = k === n - 1;
      li.classList.toggle('is-ativo', ativo);
      botoes[k].setAttribute('aria-pressed', String(ativo));
    });
  }

  function atualizaPausa() {
    const parado = pausa.fora || pausa.mouse || pausa.foco || pausa.aba;
    secao.classList.toggle('metodo--pausado', parado);
  }

  function paraAutomatico() {
    automatico = false;
    secao.classList.remove('metodo--tocando', 'metodo--pausado');
  }

  // clique ou toque: a pessoa assume o controle
  botoes.forEach((b, k) => {
    b.addEventListener('click', () => {
      paraAutomatico();
      mostra(k + 1);
    });
    // setas do teclado andam entre as etapas
    b.addEventListener('keydown', (e) => {
      const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      e.preventDefault();
      const prox = (k + passo + itens.length) % itens.length;
      botoes[prox].focus();
      paraAutomatico();
      mostra(prox + 1);
    });
  });

  // celular: arrastar o terreno pro lado troca a etapa, como um carrossel
  // (15/12/2026; o palco tem touch-action: pan-y, então rolar pra cima segue normal)
  let toque = null;
  palco.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    toque = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  palco.addEventListener('touchend', (e) => {
    if (!toque) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - toque.x;
    const dy = t.clientY - toque.y;
    toque = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    paraAutomatico();
    const n = itens.length;
    mostra(dx < 0 ? (atual % n) + 1 : ((atual - 2 + n) % n) + 1);
  }, { passive: true });

  // fim da linha de progresso da etapa ativa: próxima etapa
  secao.addEventListener('animationend', (e) => {
    if (!automatico || e.animationName !== 'metodo-enche') return;
    mostra((atual % itens.length) + 1);
  });

  mostra(1);
  if (reduz || !temObs) return;

  // ---------- entrada ----------
  secao.classList.add('tem-entrada');
  const entrada = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-dentro');
      entrada.unobserve(e.target);
      if (e.target === corpo) {
        // a pilha inclina e só então abre; o automático espera o morro subir
        setTimeout(() => palco.classList.add('is-aberta'), 2300);
        setTimeout(() => { if (automatico) secao.classList.add('metodo--tocando'); }, 4600);
      }
    });
  }, { threshold: 0.3 });
  entrada.observe(secao.querySelector('.metodo__cabeca'));
  entrada.observe(corpo);

  // ---------- pausas ----------
  new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      pausa.fora = !e.isIntersecting;
      palco.classList.toggle('is-visivel', e.isIntersecting);
      atualizaPausa();
    });
  }, { threshold: 0.15 }).observe(palco);

  const lista = secao.querySelector('.metodo__lista');
  if (window.matchMedia('(hover: hover)').matches) {
    lista.addEventListener('mouseenter', () => { pausa.mouse = true; atualizaPausa(); });
    lista.addEventListener('mouseleave', () => { pausa.mouse = false; atualizaPausa(); });
  }
  lista.addEventListener('focusin', () => { pausa.foco = true; atualizaPausa(); });
  lista.addEventListener('focusout', () => { pausa.foco = false; atualizaPausa(); });
  document.addEventListener('visibilitychange', () => { pausa.aba = document.hidden; atualizaPausa(); });

  // ---------- a cena inclina de leve com o mouse (só com mouse de verdade) ----------
  const inclina = secao.querySelector('.metodo__inclina');
  if (inclina && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const alvo = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let rodando = false;
    function passo() {
      pos.x += (alvo.x - pos.x) * 0.05;
      pos.y += (alvo.y - pos.y) * 0.05;
      inclina.style.transform = `rotateX(${(-pos.y * 3).toFixed(3)}deg) rotateY(${(pos.x * 4).toFixed(3)}deg)`;
      const perto = Math.abs(alvo.x - pos.x) < 0.001 && Math.abs(alvo.y - pos.y) < 0.001;
      if (perto || pausa.fora || pausa.aba) { rodando = false; return; }
      requestAnimationFrame(passo);
    }
    function mira(x, y) {
      alvo.x = x; alvo.y = y;
      if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    }
    secao.addEventListener('pointermove', (e) => {
      const r = palco.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width;
      const y = (e.clientY - (r.top + r.height / 2)) / r.height;
      mira(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    });
    secao.addEventListener('pointerleave', () => mira(0, 0));
  }
})();
