/* مولّد الخطة الأسبوعية */
(function () {
  var KEY = 'samah_plan_v1';
  function el(id) { return document.getElementById(id); }
  function E(s) { return UI.esc(s); }
  function dayStr(d) { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); }
  function startOfWeek(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

  function allLessons() {
    var out = [];
    Store.units().forEach(function (u) {
      Store.lessons(u.id).forEach(function (l) { out.push({ u: u, l: l }); });
    });
    return out;
  }

  function build(cfg) {
    var all = allLessons();
    var startIdx = 0;
    if (cfg.mode === 'continue') {
      var i = all.findIndex(function (x) { return x.l.id === cfg.currentLesson; });
      startIdx = i >= 0 ? i + 1 : 0;
    }
    var remaining = all.slice(startIdx);
    var today = startOfWeek(new Date());
    var exam = startOfWeek(new Date(cfg.examDate));
    var weeks = Math.max(1, Math.ceil((exam - today) / (7 * 864e5)));
    var plan = [];
    var perWeek = Math.ceil(remaining.length / Math.max(1, weeks - 1));
    var idx = 0;
    for (var w = 0; w < weeks; w++) {
      var from = new Date(today.getTime() + w * 7 * 864e5);
      var to = new Date(from.getTime() + 6 * 864e5);
      var items = [];
      var unitExams = [];
      var batch = remaining.slice(idx, idx + perWeek);
      batch.forEach(function (x) {
        items.push('شوف درس ' + x.l.code + ': ' + x.l.title + ' (فيديو + Study Notes)');
        items.push('حل اختبار درس ' + x.l.code + ' (' + Store.questions(x.l.id).length + ' سؤال)');
      });
      idx += batch.length;
      var unitsDone = {};
      batch.forEach(function (x) { unitsDone[x.u.id] = x.u; });
      Object.keys(unitsDone).forEach(function (uid) {
        var u = unitsDone[uid];
        var lastOfUnit = Store.lessons(uid).slice(-1)[0];
        if (lastOfUnit && batch.some(function (x) { return x.l.id === lastOfUnit.id; })) unitExams.push('امتحان وحدة ' + u.code + ': ' + u.title);
      });
      unitExams.forEach(function (t) { items.push(t); });
      if (!batch.length) {
        items.push(w >= weeks - 2 ? 'مراجعة نهائية شاملة + امتحان شامل 25 سؤال' : 'راجع Revision Cards للوحدات اللي خلصتها');
      }
      if (w % 2 === 1) items.push('راجع أضعف جزء عندك من آخر تقرير (اعرف مستواك)');
      plan.push({ week: w + 1, from: from, to: to, items: items });
      if (idx >= remaining.length && w > weeks - 3) {
        // الأسابيع الأخيرة مراجعة
      }
    }
    return plan;
  }

  function render(plan) {
    el('planOut').innerHTML = plan.map(function (p) {
      return '<div class="week"><h3>الأسبوع ' + p.week + '</h3><div class="dates">' + dayStr(p.from) + ' — ' + dayStr(p.to) + '</div><ul>' +
        p.items.map(function (i) { return '<li>' + E(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    el('planOut').style.display = 'block';
    el('planActions').style.display = 'flex';
  }

  document.addEventListener('DOMContentLoaded', function () {
    Store.init(); UI.fillBrand();
    var s = Store.settings();
    var sel = el('currentLesson');
    sel.innerHTML = allLessons().map(function (x) {
      return '<option value="' + x.l.id + '">' + E(x.u.code + '.' + x.l.code + ' — ' + x.l.title) + '</option>';
    }).join('');
    el('examDate').value = s.examDate || '2027-05-01';

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (saved && saved.plan) { el('examDate').value = saved.examDate; sel.value = saved.currentLesson || sel.value; render(saved.plan); }

    el('genBtn').addEventListener('click', function () {
      var cfg = { mode: el('mode').value, currentLesson: sel.value, examDate: el('examDate').value };
      if (!cfg.examDate) { UI.toast('اكتب تاريخ الامتحان'); return; }
      var plan = build(cfg);
      try { localStorage.setItem(KEY, JSON.stringify({ plan: plan, examDate: cfg.examDate, currentLesson: cfg.currentLesson })); } catch (e) {}
      render(plan);
      UI.toast('الخطة جاهزة');
      el('planOut').scrollIntoView({ behavior: 'smooth' });
    });
    el('printPlan').addEventListener('click', function () { window.print(); });
  });
})();
