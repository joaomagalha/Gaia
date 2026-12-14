/* Página de cada projeto v3 (14/12/2026): duas seções ligadas à rolagem.
   Um rAF só escreve variáveis CSS (estilos em projetos/projeto.css):
   --ler     1º parágrafo acende palavra por palavra;
   --abrir   a foto abre de um recorte (.is-aberta no fim: entra a ficha);
   --trilha  etapas: a seção fica presa e a fila anda na horizontal
             (só no computador, html.pj-trilha-on).
   Com "reduzir movimento" ou sem JS nada disso liga e a página vem pronta. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ler = document.querySelector('.pj-ler');
  const foto = document.querySelector('.pj-foto');
  const trilha = document.querySelector('.pj-trilha');
  if (!ler || !foto || !trilha) return;

  const raiz = document.documentElement;
  const fila = trilha.querySelector('.pj-fila');
  const cartoes = [...fila.querySelectorAll('.pj-cartao')];
  const atual = trilha.querySelector('.pj-progresso__atual');
  const etapas = cartoes.filter((c) => !c.classList.contains('pj-cartao--fim')).length;
  const largo = window.matchMedia('(min-width: 1024px)');

  // 1º parágrafo palavra por palavra (o leitor de tela lê a frase inteira)
  const frase = ler.textContent.trim();
  const palavras = frase.split(/\s+/);
  ler.setAttribute('aria-label', frase);
  ler.innerHTML = palavras.map((p, i) =>
    '<span class="pj-palavra" aria-hidden="true" style="--i:' + i + '">' + p + '</span>').join(' ');
  ler.style.setProperty('--n', palavras.length);

  foto.querySelectorAll('.pj-ficha__item').forEach((el, i) => el.style.setProperty('--ordem', i));
  trilha.style.setProperty('--etapas', cartoes.length - 1);
  raiz.classList.add('pj-on');

  const lim = (v) => Math.min(Math.max(v, 0), 1);
  const suave = (t) => t * t * (3 - 2 * t);
  let ultimo = -2;
  let suaveT = 0;
  let agendado = false;
  const palco = trilha.querySelector('.pj-trilha__palco');
  let palcoH = 0;

  function medir() {
    raiz.classList.toggle('pj-trilha-on', largo.matches);
    // o último cartão para alinhado à margem direita do contêiner (mesma folga da esquerda)
    const ult = cartoes[cartoes.length - 1];
    const margem = parseFloat(getComputedStyle(fila).paddingLeft) || 0;
    const d = largo.matches ? Math.max(ult.offsetLeft + ult.offsetWidth + margem - fila.clientWidth, 0) : 0;
    fila.style.setProperty('--desloc', d + 'px');
    // o palco preso tem a altura do conteúdo, não a da tela inteira
    palcoH = largo.matches ? palco.offsetHeight : 0;
    trilha.style.setProperty('--palco-h', palcoH + 'px');
  }

  function quadro() {
    agendado = false;
    const vh = window.innerHeight;

    const rl = ler.getBoundingClientRect();
    ler.style.setProperty('--ler', lim((vh * 0.85 - rl.top) / (rl.height + vh * 0.45)).toFixed(3));

    const rf = foto.getBoundingClientRect();
    const a = suave(lim((vh - rf.top) / (vh * 0.75)));
    foto.style.setProperty('--abrir', a.toFixed(4));
    foto.classList.toggle('is-aberta', a > 0.85);

    if (!largo.matches) return;
    const rt = trilha.getBoundingClientRect();
    const topo = Math.max(80, (vh - palcoH) / 2); // onde o palco fica preso (igual ao CSS)
    const alvo = lim((topo - rt.top) / Math.max(rt.height - palcoH, 1));
    // a fila segue a rolagem com folga (mais suave): anda 12% do caminho por quadro
    suaveT = Math.abs(alvo - suaveT) < 0.0005 ? alvo : suaveT + (alvo - suaveT) * 0.12;
    if (suaveT !== alvo) pedir();
    const t = suaveT;
    trilha.style.setProperty('--trilha', t.toFixed(4));
    const ativo = Math.min(Math.round(t * (cartoes.length - 1)), cartoes.length - 1);
    if (ativo !== ultimo) {
      ultimo = ativo;
      cartoes.forEach((c, i) => {
        c.classList.toggle('is-ativa', i === ativo);
        c.classList.toggle('is-feito', i < ativo);
      });
      const n = String(Math.min(ativo + 1, etapas)).padStart(2, '0');
      if (atual) atual.textContent = n;
    }
  }

  const pedir = () => { if (!agendado) { agendado = true; requestAnimationFrame(quadro); } };
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', () => { medir(); ultimo = -2; pedir(); }, { passive: true });
  medir();
  quadro();
})();
