/* طبقة البيانات: localStorage + استيراد/تصدير JSON — بتشتغل من الملف مباشرة
   نسخة 3: بتدعم أكتر من صف دراسي (الصف الثاني الثانوي + قسم تدريبي للصف الأول) */
(function (global) {
  var KEY = 'samah_platform_v1';
  var RESULTS_KEY = 'samah_results_v1';

  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }

  var GRADES = [
    { id: 'g2', name: 'الصف الثاني الثانوي', short: 'تانية ثانوي', subtitle: 'منهج البرمجة والذكاء الاصطناعي — الصف الثاني', kind: 'منهج' },
    { id: 'g1', name: 'الصف الأول الثانوي', short: 'أولى ثانوي', subtitle: 'قسم تدريبي بنمط كيريو/TOFAS — مش الامتحان الرسمي', kind: 'تدريب' }
  ];

  function tagGrade(arr, g) {
    (arr || []).forEach(function (x) { if (!x.grade) x.grade = g; });
    return arr;
  }

  function defaultGrades() { return deepCopy(GRADES); }

  /* دمج قسم الصف الأول (seed-g1.js) في البيانات — بيمسح نسخ g1 القديمة ويكتب الجديدة */
  function mergeG1(d) {
    var g = global.SEED_G1;
    d.grades = defaultGrades();
    d.units = (d.units || []).filter(function (u) { return (u.grade || 'g2') !== 'g1'; });
    d.lessons = (d.lessons || []).filter(function (l) { return (l.grade || 'g2') !== 'g1'; });
    d.questions = (d.questions || []).filter(function (q) { return (q.grade || 'g2') !== 'g1'; });
    d.courses = (d.courses || []).filter(function (c) { return (c.grade || 'g2') !== 'g1'; });
    if (!g) return d;
    d.units = d.units.concat(deepCopy(g.units || []));
    d.lessons = d.lessons.concat(deepCopy(g.lessons || []));
    d.questions = d.questions.concat(deepCopy(g.questions || []));
    if (g.course) d.courses.push(deepCopy(g.course));
    return d;
  }

  function ensure(d) {
    if (!d || !d.units) return d;
    tagGrade(d.units, 'g2'); tagGrade(d.lessons, 'g2'); tagGrade(d.questions, 'g2');
    (d.courses || []).forEach(function (c) { if (!c.grade) c.grade = 'g2'; });
    if (!d.grades) d.grades = defaultGrades();
    if (!d.settings) d.settings = deepCopy((global.SEED || {}).settings || {});
    if (!d.settings.activeGrade) d.settings.activeGrade = 'g2';
    var hasG1 = (d.courses || []).some(function (c) { return c.grade === 'g1'; });
    if (!hasG1) mergeG1(d);
    d.version = 3;
    return d;
  }

  function buildSeed() {
    var d = deepCopy(global.SEED || {});
    d.questions = deepCopy(global.SEED_QUESTIONS || []);
    ensure(d);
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
      ensure(d);
      save(d);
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

    /* ---------- الصفوف ---------- */
    grades: function () { return this.all().grades || defaultGrades(); },
    grade: function () { return this.settings().activeGrade || 'g2'; },
    setGrade: function (id) { this.saveSettings({ activeGrade: id }); return id; },
    gradeInfo: function (id) {
      var g = (id || this.grade());
      var list = this.grades();
      for (var i = 0; i < list.length; i++) if (list[i].id === g) return list[i];
      return list[0];
    },
    isPractice: function (id) { return (id || this.grade()) === 'g1'; },

    /* ---------- المحتوى ---------- */
    courses: function (grade) {
      var g = grade || this.grade();
      return (this.all().courses || []).filter(function (c) { return (c.grade || 'g2') === g; });
    },
    allUnits: function () { return this.all().units || []; },
    units: function (grade) {
      var g = grade || this.grade();
      return this.allUnits().filter(function (u) { return (u.grade || 'g2') === g; });
    },
    unit: function (id) {
      var u = this.allUnits().filter(function (x) { return x.id === id; })[0];
      return u || null;
    },
    lessons: function (unitId) {
      var all = this.all().lessons || [];
      if (!unitId) {
        var g = this.grade();
        return all.filter(function (l) { return (l.grade || 'g2') === g; });
      }
      return all.filter(function (l) { return l.unitId === unitId; });
    },
    lesson: function (id) {
      return (this.all().lessons || []).filter(function (l) { return l.id === id; })[0] || null;
    },
    course: function (id) {
      var cs = this.all().courses || [];
      return cs.filter(function (c) { return c.id === id; })[0] || this.courses()[0] || cs[0] || null;
    },
    allQuestions: function () { return this.all().questions || []; },
    questions: function (lessonId) {
      var qs = this.allQuestions();
      if (lessonId) return qs.filter(function (q) { return q.lessonId === lessonId; });
      var g = this.grade();
      return qs.filter(function (q) { return (q.grade || 'g2') === g; });
    },
    questionsOfGrade: function (grade) {
      var g = grade || this.grade();
      return this.allQuestions().filter(function (q) { return (q.grade || 'g2') === g; });
    },
    question: function (id) {
      return this.allQuestions().filter(function (q) { return q.id === id; })[0] || null;
    },
    reviewedLessons: function () {
      var s = this.settings();
      return (s.reviewedLessons || []);
    },
    toggleReviewed: function (lessonId) {
      var list = this.reviewedLessons().slice();
      var i = list.indexOf(lessonId);
      if (i === -1) list.push(lessonId); else list.splice(i, 1);
      this.saveSettings({ reviewedLessons: list });
      return list;
    },

    saveUnit: function (unit) {
      var d = this.all();
      var i = d.units.findIndex(function (u) { return u.id === unit.id; });
      if (!unit.grade) unit.grade = this.grade();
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
      if (!lesson.grade) {
        var u = this.unit(lesson.unitId);
        lesson.grade = u ? (u.grade || 'g2') : this.grade();
      }
      if (i === -1) {
        lesson.id = lesson.id || uid('l');
        d.lessons.push(lesson);
        var u2 = d.units.filter(function (x) { return x.id === lesson.unitId; })[0];
        if (u2) { u2.lessons = u2.lessons || []; if (u2.lessons.indexOf(lesson.id) === -1) u2.lessons.push(lesson.id); }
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
      if (!q.grade) {
        var l = this.lesson(q.lessonId);
        q.grade = l ? (l.grade || 'g2') : this.grade();
      }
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
      ensure(d);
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
