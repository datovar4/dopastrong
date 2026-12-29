// Terms screen, search, filters and the "last checked" warning. Nothing here is sent anywhere.
(function () {
  var $ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };

  var gate = document.getElementById('gate'), key = 'dopastrong-terms', ok = false;
  try { ok = sessionStorage.getItem(key) === gate.dataset.version; } catch (e) {}
  if (gate && !ok && gate.showModal) {
    gate.addEventListener('close', function () { if (!ok) gate.showModal(); });
    gate.addEventListener('cancel', function (e) { e.preventDefault(); });
    document.getElementById('accept').addEventListener('click', function () {
      ok = true; try { sessionStorage.setItem(key, gate.dataset.version); } catch (e) {}
      gate.close();
      var to = location.hash && document.getElementById(location.hash.slice(1)); if (to) { to.scrollIntoView(); if (to.id === 'find') to.focus(); }
    });
    gate.showModal();
  }

  $('[data-checked]').forEach(function (p) {
    if ((Date.now() - new Date(p.dataset.checked + 'T12:00:00')) / 864e5 > 8) { p.classList.add('stale'); p.append(' Some details may have changed since then.'); }
  });
  $('.js').forEach(function (e) { e.hidden = false; });

  // Long lists open with six items; "Show more" opens the rest. A link straight to an item always shows it.
  var SHORT = 6, more = document.getElementById('more'), all = false, wanted = location.hash.slice(1);
  function trim(list) {
    if (list.some(function (a, i) { return i >= SHORT && a.id === wanted; })) all = true;
    var rest = all ? 0 : Math.max(0, list.length - SHORT);
    if (rest) list.slice(SHORT).forEach(function (a) { a.hidden = true; });
    more.hidden = !rest; more.textContent = 'Show ' + rest + ' more';
  }
  function say(n, one, many, end) { document.getElementById('count').textContent = n + ' ' + (n === 1 ? one : many) + end; }

  var goal = document.getElementById('goal'), state = document.getElementById('state'), meds = document.getElementById('meds');

  // Every word typed has to start a word of the story. If no story has them all, one wrong letter in a longer word is fine.
  var box = document.getElementById('find'), clear = document.getElementById('clear'), nothing = document.getElementById('nothing');
  var SKIP = ' a about an and any for from in is latest new news of on or parkinson pd story study stud the to trial what with '.split(' ');
  var SAME = { shaking: ['tremor'], shake: ['tremor'], dbs: ['deep brain stimulation'], sinemet: ['levodopa'], medicine: ['medication', 'drug', 'pill'], medication: ['medicine', 'drug', 'pill'], workout: ['exercise'] };
  function plain(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f'\u2018\u2019]/g, '').toLowerCase().replace(/\u03b1/g, 'alpha').replace(/[^a-z0-9]+/g, ' ').replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, '$& ').trim();
  }
  function stem(w) { return w.length > 3 ? w.replace(/(ies|s)$/, '') : w; }
  function near(a, b) {
    var i = 0; while (i < a.length && a[i] === b[i]) i++;
    var x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  function search(list, typed, loose) {
    var every = plain(typed).split(' ').map(stem), words = every.filter(function (w) { return !SKIP.includes(w); });
    if (!words.length) words = every;
    return list.filter(function (a) {
      var text = ' ' + (a.plain = a.plain || plain(a.textContent));
      return words.every(function (w) {
        return [w].concat(SAME[w] || []).some(function (x) { return text.includes(' ' + x); }) || (loose && w.length > 4 && text.split(' ').some(function (t) { return near(w, stem(t)); }));
      });
    });
  }
  function stories() {
    var every = $('[data-goal]'), typed = box ? box.value.trim() : '', list = every, how = '';
    if (plain(typed)) {
      list = search(every, typed, false); how = ' for ';
      if (!list.length) { list = search(every, typed, true); if (list.length) how = ' close to '; }
      how += '\u201c' + typed + '\u201d';
    }
    list = list.filter(function (a) { return !goal.value || a.dataset.goal === goal.value; });
    every.forEach(function (a) { a.hidden = !list.includes(a); });
    say(list.length, 'story', 'stories', how); trim(list);
    if (box) { clear.hidden = !box.value; nothing.hidden = list.length > 0; }
  }
  function studies() {
    var s = state.value, m = meds.value, open = [], later = [], where = s ? ' in ' + state.selectedOptions[0].text : '';
    $('[data-open]').forEach(function (a) {
      var fits = !m || a.dataset.med === m || a.dataset.med === 'either';
      var here = !s || a.dataset.remote === 'yes' || a.dataset.open.split(' ').includes(s), soon = !here && a.dataset.pending.split(' ').includes(s);
      a.hidden = !(fits && (here || soon));
      if (!a.hidden) (here ? open : later).push(a);
    });
    open.forEach(function (a) { document.getElementById('open').append(a); });
    later.forEach(function (a) { document.getElementById('later').append(a); });
    say(open.length, 'study', 'studies', ' open' + where); trim(open);
    document.getElementById('none').hidden = open.length > 0;
    document.getElementById('later-title').hidden = !later.length;
    document.getElementById('later-title').textContent = 'Listed' + where + ', but not open yet';
  }
  var show = goal ? stories : state ? studies : null;
  if (show) {
    [goal, state, meds].forEach(function (p) { if (p) p.addEventListener('change', function () { all = false; wanted = ''; show(); }); });
    more.addEventListener('click', function () {
      var next = $('.item').filter(function (a) { return !a.hidden; })[SHORT - 1];
      all = true; show(); next = next && next.nextElementSibling; if (next) { next.tabIndex = -1; next.focus({ preventScroll: true }); }
    });
    if (box) {
      var wait, again = function () { all = false; wanted = ''; show(); }, reset = function () { box.value = ''; again(); box.focus(); };
      box.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(again, 200); });
      box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(wait); again(); box.blur(); } });
      clear.addEventListener('click', reset);
      document.getElementById('everything').addEventListener('click', function () { goal.value = ''; reset(); });
    }
    show();
    if (wanted === 'find' && ok) box.focus();
    if (wanted) { var at = document.getElementById(wanted); if (at) at.scrollIntoView(); }
  }
})();
