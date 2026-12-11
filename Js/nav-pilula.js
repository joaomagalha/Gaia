// Menu sobre seção clara: liga navbar--sobre-claro pro texto escurecer (a barra
// mais escuro) e leve sobre foto escura. Só alterna a classe navbar--sobre-claro;
// Quem liga .scrolled é o script de cada página.
(function () {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const ESCURAS = '.hero, .about, .fechamento, .cta-final, .page-hero, .proj-hero, footer';
  let agendado = false;

  function fundoClaro() {
    const el = document.elementsFromPoint(window.innerWidth / 2, 6).find((e) => !navbar.contains(e));
    if (!el || el.closest(ESCURAS)) return false;
    // Vale o fundo da SEÇÃO, não o de card ou foto que passa embaixo da barra
    // (11/12/2026: em Serviços o vidro trocava de escuro pra claro a cada card).
    const largaMin = window.innerWidth * 0.95; // só faixa de ponta a ponta (no celular o card ocupa ~90%)
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      if (n.getBoundingClientRect().width < largaMin) continue;
      const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
      if (m && (m.length < 4 || parseFloat(m[3]) > 0.5)) {
        return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255 > 0.6;
      }
    }
    return true;
  }

  function atualizar() {
    agendado = false;
    navbar.classList.toggle('navbar--sobre-claro', window.scrollY > 80 && fundoClaro());
  }

  // 11/12/2026: no máximo a cada 150 ms (com uma última conferida no fim). Antes
  // rodava a cada quadro de rolagem, e o elementsFromPoint força o celular a
  // recalcular a página inteira: na seção da maquete isso travava a rolagem.
  let ultimo = 0, sobra = 0;
  window.addEventListener('scroll', () => {
    if (agendado) return;
    const espera = 150 - (performance.now() - ultimo);
    agendado = true;
    clearTimeout(sobra);
    const rodar = () => requestAnimationFrame(() => { ultimo = performance.now(); atualizar(); });
    if (espera <= 0) rodar(); else sobra = setTimeout(rodar, espera);
  }, { passive: true });
  atualizar();
})();
