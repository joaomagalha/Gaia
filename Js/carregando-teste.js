// Tela de carregamento · a logo se formando (14/12/2026)
// João: "até a maquete aparecer eu scrollo para baixo e tudo quebra"; recusou as
// curvas de nível e a varredura de drone e pediu "algo como a logo da Gaia se
// formando, algo bem profissional".
//
// O fio, a varredura de luz e a linha são CSS (Css/carregando.css). Aqui fica:
// a porcentagem real (só na linha fina, sem número na tela), a espera pela maquete 3D e a saída, em que a logo encolhe
// e pousa no lugar exato da logo da navbar enquanto o fundo abre o hero.
//
// Porcentagem real, por marcos: fontes 10 · foto do hero 15. Desde 15/12/2026
// a tela não espera mais a maquete 3D (ver alvo()). Teto de 4 s.
(function () {
  const raiz = document.documentElement;
  const tela = document.querySelector('.carregando');
  if (!raiz.classList.contains('carregando-on') || !tela) return;

  const logo = tela.querySelector('.carregando__marca');
  const cheio = tela.querySelector('.carregando__cheio');
  const barra = tela.querySelector('.carregando__barra') || tela; // a --p só na linha: não recalcula a tela inteira
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TETO = 4000; // teto de segurança: fontes ou foto do hero presas na rede
  // onde as letras ficam dentro de Imagens/Logo/logo-branca-240.webp (medido: x 37–201, y 19–104)
  const CAIXA = { x: 37 / 240, y: 19 / 120, w: 164 / 240 };

  let fontes = 0, hero = 0, saindo = false, forcar = false;
  let formada = reduzir, mostrado = 0;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  // ---------- a logo terminou de se formar ----------
  const marcarFormada = () => { formada = true; };
  // No celular lento o JS (defer) só roda depois do HTML inteiro, e a varredura
  // (CSS, começa no 1º paint) muitas vezes já acabou: aí não espera de novo.
  const anims = cheio && cheio.getAnimations ? cheio.getAnimations() : [];
  if (anims.length && anims.every((x) => x.playState === 'finished')) marcarFormada();
  else if (cheio) cheio.addEventListener('animationend', marcarFormada, { once: true }); // a varredura de luz acabou
  setTimeout(marcarFormada, 1600); // se a animação não rodar (aba em segundo plano)

  // ---------- marcos ----------
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fontes = 1; });
  const fotoHero = document.querySelector('.hero__video');
  const comFoto = () => { hero = 1; };
  if (!fotoHero || fotoHero.complete) comFoto();
  else ['load', 'error'].forEach((e) => fotoHero.addEventListener(e, comFoto, { once: true }));

  // A tela não espera mais a maquete 3D (15/12/2026, PageSpeed 44 com 7,3 s
  // de processador travado): montar o 3D com a página abrindo era o que o
  // Google mais pesava. A maquete volta a montar no primeiro sinal de uso
  // (Js/servicos-3d.js), e até lá a foto dela (.servicos__poster) segura o lugar.
  // As folhas de CSS carregam sem segurar o 1º desenho (CSS crítico no <head>,
  // 15/12/2026): a tela só sai com elas aplicadas, pra nunca revelar seção sem estilo.
  const cssOk = () => !document.querySelector('link[data-tarde]') || raiz.classList.contains('css-pronto') || (window.gaiaCss && window.gaiaCss());
  function alvo() {
    if (!cssOk()) return performance.now() > 8000 ? 100 : Math.min(90, (fontes * 10 + hero * 15) / 25 * 100);
    if (forcar) return 100;
    return (fontes * 10 + hero * 15) / 25 * 100;
  }

  // ---------- quadro ----------
  function quadro() {
    if (!forcar && performance.now() > TETO) forcar = true;
    const a = alvo();
    const teto = a >= 100 ? 100 : Math.min(99, a + 6);
    mostrado += (Math.max(a, Math.min(teto, mostrado + 0.06)) - mostrado) * (forcar ? 0.3 : 0.12);
    if (a >= 100 && mostrado > 99.6) mostrado = 100;

    barra.style.setProperty('--p', (mostrado / 100).toFixed(3));

    if (mostrado >= 100 && formada && !saindo) sair();
    else if (!saindo) requestAnimationFrame(quadro);
  }

  // Fim: a tela só fica invisível (continua fixa, fora de vista). Tirar a
  // classe ou o elemento fazia o Chrome contar um salto falso do hero
  // (CLS 0,5 no Lighthouse em 1 de cada 3 aberturas, medido em 14/12/2026).
  function sair() {
    saindo = true;
    window.scrollTo(0, 0);
    const alvoImg = document.querySelector('.navbar__logo-img');
    const r = alvoImg ? alvoImg.getBoundingClientRect() : null;
    const voa = !reduzir && r && r.width > 0;
    let acabou = false;
    const fim = () => {
      if (acabou) return;
      acabou = true;
      raiz.classList.add('carregando-pousou'); // a logo da navbar aparece no lugar da que pousou; a rolagem destrava
      requestAnimationFrame(() => {
        tela.classList.add('is-fora');
        window.dispatchEvent(new Event('gaia:carregou'));
      });
    };
    if (!voa) { tela.classList.add('is-saindo'); setTimeout(fim, 450); return; }

    // 1) a linha se recolhe  2) já sobreposto, a logo pousa na navbar (FLIP) e o verde se dissolve
    tela.classList.add('is-recolhendo');
    setTimeout(() => {
      const de = logo.getBoundingClientRect();
      const para = { x: r.left + r.width * CAIXA.x, y: r.top + r.height * CAIXA.y, w: r.width * CAIXA.w };
      tela.classList.add('is-saindo');
      void logo.offsetWidth; // a transição parte do lugar atual
      logo.style.transform = `translate(${para.x - de.left}px, ${para.y - de.top}px) scale(${para.w / de.width})`;
      logo.addEventListener('transitionend', (e) => { if (e.target === logo) fim(); });
      setTimeout(fim, 1050);
    }, 120);
  }

  requestAnimationFrame(quadro);
})();
