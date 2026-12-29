// Terms screen, filters and the "last checked" warning. Nothing here is sent anywhere.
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
      var to = location.hash && document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView();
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
  function stories() {
    var list = $('[data-goal]').filter(function (a) { a.hidden = !!goal.value && a.dataset.goal !== goal.value; return !a.hidden; });
    say(list.length, 'story', 'stories', ''); trim(list);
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
    show();
    if (wanted) { var at = document.getElementById(wanted); if (at) at.scrollIntoView(); }
  }
})();
