// Projetos realizados (home): o painel sob o mouse ou com foco vira o aberto
// (.is-ativo) e continua aberto ao sair, para não pular ao passar pelo vão.
(() => {
  const grade = document.querySelector('.casos__grade');
  if (!grade) return;
  const cartoes = [...grade.querySelectorAll('.casos__cartao')];
  const ativar = (alvo) => {
    if (alvo.classList.contains('is-ativo')) return;
    cartoes.forEach((c) => c.classList.toggle('is-ativo', c === alvo));
  };
  cartoes.forEach((c) => {
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') ativar(c); });
    c.addEventListener('focus', () => ativar(c));
  });
})();
