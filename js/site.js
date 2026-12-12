(function () {
  'use strict';
  var raiz = document.documentElement;
  raiz.classList.add('js');
  var CHAVE_IDIOMA = 'mole-sql:idioma';
  var CHAVE_MOVIMENTO = 'mole-sql:movimento';
  var textos = window.MOLE_I18N;

  function guardar(chave, valor) { try { localStorage.setItem(chave, valor); } catch (e) {} }
  function ler(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }

  /* ---------- idioma ---------- */
  function idiomaInicial() {
    var url = new URLSearchParams(location.search).get('lang');
    if (url === 'pt' || url === 'en') return url;
    var salvo = ler(CHAVE_IDIOMA);
    if (salvo === 'pt' || salvo === 'en') return salvo;
    return /^pt/i.test(navigator.language || '') ? 'pt' : 'en';
  }

  function aplicarIdioma(idioma) {
    var t = textos[idioma];
    raiz.lang = t.lang;
    document.title = t.titulo;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t.descricao);
    document.querySelectorAll('[data-' + idioma + ']').forEach(function (el) {
      el.textContent = el.getAttribute('data-' + idioma);
    });
    document.querySelectorAll('[data-' + idioma + '-aria]').forEach(function (el) {
      el.setAttribute('aria-label', el.getAttribute('data-' + idioma + '-aria'));
    });
    document.querySelectorAll('[data-idioma]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.idioma === idioma));
    });
    document.querySelectorAll('#resultado tbody tr').forEach(function (tr, i) {
      if (t.resultado[i]) tr.children[1].textContent = t.resultado[i];
    });
    destacarSql();
    guardar(CHAVE_IDIOMA, idioma);
  }

  document.querySelectorAll('[data-idioma]').forEach(function (b) {
    b.addEventListener('click', function () { aplicarIdioma(b.dataset.idioma); });
  });

  /* ---------- movimento ---------- */
  var sistemaReduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var botaoMovimento = document.getElementById('alternar-movimento');
  function semMovimento() { return raiz.classList.contains('sem-movimento') || (sistemaReduz.matches && !raiz.classList.contains('movimento')); }
  function aplicarMovimento(pausado) {
    raiz.classList.toggle('sem-movimento', pausado);
    raiz.classList.toggle('movimento', !pausado);
    botaoMovimento.setAttribute('aria-pressed', String(pausado));
    var cena = document.querySelector('.cena svg');
    if (cena && cena.pauseAnimations) { pausado ? cena.pauseAnimations() : cena.unpauseAnimations(); }
  }
  var salvoMov = ler(CHAVE_MOVIMENTO);
  if (salvoMov === 'pausado') aplicarMovimento(true);
  else if (salvoMov === 'ativo') aplicarMovimento(false);
  else if (sistemaReduz.matches) botaoMovimento.setAttribute('aria-pressed', 'true');
  botaoMovimento.addEventListener('click', function () {
    var pausar = botaoMovimento.getAttribute('aria-pressed') !== 'true';
    aplicarMovimento(pausar);
    guardar(CHAVE_MOVIMENTO, pausar ? 'pausado' : 'ativo');
    if (pausar) revelarTudo();
  });

  /* ---------- destaque de SQL ---------- */
  var PALAVRAS = /\b(SELECT|FROM|WHERE|ORDER BY|GROUP BY|HAVING|JOIN|LEFT JOIN|INNER JOIN|ON|AS|AND|OR|IS|NULL|NOT|BETWEEN|DESC|ASC|COUNT|SUM|RANK|OVER|PARTITION BY|WITH|CREATE TABLE|CREATE INDEX|INTEGER|PRIMARY KEY|REFERENCES|ALTER TABLE|ADD CONSTRAINT|FOREIGN KEY|BEGIN|UPDATE|SET|ROLLBACK|COMMIT|EXPLAIN QUERY PLAN)\b/g;
  function escapar(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function colorir(texto) {
    if (/^\s*--/.test(texto)) return '<span class="cm">' + escapar(texto) + '</span>';
    return escapar(texto).replace(PALAVRAS, '<span class="kw">$1</span>');
  }
  var destacado = false;
  function destacarSql() {
    if (destacado) return;
    document.querySelectorAll('.sql code').forEach(function (c) { c.innerHTML = colorir(c.textContent); });
    destacado = true;
  }

  /* ---------- terminal digitando ---------- */
  var consulta = document.getElementById('consulta');
  var resultado = document.getElementById('resultado');
  var completo = consulta.dataset.completo;
  function terminarTerminal() { consulta.innerHTML = colorir(completo); resultado.classList.add('visivel'); }
  function digitar() {
    if (semMovimento()) { terminarTerminal(); return; }
    var i = 0;
    (function passo() {
      i++;
      consulta.innerHTML = colorir(completo.slice(0, i));
      if (i < completo.length) setTimeout(passo, completo[i - 1] === '\n' ? 220 : 26 + Math.random() * 30);
      else setTimeout(function () { resultado.classList.add('visivel'); }, 350);
    })();
  }

  /* ---------- revelar câmaras ao descer ---------- */
  var alvos = document.querySelectorAll('.camara article, .ato, .ciclo li, .personagem');
  function revelarTudo() { alvos.forEach(function (el) { el.classList.add('revelado'); }); }
  if (semMovimento() || !('IntersectionObserver' in window)) revelarTudo();
  else {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target._alvo.classList.add('revelado'); obs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    // observa o item da lista: a câmara fechada (clip-path) não tem área visível para o observador
    alvos.forEach(function (el, i) {
      var vigia = el.closest('li') || el;
      vigia._alvo = el;
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      obs.observe(vigia);
    });
  }

  /* ---------- profundímetro ---------- */
  var subsolo = document.querySelector('.subsolo');
  var nivel = document.getElementById('nivel');
  var valor = document.getElementById('profundidade');
  var agendado = false;
  function medir() {
    agendado = false;
    var r = subsolo.getBoundingClientRect();
    var total = r.height - innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
    nivel.style.height = (p * 100).toFixed(1) + '%';
    valor.textContent = '−' + Math.round(p * 100) + ' m';
  }
  addEventListener('scroll', function () { if (!agendado) { agendado = true; requestAnimationFrame(medir); } }, { passive: true });
  medir();

  /* ---------- mapa ou tabela ---------- */
  var mapa = document.getElementById('vista-mapa');
  var tabela = document.getElementById('vista-tabela');
  document.querySelectorAll('[data-vista]').forEach(function (b) {
    b.addEventListener('click', function () {
      var ehTabela = b.dataset.vista === 'tabela';
      mapa.hidden = ehTabela; tabela.hidden = !ehTabela;
      document.querySelectorAll('[data-vista]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      guardar('mole-sql:vista', b.dataset.vista);
    });
  });
  if (ler('mole-sql:vista') === 'tabela') document.querySelector('[data-vista="tabela"]').click();

  aplicarIdioma(idiomaInicial());
  digitar();
})();
