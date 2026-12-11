// Vídeo hero — autoplay em todos os dispositivos (só roda se o fundo for <video>;
// com imagem estática na hero, não faz nada)
const heroVideo = document.querySelector('video.hero__video');
if (heroVideo) {
  heroVideo.muted = true;
  heroVideo.playbackRate = 1.0;
  heroVideo.play().catch(() => {});
}


// AOS
// a home não carrega mais o AOS (entrada própria em Js/revelar.js, 11/12/2026)
if (window.AOS) AOS.init({
  // refino 11/12/2026: entrada mais longa e macia; a distância (24 px em vez
  // de 100) e a curva ficam no Css/movimento.css
  duration: 1000,
  easing: 'ease-out-quart',
  once: true,
  offset: 80,
});

// Navbar: transparente → sólido ao rolar
const navbar = document.getElementById('navbar');

function updateNavbar() {
  navbar.classList.toggle('scrolled', window.scrollY > 80);
}

window.addEventListener('scroll', updateNavbar, { passive: true });
updateNavbar();

// Hero fixa: a próxima seção sobe por cima. Enquanto é coberta, a hero
// escurece e a foto cresce de leve (--hero-cover vai de 0 a 1).
const hero = document.querySelector('.hero');
let heroTicking = false;

// Altura da hero guardada (11/12/2026): ler offsetHeight a cada quadro de rolagem
// obrigava o celular a refazer o layout; só muda quando a tela muda de tamanho
let heroAltura = hero ? hero.offsetHeight : 1;
let heroUltimo = '';
window.addEventListener('resize', () => { if (hero) heroAltura = hero.offsetHeight; });

function updateHeroCover() {
  heroTicking = false;
  if (!hero) return;
  const t = Math.min(Math.max(window.scrollY / heroAltura, 0), 1);
  // Curva suave (começa devagar e acelera), pra não parecer mecânico
  const p = t * t * (3 - 2 * t);
  const v = p.toFixed(3);
  if (v === heroUltimo) return; // passada a hero, para de gravar
  heroUltimo = v;
  hero.style.setProperty('--hero-cover', v);
}

window.addEventListener('scroll', () => {
  if (!heroTicking) {
    heroTicking = true;
    requestAnimationFrame(updateHeroCover);
  }
}, { passive: true });
updateHeroCover();

// Dropdown desktop
const dropdownItem = document.querySelector('.navbar__item--dropdown');
const dropdownBtn  = document.querySelector('.navbar__link--dropdown');

if (dropdownBtn) {
  dropdownBtn.addEventListener('click', () => {
    const isOpen = dropdownItem.classList.toggle('open');
    dropdownBtn.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('click', (e) => {
    if (!dropdownItem.contains(e.target)) {
      dropdownItem.classList.remove('open');
      dropdownBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Fechar dropdown com Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dropdownItem.classList.contains('open')) {
      dropdownItem.classList.remove('open');
      dropdownBtn.setAttribute('aria-expanded', 'false');
      dropdownBtn.focus();
    }
  });
}

// ===================================
// CTA FINAL — Scroll-reveal + Parallax
// ===================================
(function initCtaFinal() {
  const section = document.getElementById('cta-final');
  if (!section) return;

  const content = section.querySelector('.cta-final__content');
  // o fundo mora no invólucro .fechamento (CTA + rodapé em caixa, 09/12/2026)
  const fundo   = section.closest('.fechamento') || section;
  const media   = fundo.querySelector('.cta-final__media');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* — Scroll-reveal entrance — */
  if (content) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            content.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(section);
  }

  /* — Subtle parallax (desktop only, no reduced-motion) — */
  if (media && !prefersReduced && window.innerWidth >= 768) {
    let rafId = null;

    function updateParallax() {
      const rect     = section.getBoundingClientRect();
      const progress = rect.top / window.innerHeight;   // -1 → 1
      const offset   = progress * 40;                   // ± 40 px max
      fundo.style.setProperty('--cta-parallax', offset.toFixed(2));
      rafId = null;
    }

    window.addEventListener('scroll', () => {
      if (!rafId) rafId = requestAnimationFrame(updateParallax);
    }, { passive: true });

    updateParallax(); // initial call
  }
})();

