/* Entrada do conteúdo ao rolar (11/12/2026, João: "efeito profissional e
   clean"). Substitui o AOS na home. Um IntersectionObserver só:
   - [data-revelar]: bloco que entra quando ~20% aparece (.is-revelado);
   - [data-revelar-titulo]: o título é quebrado em linhas e cada linha sobe
     de dentro de uma máscara (refaz quando as fontes carregam e na largura);
   - [data-revelar-item]: filhos em cascata (--ordem).
   Sem JS ou com "reduzir movimento", nada fica escondido (html.revelar-on
   só é posto aqui). Estilos: Css/revelar.css. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const blocos = [...document.querySelectorAll('[data-revelar]')];
  if (!blocos.length) return;

  // título em linhas: mede onde cada palavra quebra (como o Js/sobre.js)
  const titulos = [...document.querySelectorAll('[data-revelar-titulo]')].map((el) => ({
    el,
    html: el.innerHTML,
    texto: el.textContent.trim().replace(/\s+/g, ' '),
  }));

  function montar(t) {
    const el = t.el;
    el.innerHTML = t.html;
    // guarda os trechos com destaque (<span class="...">) como palavras marcadas
    const palavras = [];
    el.childNodes.forEach((n) => {
      const classe = n.nodeType === 1 ? n.className : '';
      n.textContent.split(/\s+/).filter(Boolean).forEach((p) => palavras.push({ p, classe }));
    });
    el.setAttribute('aria-label', t.texto);
    el.innerHTML = palavras.map((w) => '<span class="rv-palavra" aria-hidden="true">' + w.p + '</span>').join(' ');
    const linhas = [];
    let topo = null;
    el.querySelectorAll('.rv-palavra').forEach((s, i) => {
      if (topo === null || Math.abs(s.offsetTop - topo) > 4) { linhas.push([]); topo = s.offsetTop; }
      linhas[linhas.length - 1].push(palavras[i]);
    });
    el.innerHTML = linhas.map((l, i) =>
      '<span class="rv-linha" aria-hidden="true"><span class="rv-linha-in" style="--linha:' + i + '">'
      + l.map((w) => (w.classe ? '<span class="' + w.classe + '">' + w.p + '</span>' : w.p)).join(' ')
      + '</span></span>'
    ).join('');
  }

  const montarTodos = () => titulos.forEach(montar);
  montarTodos();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(montarTodos);
  let largura = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === largura) return; // barra do celular não conta
    largura = window.innerWidth;
    montarTodos();
  }, { passive: true });

  // cascata dos itens de cada bloco
  blocos.forEach((b) => {
    b.querySelectorAll('[data-revelar-item]').forEach((it, i) => it.style.setProperty('--ordem', i));
    // texto e botão entram um depois do outro (14/12/2026, entrada editorial)
    b.querySelectorAll('[data-revelar-suave]').forEach((it, i) => it.style.setProperty('--suave', i));
  });

  document.documentElement.classList.add('revelar-on');

  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-revelado');
      obs.unobserve(e.target);
      // terminada a entrada, devolve as transições de hover de cada card
      setTimeout(() => e.target.classList.add('rv-fim'), 2200);
    });
    // (11/12/2026, João: "as coisas demoram para aparecer" no celular) antes era
  // 20% do bloco visível: num bloco de 1.200 px (cards de Projetos) o conteúdo
  // ficava escondido já na tela. Agora entra quando o topo passa de 92% da tela.
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

  blocos.forEach((b) => obs.observe(b));
})();
