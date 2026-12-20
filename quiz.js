/* محرك الامتحانات: 25 سؤال، ستة أنواع، تصحيح فوري، تقرير مستوى */
(function () {
  var TYPE_LABEL = { mcq: 'اختيار من متعدد', tf: 'صح أو غلط', match: 'توصيل', order: 'ترتيب', fill: 'أكمل', multi: 'اختيار متعدد الإجابات' };

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().trim()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\w\u0621-\u064A0-9 ]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  var Exam = {
    state: null,

    init: function (opts) {
      var qs = Store.questions();  /* أسئلة الصف النشط بس */
      var scope = opts.scope || 'all';
      if (scope === 'unit' && opts.unit) qs = qs.filter(function (q) { return q.unitId === opts.unit; });
      if (scope === 'lesson' && opts.lesson) qs = qs.filter(function (q) { return q.lessonId === opts.lesson; });
      if (scope === 'weak' && opts.lessons) qs = qs.filter(function (q) { return opts.lessons.indexOf(q.lessonId) !== -1; });
      var count = opts.count || 25;
      var picked = shuffle(qs).slice(0, Math.min(count, qs.length));
      var limit = Number(opts.limitSec || 0);
      this.state = {
        questions: picked, answers: {}, flags: {}, idx: 0, finished: false,
        scope: scope, unit: opts.unit || null, lesson: opts.lesson || null,
        title: opts.title || 'امتحان', order: {}, startedAt: Date.now(),
        grade: Store.grade(), limitSec: limit, deadline: limit ? (Date.now() + limit * 1000) : 0
      };
      picked.forEach(function (q) {
        if (q.type === 'order') {
          var idxs = q.items.map(function (_, i) { return i; });
          Exam.state.order[q.id] = shuffle(idxs);
        }
      });
      return this.state;
    },

    answered: function (q) {
      var a = this.state.answers[q.id];
      if (a == null) return false;
      if (Array.isArray(a)) return a.length > 0 && !(q.type === 'match' && a.every(function (x) { return x == null || x === ''; }));
      if (typeof a === 'string') return a.trim() !== '';
      return true;
    },

    gradeQuestion: function (q, a) {
      if (q.type === 'mcq' || q.type === 'tf') return (a === q.correct[0]) ? 1 : 0;
      if (q.type === 'multi') {
        if (!Array.isArray(a)) return 0;
        var c = q.correct.slice().sort().join(','), u = a.slice().sort().join(',');
        return c === u ? 1 : 0;
      }
      if (q.type === 'fill') {
        if (!a) return 0;
        return (q.answers || []).some(function (x) { return norm(x) === norm(a); }) ? 1 : 0;
      }
      if (q.type === 'match') {
        if (!Array.isArray(a)) return 0;
        var ok = 0;
        q.pairs.forEach(function (p, i) { if (norm(a[i]) === norm(p.r)) ok++; });
        return ok / q.pairs.length;
      }
      if (q.type === 'order') {
        var seq = this.state.order[q.id] || [];
        var good = 0;
        for (var i = 0; i < q.items.length; i++) if (seq[i] === i) good++;
        return good / q.items.length;
      }
      return 0;
    },

    grade: function () {
      var self = this, st = this.state, per = [], sum = 0;
      st.questions.forEach(function (q) {
        var a = st.answers[q.id];
        var s = self.gradeQuestion(q, a);
        sum += s;
        per.push({ q: q, a: a, score: s });
      });
      var byUnit = {}, byLesson = {}, byType = {};
      per.forEach(function (r) {
        [['u', r.q.unitId, byUnit], ['l', r.q.lessonId, byLesson], ['t', r.q.type, byType]].forEach(function (k) {
          var bag = k[2], key = k[1];
          if (!bag[key]) bag[key] = { got: 0, total: 0 };
          bag[key].got += r.score; bag[key].total += 1;
        });
      });
      var pct = per.length ? Math.round(sum / per.length * 100) : 0;
      return { per: per, sum: sum, pct: pct, byUnit: byUnit, byLesson: byLesson, byType: byType, count: per.length };
    },

    remaining: function () {
      var st = this.state;
      if (!st || !st.deadline) return null;
      return Math.max(0, Math.round((st.deadline - Date.now()) / 1000));
    },

    save: function (res) {
      var st = this.state;
      Store.addResult({
        grade: st.grade, limitSec: st.limitSec || 0,
        title: st.title, scope: st.scope, unit: st.unit, lesson: st.lesson,
        pct: res.pct, correct: Math.round(res.sum * 10) / 10, total: res.count,
        byType: Object.keys(res.byType).map(function (t) { return { type: t, pct: Math.round(res.byType[t].got / res.byType[t].total * 100) }; }),
        byLesson: Object.keys(res.byLesson).map(function (l) { return { lessonId: l, pct: Math.round(res.byLesson[l].got / res.byLesson[l].total * 100) }; }),
        seconds: Math.round((Date.now() - st.startedAt) / 1000)
      });
    },

    weakByUnit: function (res, limit) {
      var arr = Object.keys(res.byUnit).map(function (u) {
        return { unitId: u, pct: Math.round(res.byUnit[u].got / res.byUnit[u].total * 100) };
      }).sort(function (a, b) { return a.pct - b.pct; });
      return arr.slice(0, limit || 2);
    },

    weakLessons: function (res, limit) {
      var arr = Object.keys(res.byLesson).map(function (l) {
        return { lessonId: l, pct: Math.round(res.byLesson[l].got / res.byLesson[l].total * 100) };
      }).sort(function (a, b) { return a.pct - b.pct; });
      return arr.slice(0, limit || 3).map(function (x) { return x.lessonId; });
    }
  };

  window.Exam = Exam;
  window.Exam.TYPE_LABEL = TYPE_LABEL;
  window.Exam.norm = norm;
  window.Exam.shuffle = shuffle;
})();
