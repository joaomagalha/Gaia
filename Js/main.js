// Vídeo hero — autoplay em todos os dispositivos (só roda se o fundo for <video>;
// com imagem estática na hero, não faz nada)
const heroVideo = document.querySelector('video.hero__video');
if (heroVideo) {
  heroVideo.muted = true;
  heroVideo.playbackRate = 1.0;
  heroVideo.play().catch(() => {});
}


// Hero leve (09/12/2026): as fotos de dia e de pôr do sol só aparecem aos
// 5,5 s e 12,5 s, então só baixam depois que a página abriu. Antes as 3 vinham
// juntas na abertura (até 2,4 MB em tela retina).
function carregarFotosHero() {
  document.querySelectorAll('.hero__video[data-srcset]').forEach((img) => {
    img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    img.removeAttribute('data-srcset');
  });
}
if (document.readyState === 'complete') carregarFotosHero();
else window.addEventListener('load', carregarFotosHero, { once: true });

// AOS
AOS.init({
  duration: 800,
  easing: 'ease-out',
  once: true,
  offset: 60,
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

function updateHeroCover() {
  heroTicking = false;
  if (!hero) return;
  const t = Math.min(Math.max(window.scrollY / hero.offsetHeight, 0), 1);
  // Curva suave (começa devagar e acelera), pra não parecer mecânico
  const p = t * t * (3 - 2 * t);
  hero.style.setProperty('--hero-cover', p.toFixed(3));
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

