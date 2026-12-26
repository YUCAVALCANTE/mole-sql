// Mole.sql · páginas de aula: troca de idioma PT/EN pelos atributos data-pt/data-en (a mesma escolha do jogo).
(function () {
  var CHAVE = 'mole-sql:idioma';
  // Texto rico das aulas avançadas: `código`, **negrito** e *termo em inglês*, sempre como nós do DOM.
  function rico(el, s) {
    var re = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*)\*/g, m, ultimo = 0;
    while ((m = re.exec(s))) {
      el.append(s.slice(ultimo, m.index));
      var no = document.createElement(m[1] ? 'code' : m[2] ? 'strong' : 'em');
      if (m[2]) rico(no, m[2]); else no.textContent = m[1] || m[3];
      if (m[3]) no.lang = 'en';
      el.append(no); ultimo = m.index + m[0].length;
    }
    el.append(s.slice(ultimo));
  }
  function aplicar(l) {
    document.documentElement.lang = l === 'en' ? 'en' : 'pt-BR';
    document.querySelectorAll('[data-pt]').forEach(function (el) {
      var s = el.getAttribute(l === 'en' ? 'data-en' : 'data-pt');
      el.textContent = '';
      if (el.hasAttribute('data-rico')) rico(el, s); else el.textContent = s;
    });
    document.querySelectorAll('.idioma button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    try { localStorage.setItem(CHAVE, l); } catch (e) { /* sem armazenamento */ }
  }
  document.querySelectorAll('.idioma button').forEach(function (b) { b.addEventListener('click', function () { aplicar(b.dataset.lang); }); });
  var url = new URLSearchParams(location.search).get('lang'), salvo = null;
  try { salvo = localStorage.getItem(CHAVE); } catch (e) { /* sem armazenamento */ }
  var l = url === 'en' || url === 'pt' ? url : salvo;
  if (l === 'en') aplicar('en');
})();
