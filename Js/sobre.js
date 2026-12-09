// Quem somos · dores do produtor
// Uma linha aberta por vez: a que tem is-aberta mostra como a Gaia resolve
// (o CSS anima). Abre ao passar o mouse, focar pelo teclado ou tocar.
(function () {
  const dores = Array.from(document.querySelectorAll('.about__dor'));
  if (!dores.length) return;

  const fotos = Array.from(document.querySelectorAll('.about__foto-img'));
  const ESPERA = 90; // ms parado em cima da linha antes de abrir (evita piscar ao cruzar)
  let relogio = 0;

  function abrir(alvo) {
    clearTimeout(relogio);
    dores.forEach((d) => {
      const aberta = d === alvo;
      d.classList.toggle('is-aberta', aberta);
      d.querySelector('.about__dor-botao').setAttribute('aria-expanded', String(aberta));
    });
    const n = dores.indexOf(alvo);
    fotos.forEach((f, i) => f.classList.toggle('is-ativa', i === n));
  }

  dores.forEach((d) => {
    const botao = d.querySelector('.about__dor-botao');
    d.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(relogio);
      relogio = setTimeout(() => abrir(d), ESPERA);
    });
    d.addEventListener('pointerleave', () => clearTimeout(relogio));
    botao.addEventListener('focus', () => abrir(d));
    botao.addEventListener('click', () => abrir(d));
  });
})();

// Quem somos · explicação em letra grande
// As palavras começam apagadas e acendem conforme a frase sobe na tela.
(function () {
  const frase = document.querySelector('.about__manifesto');
  if (!frase) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const texto = frase.textContent.trim();
  frase.setAttribute('aria-label', texto);
  frase.innerHTML = texto.split(/\s+/).map((p) => '<span class="about__palavra" aria-hidden="true">' + p + '</span>').join(' ');
  const palavras = Array.from(frase.querySelectorAll('.about__palavra'));
  let agendado = false, acesas = -1;

  function atualizar() {
    agendado = false;
    const caixa = frase.getBoundingClientRect();
    const alto = window.innerHeight;
    const p = Math.min(Math.max((alto * 0.88 - caixa.top) / (caixa.height + alto * 0.3), 0), 1);
    const n = Math.ceil(p * palavras.length);
    if (n === acesas) return;
    acesas = n;
    palavras.forEach((el, i) => el.classList.toggle('is-acesa', i < n));
  }
  function agendar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(atualizar);
  }
  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  atualizar();
})();

// Quem somos · entrada animada (07/12/2026), toca uma vez.
// Entrada: foto abre de baixo, título sobe linha por linha, texto, botão e
// fatos em seguida. Só transform, opacity e clip-path (60 fps).
(function () {
  const secao = document.querySelector('.about');
  if (!secao) return;
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // O AOS desta seção sai: a entrada é toda daqui
  secao.querySelectorAll('[data-aos]').forEach((el) => {
    el.removeAttribute('data-aos');
    el.removeAttribute('data-aos-delay');
  });

  // Ordem dos fatos (atraso em cascata)
  secao.querySelectorAll('.about__fato').forEach((f, i) => f.style.setProperty('--f', i));

  // Título em linhas: mede onde cada palavra quebra e embrulha cada linha
  const titulo = secao.querySelector('.about__titulo');
  const frase = titulo ? titulo.textContent.trim().replace(/\s+/g, ' ') : '';

  function montarLinhas() {
    if (!titulo) return;
    titulo.setAttribute('aria-label', frase);
    titulo.innerHTML = frase.split(' ').map((p) => '<span class="palavra" aria-hidden="true">' + p + '</span>').join(' ');
    const linhas = [];
    let topo = null;
    titulo.querySelectorAll('.palavra').forEach((p) => {
      const y = p.offsetTop;
      if (topo === null || Math.abs(y - topo) > 4) { linhas.push([]); topo = y; }
      linhas[linhas.length - 1].push(p.textContent);
    });
    // data-destaque: as últimas palavras do título ganham cor (ex.: "Mato Grosso.")
    const dest = (titulo.dataset.destaque || '').split(' ').filter(Boolean).length;
    const total = linhas.reduce((n, l) => n + l.length, 0);
    let k = 0;
    titulo.innerHTML = linhas.map((l, i) =>
      '<span class="linha" aria-hidden="true"><span class="linha-in" style="--i:' + i + '">'
      + l.map((p) => (k++ >= total - dest ? '<span class="destaque">' + p + '</span>' : p)).join(' ')
      + '</span></span>'
    ).join('');
  }

  montarLinhas();
  // As fontes mudam a largura das palavras: remede quando carregarem
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(montarLinhas);

  let largura = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === largura) return; // barra do celular não conta
    largura = window.innerWidth;
    montarLinhas();
  }, { passive: true });

  if (reduzido) return;

  // Entrada: dispara uma vez quando ~30% da seção aparece
  secao.classList.add('tem-entrada');
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      secao.classList.add('is-dentro');
      observador.disconnect();
    });
  }, { threshold: 0.3 });
  observador.observe(secao);
})();
