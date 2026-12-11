/* Depoimentos como "relatos de campo" (11/12/2026).
   - posiciona os marcadores no relevo pela latitude e longitude de cada relato
     (mapa de 8°30'S a 16°30'S e de 59°W a 53°W) e desliza o mapa até o lugar;
   - abas com barra de progresso: troca sozinha a cada 8 s (o fim da animação
     da barra chama o próximo), pausa no hover/foco e fora da tela;
   - setas, clique no marcador e teclado (← →) nas abas. */
(function () {
  const raiz = document.querySelector('[data-relatos]');
  if (!raiz) return;

  const CARTA = { latTopo: -8.5, latBase: -16.5, lonEsq: -59, lonDir: -53 };
  const itens = [...raiz.querySelectorAll('.relatos__item')];
  const abas = [...raiz.querySelectorAll('.relatos__aba')];
  const carta = raiz.querySelector('.relatos__carta');
  const caixaMarcadores = raiz.querySelector('.relatos__marcadores');
  const etiqueta = raiz.querySelector('.relatos__etiqueta');
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let atual = 0;

  const pos = (item) => {
    const lat = parseFloat(item.dataset.lat);
    const lon = parseFloat(item.dataset.lon);
    // recuado pra dentro do mapa (18% a 82%), igual aos morros do relevo-relatos.svg
    const r = (v) => 18 + 64 * v;
    return {
      x: r((lon - CARTA.lonEsq) / (CARTA.lonDir - CARTA.lonEsq)),
      y: r((CARTA.latTopo - lat) / (CARTA.latTopo - CARTA.latBase)),
    };
  };

  // todos visíveis pro CSS animar (sem JS, só o primeiro aparece)
  itens.forEach((item) => item.removeAttribute('hidden'));

  const marcadores = itens.map((item, i) => {
    const p = pos(item);
    const m = document.createElement('button');
    m.type = 'button';
    m.className = 'relatos__marcador';
    m.setAttribute('aria-label', 'Ver depoimento ' + (i + 1) + ' de ' + itens.length); // botão sem texto precisa de nome (leitor de tela)
    m.tabIndex = -1;
    m.style.setProperty('--x', p.x + '%');
    m.style.setProperty('--y', p.y + '%');
    m.addEventListener('click', () => ir(i, true));
    caixaMarcadores.appendChild(m);
    return m;
  });

  // mapa maior que a carta: desliza até deixar o lugar do relato perto do centro
  // (preso nas bordas, pra nunca mostrar fundo vazio) e a etiqueta vai junto
  const mapa = raiz.querySelector('.relatos__mapa');
  function enquadrar(item) {
    const p = pos(item);
    const cw = carta.clientWidth, ch = carta.clientHeight;
    const mw = mapa.offsetWidth, mh = mapa.offsetHeight;
    const alvoX = cw * (cw < 480 ? 0.24 : 0.4), alvoY = ch * 0.5; // carta estreita: o ponto vai mais pra esquerda e a etiqueta cabe
    const tx = Math.min(0, Math.max(cw - mw, alvoX - (p.x / 100) * mw));
    const ty = Math.min(0, Math.max(ch - mh, alvoY - (p.y / 100) * mh));
    mapa.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
    etiqueta.style.setProperty('--ex', (tx + (p.x / 100) * mw) + 'px');
    etiqueta.style.setProperty('--ey', (ty + (p.y / 100) * mh) + 'px');
  }

  function preencherEtiqueta(item) {
    etiqueta.querySelector('.relatos__etiqueta-local').textContent = item.dataset.local || '';
    etiqueta.querySelector('.relatos__etiqueta-coord').textContent = item.dataset.coord || '';
    etiqueta.querySelector('.relatos__etiqueta-resultado').textContent = item.dataset.resultado || '';
  }

  window.addEventListener('resize', () => enquadrar(itens[atual]));

  function ir(i, peloUsuario) {
    const n = itens.length;
    i = (i + n) % n;
    abas.forEach((aba, k) => {
      if (k < i) aba.classList.add('is-visto'); else aba.classList.remove('is-visto');
    });
    if (i === 0) abas.forEach((aba) => aba.classList.remove('is-visto'));
    atual = i;
    itens.forEach((item, k) => item.classList.toggle('is-ativo', k === i));
    abas.forEach((aba, k) => {
      const ativa = k === i;
      aba.classList.toggle('is-ativo', ativa);
      aba.setAttribute('aria-selected', ativa ? 'true' : 'false');
      aba.tabIndex = ativa ? 0 : -1;
    });
    marcadores.forEach((m, k) => m.classList.toggle('is-ativo', k === i));
    const cont = raiz.querySelector('.relatos__contador b');
    if (cont) cont.textContent = String(i + 1).padStart(2, '0');

    enquadrar(itens[i]);
    etiqueta.classList.add('is-trocando');
    // clique rápido em sequência: só vale a última troca (antes a etiqueta
    // mostrava o lugar do meio por um instante)
    clearTimeout(ir.troca);
    ir.troca = setTimeout(() => {
      preencherEtiqueta(itens[i]);
      etiqueta.classList.remove('is-trocando');
    }, reduzir ? 0 : 900);

    // reinicia a barra da aba ativa
    const barra = abas[i].querySelector('.relatos__aba-barra i');
    if (barra) { barra.style.animation = 'none'; void barra.offsetWidth; barra.style.animation = ''; }
  }

  preencherEtiqueta(itens[0]);
  enquadrar(itens[0]);
  marcadores[0].classList.add('is-ativo');

  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => ir(i, true));
    aba.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        ir(atual + (e.key === 'ArrowRight' ? 1 : -1), true);
        abas[atual].focus();
      }
    });
    const barra = aba.querySelector('.relatos__aba-barra i');
    barra.addEventListener('animationend', () => { if (aba.classList.contains('is-ativo')) ir(atual + 1, false); });
  });

  raiz.querySelector('[data-relatos-anterior]').addEventListener('click', () => ir(atual - 1, true));
  raiz.querySelector('[data-relatos-proximo]').addEventListener('click', () => ir(atual + 1, true));

  if (reduzir) return; // sem troca automática

  raiz.classList.add('is-auto', 'is-pausado');
  let naTela = false;
  let mouseDentro = false;
  const atualizar = () => raiz.classList.toggle('is-pausado', !naTela || mouseDentro);

  new IntersectionObserver((entradas) => {
    naTela = entradas[0].isIntersecting;
    atualizar();
  }, { threshold: 0.4 }).observe(raiz);

  raiz.addEventListener('pointerenter', () => { mouseDentro = true; atualizar(); });
  raiz.addEventListener('pointerleave', () => { mouseDentro = false; atualizar(); });
  raiz.addEventListener('focusin', () => { mouseDentro = true; atualizar(); });
  raiz.addEventListener('focusout', () => { mouseDentro = false; atualizar(); });
})();
