// Mole.sql · páginas de aula: troca de idioma PT/EN pelos atributos data-pt/data-en (a mesma escolha do jogo).
(function () {
  var CHAVE = 'mole-sql:idioma';
  function aplicar(l) {
    document.documentElement.lang = l === 'en' ? 'en' : 'pt-BR';
    document.querySelectorAll('[data-pt]').forEach(function (el) { el.textContent = el.getAttribute(l === 'en' ? 'data-en' : 'data-pt'); });
    document.querySelectorAll('.idioma button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    try { localStorage.setItem(CHAVE, l); } catch (e) { /* sem armazenamento */ }
  }
  document.querySelectorAll('.idioma button').forEach(function (b) { b.addEventListener('click', function () { aplicar(b.dataset.lang); }); });
  var url = new URLSearchParams(location.search).get('lang'), salvo = null;
  try { salvo = localStorage.getItem(CHAVE); } catch (e) { /* sem armazenamento */ }
  var l = url === 'en' || url === 'pt' ? url : salvo;
  if (l === 'en') aplicar('en');
})();
