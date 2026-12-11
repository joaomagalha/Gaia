// Serviços · a fazenda em camadas
// A seção fica presa na tela; o progresso do scroll dentro dela escolhe o
// serviço ativo (1 a 6). O CSS e a maquete 3D (Js/servicos-3d.js) leem
// data-ativa e --servicos-progresso na seção.
(function () {
  const secao = document.getElementById('servicos');
  if (!secao) return;

  const itens = Array.from(secao.querySelectorAll('.servicos__item'));
  const marcadores = Array.from(secao.querySelectorAll('.servicos__marcador'));
  const total = itens.length;
  let ativo = -1;
  let agendado = false;

  function curso() {
    return Math.max(1, secao.offsetHeight - window.innerHeight);
  }

  function atualizar() {
    agendado = false;
    const caixa = secao.getBoundingClientRect();
    const t = Math.min(Math.max(-caixa.top / curso(), 0), 1);
    // 11/12/2026: era uma variável de estilo na seção (--servicos-progresso), que
    // obrigava o celular a recalcular o estilo da seção inteira a cada quadro de
    // rolagem. Só a maquete lê esse número: fica numa propriedade de JS.
    secao.gaiaProgresso = t;
    // Barra do topo sólida enquanto está em cima da maquete (ver style.css)
    document.documentElement.classList.toggle('nav-sobre-maquete', caixa.top < 90 && caixa.bottom > 0);

    // Antes de a seção chegar no topo, nada aceso (o limite se desenha na entrada)
    const n = caixa.top > window.innerHeight * 0.35 ? 0 : Math.min(total, Math.floor(t * total) + 1);

    // Barra de cada marcador: cheia nos anteriores, parcial no da vez
    // Só grava quando muda (na rolagem, quase sempre só o marcador da vez muda)
    marcadores.forEach((m, i) => {
      const parcial = Math.min(Math.max(t * total - i, 0), 1).toFixed(3);
      if (m._marcador !== parcial) {
        m._marcador = parcial;
        m.style.setProperty('--marcador', parcial);
      }
    });

    if (n === ativo) return;
    const anterior = ativo;
    ativo = n;
    secao.dataset.ativa = String(n);
    itens.forEach((item, i) => {
      const on = i + 1 === n;
      // O que sai ganha is-saindo por um instante (título sobe e some)
      if (i + 1 === anterior && !on) {
        item.classList.add('is-saindo');
        clearTimeout(item._saida);
        item._saida = setTimeout(() => item.classList.remove('is-saindo'), 700);
      }
      if (on) {
        clearTimeout(item._saida);
        item.classList.remove('is-saindo');
      }
      item.classList.toggle('is-ativo', on);
      item.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    marcadores.forEach((m, i) => {
      const on = i + 1 === n;
      m.classList.toggle('is-ativo', on);
      m.classList.toggle('is-feito', i + 1 < n);
      if (on) m.setAttribute('aria-current', 'step');
      else m.removeAttribute('aria-current');
    });
  }

  function agendar() {
    if (!agendado) {
      agendado = true;
      requestAnimationFrame(atualizar);
    }
  }

  // Marcador leva o scroll até o meio da etapa do serviço
  marcadores.forEach((m, i) => {
    m.addEventListener('click', () => {
      const topo = secao.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: topo + curso() * ((i + 0.5) / total), behavior: 'smooth' });
    });
  });

  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  atualizar();
})();
