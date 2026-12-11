/* Página de Serviços · "Ver todos" nas frentes longas (11/12/2026).
   O CSS esconde os serviços além do 6º (computador) ou do 3º (celular) só
   quando o <html> tem a classe js-catalogo (posta no <head>); sem JS tudo
   aparece. O botão abre e fecha; ao fechar, volta pro topo da frente. */
(function () {
  document.querySelectorAll('.catalogo__mais').forEach(function (botao) {
    var grupo = botao.closest('.catalogo__grupo');
    var texto = botao.querySelector('.catalogo__mais-texto');
    botao.addEventListener('click', function () {
      var aberto = grupo.classList.toggle('is-aberto');
      botao.setAttribute('aria-expanded', String(aberto));
      texto.textContent = aberto ? 'Mostrar menos' : botao.dataset.todos;
      if (!aberto) grupo.scrollIntoView({ block: 'start' });
    });
  });
})();
