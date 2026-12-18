/* طبقة البيانات: localStorage + استيراد/تصدير JSON — بتشتغل من الملف مباشرة */
(function (global) {
  var KEY = 'samah_platform_v1';
  var RESULTS_KEY = 'samah_results_v1';

  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }

  function buildSeed() {
    var d = deepCopy(global.SEED || {});
    d.questions = deepCopy(global.SEED_QUESTIONS || []);
    return d;
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) {
      var seed = buildSeed();
      save(seed);
      return seed;
    }
    try {
      var d = JSON.parse(raw);
      if (!d || !d.units) throw new Error('bad');
      if (!d.questions) d.questions = [];
      if (!d.settings) d.settings = buildSeed().settings;
      return d;
    } catch (e) {
      var fresh = buildSeed();
      save(fresh);
      return fresh;
    }
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    return data;
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  var Store = {
    KEY: KEY,
    data: null,
    init: function () { this.data = load(); return this.data; },
    all: function () { if (!this.data) this.init(); return this.data; },
    settings: function () { return this.all().settings; },
    saveSettings: function (s) {
      var d = this.all(); d.settings = Object.assign({}, d.settings, s); save(d); return d.settings;
    },
    save: function () { save(this.all()); },
    resetToSeed: function () { this.data = buildSeed(); save(this.data); return this.data; },

    units: function () { return this.all().units || []; },
    unit: function (id) {
      var u = this.units().filter(function (x) { return x.id === id; })[0];
      return u || null;
    },
    lessons: function (unitId) {
      var all = this.all().lessons || [];
      if (!unitId) return all;
      return all.filter(function (l) { return l.unitId === unitId; });
    },
    lesson: function (id) {
      return (this.all().lessons || []).filter(function (l) { return l.id === id; })[0] || null;
    },
    course: function (id) {
      var cs = this.all().courses || [];
      return cs.filter(function (c) { return c.id === id; })[0] || cs[0] || null;
    },
    questions: function (lessonId) {
      var qs = this.all().questions || [];
      if (!lessonId) return qs;
      return qs.filter(function (q) { return q.lessonId === lessonId; });
    },
    question: function (id) {
      return (this.all().questions || []).filter(function (q) { return q.id === id; })[0] || null;
    },

    saveUnit: function (unit) {
      var d = this.all();
      var i = d.units.findIndex(function (u) { return u.id === unit.id; });
      if (i === -1) { unit.id = unit.id || uid('u'); d.units.push(unit); } else { d.units[i] = unit; }
      save(d); return unit;
    },
    deleteUnit: function (id) {
      var d = this.all();
      var lessonIds = d.lessons.filter(function (l) { return l.unitId === id; }).map(function (l) { return l.id; });
      d.units = d.units.filter(function (u) { return u.id !== id; });
      d.lessons = d.lessons.filter(function (l) { return l.unitId !== id; });
      d.questions = d.questions.filter(function (q) { return lessonIds.indexOf(q.lessonId) === -1; });
      (d.courses || []).forEach(function (c) {
        c.units = (c.units || []).filter(function (u) { return u !== id; });
      });
      save(d);
    },
    saveLesson: function (lesson) {
      var d = this.all();
      var i = d.lessons.findIndex(function (l) { return l.id === lesson.id; });
      if (i === -1) {
        lesson.id = lesson.id || uid('l');
        d.lessons.push(lesson);
        var u = d.units.filter(function (x) { return x.id === lesson.unitId; })[0];
        if (u) { u.lessons = u.lessons || []; if (u.lessons.indexOf(lesson.id) === -1) u.lessons.push(lesson.id); }
      } else { d.lessons[i] = lesson; }
      save(d); return lesson;
    },
    deleteLesson: function (id) {
      var d = this.all();
      d.lessons = d.lessons.filter(function (l) { return l.id !== id; });
      d.questions = d.questions.filter(function (q) { return q.lessonId !== id; });
      (d.units || []).forEach(function (u) { u.lessons = (u.lessons || []).filter(function (x) { return x !== id; }); });
      save(d);
    },
    saveQuestion: function (q) {
      var d = this.all();
      var i = d.questions.findIndex(function (x) { return x.id === q.id; });
      if (i === -1) { q.id = q.id || uid('q'); d.questions.push(q); } else { d.questions[i] = q; }
      save(d); return q;
    },
    deleteQuestion: function (id) {
      var d = this.all();
      d.questions = d.questions.filter(function (q) { return q.id !== id; });
      save(d);
    },

    results: function () {
      try { return JSON.parse(localStorage.getItem(RESULTS_KEY) || '[]'); } catch (e) { return []; }
    },
    addResult: function (r) {
      var list = this.results();
      r.id = uid('res'); r.at = new Date().toISOString();
      list.unshift(r);
      try { localStorage.setItem(RESULTS_KEY, JSON.stringify(list.slice(0, 200))); } catch (e) {}
      return r;
    },
    clearResults: function () { try { localStorage.removeItem(RESULTS_KEY); } catch (e) {} },

    exportJSON: function () { return JSON.stringify(this.all(), null, 2); },
    importJSON: function (text) {
      var d = JSON.parse(text);
      if (!d || !d.units || !d.lessons) throw new Error('الملف مش صالح: لازم يكون فيه units و lessons');
      if (!d.questions) d.questions = [];
      if (!d.settings) d.settings = this.settings();
      this.data = d; save(d); return d;
    },
    download: function (filename, text, mime) {
      var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }
  };

  global.Store = Store;
})(window);
