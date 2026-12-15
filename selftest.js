// Самопроверка логики: node selftest.js
"use strict";

global.window = global;
require("./js/data.js");
(window.TOPIC_ORDER || []).forEach(function (id) {
  require("./js/topics/" + id + ".js");
});
require("./js/features/trainers-core.js");
require("./js/features/trainers-analytics.js");
require("./js/features/trainers-foundation.js");
require("./js/features/trainers-models.js");
require("./js/features/trainers-practice.js");
require("./js/features/trainers-ai.js");
require("./js/features/trainers-marketing.js");
require("./js/features/trainers-simulation.js");
require("./js/features/trainers.js");
require("./js/features/dashboard-builder.js");
require("./js/features/dbt-project.js");
require("./js/features/games-core.js");
require("./js/features/games-views.js");
require("./js/features/games.js");
require("./js/features/home-page.js");
require("./js/core/progress.js");
require("./js/core/sources.js");
require("./js/core/achievements.js");
require("./js/core/prompt-tasks.js");
require("./js/core/glossary.js");
require("./js/core/search.js");
require("./js/features/demos-core.js");
require("./js/features/demos-views.js");
require("./js/features/demos.js");
require("./js/features/calc.js");
require("./js/sandboxes/sql.js");
require("./js/sandboxes/python.js");
require("./js/core/tracks.js");
require("./js/core/cheatsheet.js");

var errors = [];
var checks = 0;

function ok(cond, msg) {
  checks++;
  if (!cond) errors.push(msg);
}

// --- структура контента ---
var topicIds = Object.keys(window.TOPICS);
ok(topicIds.length === 22, "ожидалось 21 раздел, найдено " + topicIds.length);
ok((window.TOPIC_ORDER || []).join() === topicIds.join(), "порядок TOPIC_ORDER не совпадает с порядком загрузки разделов");

topicIds.forEach(function (id) {
  var t = window.TOPICS[id];
  ok(t.title && t.lead && t.tag, id + ": нет title/lead/tag");
  ok(t.chapters.length >= 4, id + ": меньше 4 глав");
  t.chapters.forEach(function (c, i) {
    ok(c.title && c.html && c.html.length > 300, id + ": глава " + i + " пустая");
  });
  ok(t.quiz.length >= 8, id + ": меньше 8 вопросов");
  t.quiz.forEach(function (q, i) {
    ok(q.options.length >= 3, id + " q" + i + ": меньше 3 вариантов");
    ok(q.correct === 0, id + " q" + i + ": правильный вариант должен быть первым");
    ok(q.explain && q.explain.length > 10, id + " q" + i + ": нет разбора");
    ok(new Set(q.options).size === q.options.length, id + " q" + i + ": дубли вариантов");
  });
});

var totalChapters = topicIds.reduce(function (n, id) { return n + window.TOPICS[id].chapters.length; }, 0);
var totalQuiz = topicIds.reduce(function (n, id) { return n + window.TOPICS[id].quiz.length; }, 0);
var totalTrainers = topicIds.reduce(function (n, id) { return n + (window.TRAINERS[id] || []).length; }, 0);
ok(totalChapters === 254, "глав: " + totalChapters);
ok(totalQuiz === 491, "вопросов: " + totalQuiz);
ok(totalTrainers === 108, "тренажёров: " + totalTrainers);

var seenQuestions = Object.create(null);
topicIds.forEach(function (id) {
  window.TOPICS[id].quiz.forEach(function (q, i) {
    var key = q.q.toLowerCase().replace(/\s+/g, " ").trim();
    ok(!seenQuestions[key], id + " q" + i + ": дубль вопроса «" + q.q.slice(0, 50) + "»");
    seenQuestions[key] = true;
  });
});

// --- ссылки внутри глав ---
var linkRe = /href="#\/([a-z]+)(?:\/([a-z0-9]+))?(?:\/(\d+))?"/g;
topicIds.forEach(function (id) {
  window.TOPICS[id].chapters.forEach(function (c, ci) {
    var m;
    linkRe.lastIndex = 0;
    while ((m = linkRe.exec(c.html))) {
      var route = m[1], a = m[2], b = m[3];
      var good;
      if (route === "theory") {
        good = !!(a && window.TOPICS[a] && (b === undefined || window.TOPICS[a].chapters[Number(b)]));
      } else if (route === "quiz" || route === "trainer") {
        good = !!(a && window.TOPICS[a]);
      } else if (route === "games") {
        good = !!(a && window.GAMES[a]);
      } else if (route === "demos") {
        good = !!(a && window.DEMOS[a]);
      } else if (route === "marketing-project") {
        good = !a && !b;
      } else {
        good = ["sandbox", "pysandbox", "path", "cheatsheet", "search"].indexOf(route) >= 0 && !a;
      }
      ok(good, id + ": битая ссылка #/" + route + (a ? "/" + a : "") + (b ? "/" + b : "") + " в главе " + ci);
    }
  });
});

ok(window.DBT_PROJECT && typeof window.DBT_PROJECT.page === "function" && typeof window.DBT_PROJECT.bind === "function", "dbt-проект: страница не загрузилась");
ok(window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.list === "function" && window.ACHIEVEMENTS.total() === 27, "достижения: ожидалось 27");
ok(window.PROMPT_TASKS && window.PROMPT_TASKS.length === 16, "промпты: ожидалось 16 ситуаций");
ok(window.PROMPT_META && Object.keys(window.PROMPT_META).length === 16, "промпты: нет метаданных для всех ситуаций");
var promptTitles = {};
(window.PROMPT_TASKS || []).forEach(function (task, ti) {
  ok(Array.isArray(task) && task.length === 4, "промпт " + ti + ": неверная структура");
  ok(typeof task[0] === "string" && task[0].length > 3, "промпт " + ti + ": нет названия");
  ok(!promptTitles[task[0]], "промпт " + ti + ": дубль названия");
  promptTitles[task[0]] = 1;
  ok(typeof task[1] === "string" && task[1].length > 10, "промпт " + ti + ": нет задачи");
  ok(typeof task[2] === "string" && task[2].length > 30, "промпт " + ti + ": нет каркаса");
  ok(Array.isArray(task[3]) && task[3].length >= 3, "промпт " + ti + ": мало критериев");
});
ok(window.SOURCES && Object.keys(window.SOURCES).length === 22, "источники: не для всех разделов");
ok(Array.isArray(window.TRACKS) && window.TRACKS.length === 7, "маршруты: ожидалось 7");
ok(window.TOPICS.production && window.TOPICS.production.chapters.length === 9 && window.TOPICS.production.quiz.length === 18, "production: 9 глав / 18 вопросов");
ok(window.TOPICS.analytics && window.TOPICS.analytics.chapters.length === 10 && window.TOPICS.analytics.quiz.length === 25, "analytics: 10 глав / 25 вопросов");
ok(window.TOPICS.gametheory && window.TOPICS.gametheory.chapters.length === 12 && window.TOPICS.gametheory.quiz.length === 23, "gametheory: 12 глав / 23 вопроса");
ok(window.TOPICS.cs && window.TOPICS.cs.chapters.length === 10 && window.TOPICS.cs.quiz.length === 20, "cs: 10 глав / 20 вопросов");
ok(window.TOPICS.sql && window.TOPICS.sql.chapters.length === 15 && window.TOPICS.sql.quiz.length === 28, "sql: 15 глав / 28 вопросов");
ok(window.TOPICS.toolkit && window.TOPICS.toolkit.chapters.length === 11 && window.TOPICS.toolkit.quiz.length === 12, "toolkit: 11 глав / 12 вопросов");
ok((window.TRAINERS.production || []).length === 3, "production: тренажёры");
window.TRACKS.forEach(function (t) {
  ok(t.title && t.tag && t.steps.length >= 6, "маршрут " + t.id + " неполный");
  t.steps.forEach(function (s) {
    ok(window.TOPICS[s[0]] && window.TOPICS[s[0]].chapters[s[1]], "маршрут " + t.id + ": битый шаг " + s.join("/"));
  });
});

ok(Array.isArray(window.CHEATSHEET) && window.CHEATSHEET.length >= 10, "шпаргалка: мало строк");
window.CHEATSHEET.forEach(function (r, i) {
  ok(r.task && r.main && r.check, "шпаргалка: строка " + i + " неполная");
});

ok(Object.keys(window.TRAINERS).length === 22, "тренажёры есть не для всех разделов");
topicIds.forEach(function (id) {
  ok(window.TRAINERS[id] && window.TRAINERS[id].length > 0, id + ": нет тренажёров");
});

ok(Object.keys(window.GAMES).length === 10, "ожидалось 10 игр");

// --- генераторы задач: 300 прогонов на каждый ---
topicIds.forEach(function (id) {
  (window.TRAINERS[id] || []).forEach(function (gen, gi) {
    var name = id + "/gen" + gi;
    for (var run = 0; run < 300; run++) {
      var task = gen();
      ok(typeof task.prompt === "string" && task.prompt.length > 3, name + ": нет условия");
      ok(typeof task.solution === "string" && task.solution.length > 3, name + ": нет решения");
      var a = task.answer;
      ok(a && (a.type === "number" || a.type === "choice"), name + ": неверный тип ответа");

      if (a.type === "number") {
        ok(isFinite(a.value), name + ": ответ не число");
        ok(a.tol > 0 && a.tol < 100, name + ": подозрительный допуск " + a.tol);
        var exact = String(a.value);
        ok(window.checkAnswer(task, exact), name + ": точный ответ не принят (" + exact + ")");
        ok(!window.checkAnswer(task, String(a.value + a.tol * 10 + 1)), name + ": принимает заведомо неверный ответ");
        ok(!window.checkAnswer(task, ""), name + ": принимает пустой ответ");
        ok(!window.checkAnswer(task, "abc"), name + ": принимает мусор");
      } else {
        ok(a.options.filter(function (o) { return o.ok; }).length === 1, name + ": должен быть ровно один верный вариант");
        var idx = a.options.findIndex(function (o) { return o.ok; });
        ok(window.checkAnswer(task, String(idx)), name + ": верный вариант не принят");
        ok(!window.checkAnswer(task, String((idx + 1) % a.options.length)), name + ": принимает неверный вариант");
      }
    }
  });
});

// --- конкретные значения ---
// Сочетания считаются вручную: сверяем отдельную реализацию с известными значениями.
function testCombFormula() {
  function C(n, k) { var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
  var known = [[5, 2, 10], [6, 3, 20], [10, 3, 120], [45, 6, 8145060], [12, 4, 495]];
  known.forEach(function (row) { ok(C(row[0], row[1]) === row[2], "C(" + row[0] + "," + row[1] + ") != " + row[2]); });
}
testCombFormula();

// Равновесие Нэша в известных матрицах
function nashCells(a, b) {
  var out = [];
  for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
    if (a[i][j] >= a[1 - i][j] && b[i][j] >= b[i][1 - j]) out.push(i + "," + j);
  }
  return out;
}
ok(nashCells([[3, 0], [5, 1]], [[3, 5], [0, 1]]).join("|") === "1,1", "дилемма заключённого: ожидалось (1,1)");
ok(nashCells([[1, 0], [0, 1]], [[0, 1], [1, 0]]).length === 0, "орлянка не должна иметь чистого равновесия");

// Яндекс-стиль ответа: запятая вместо точки и проценты
var unionTask = { answer: { type: "number", value: 45.5, tol: 0.02 } };
ok(window.checkAnswer(unionTask, "45,5"), "не принимает ответ с запятой");
ok(window.checkAnswer(unionTask, " 45.5 % "), "не принимает ответ с пробелами и знаком процента");

// --- прогресс ---
ok(typeof window.PROGRESS === "object", "PROGRESS не загрузился");
if (window.PROGRESS) {
  window.PROGRESS.clear();
  ok(window.PROGRESS.readCount("sql") === 0, "после сброса прочитанных глав 0");

  window.PROGRESS.setRead("sql", 1, true);
  ok(window.PROGRESS.isRead("sql", 1), "глава не отметилась");
  ok(window.PROGRESS.readCount("sql") === 1, "readCount неверен");
  window.PROGRESS.setRead("sql", 1, false);
  ok(!window.PROGRESS.isRead("sql", 1), "глава не снялась");

  var rec = window.PROGRESS.recordQuiz("sql", [{ idx: 0, ok: true }, { idx: 5, ok: false }]);
  ok(rec.best === 1 && rec.total === 2, "recordQuiz: best/total = " + rec.best + "/" + rec.total);
  ok(rec.review.indexOf(5) >= 0 && rec.review.indexOf(0) < 0, "review собрал не те индексы: " + rec.review);

  var rec2 = window.PROGRESS.recordQuiz("sql", [{ idx: 5, ok: true }]);
  ok(rec2.review.length === 0, "review не очистился после верного ответа");
  ok(rec2.best === 1, "лучший результат не должен уменьшаться");

  var sum = window.PROGRESS.summary(window.TOPICS);
  ok(sum.chapters === 0 && sum.totalChapters >= 25, "summary: " + sum.chapters + "/" + sum.totalChapters);
  window.PROGRESS.clear();
}

// --- калькуляторы ---
ok(window.CALC && typeof window.CALC.wilson === "function" && typeof window.CALC.mdeSolve === "function",
  "CALC: расчётные функции не экспортированы");
var w0 = window.CALC.wilson(0, 10);
ok(w0 && Math.abs(w0.lo) < 1e-12 && Math.abs(w0.hi - 0.2775) < 0.001,
  "Уилсон 0/10: " + JSON.stringify(w0));
var w10 = window.CALC.wilson(10, 10);
ok(w10 && Math.abs(w10.lo - 0.7225) < 0.001 && Math.abs(w10.hi - 1) < 1e-9,
  "Уилсон 10/10: " + JSON.stringify(w10));
var w120 = window.CALC.wilson(120, 1000);
ok(w120 && w120.lo > 0.09 && w120.lo < 0.11 && w120.hi > 0.13 && w120.hi < 0.15,
  "Уилсон 120/1000: " + JSON.stringify(w120));
var mdeImpossible = window.CALC.mdeSolve(0.5, 1, 0.8, 0.05);
ok(mdeImpossible && mdeImpossible.ok === false && mdeImpossible.required === 8,
  "MDE 50%/n=1 должен быть недостижим");
var mdeNormal = window.CALC.mdeSolve(0.10, 4000, 0.8, 0.05);
ok(mdeNormal && mdeNormal.ok && mdeNormal.d > 0.019 && mdeNormal.d < 0.020,
  "MDE 10%/4000: " + JSON.stringify(mdeNormal));
ok(window.CALC.wilson(0, 0) === null && window.CALC.wilson(-1, 10) === null && window.CALC.wilson(11, 10) === null,
  "Уилсон: некорректные входы должны возвращать null");
ok(window.CALC.mdeSolve(0.5, 0, 0.8, 0.05) === null, "MDE: нулевая выборка должна возвращать null");
var ab11 = window.CALC.twoPropP(400, 4000, 440, 4000);
ok(ab11 && Math.abs(ab11.z - 1.4588) < 0.01 && Math.abs(ab11.p - 0.1446) < 0.002,
  "A/B 10%→11%: " + JSON.stringify(ab11));
var ab12 = window.CALC.twoPropP(400, 4000, 480, 4000);
ok(ab12 && Math.abs(ab12.z - 2.8586) < 0.01 && Math.abs(ab12.p - 0.00426) < 0.001,
  "A/B 10%→12%: " + JSON.stringify(ab12));
var abCase = window.CALC.twoPropP(43, 400, 53, 400);
ok(abCase && Math.abs(abCase.z - 1.088) < 0.01 && Math.abs(abCase.p - 0.277) < 0.01,
  "A/B кейс 43/400→53/400: " + JSON.stringify(abCase));
var abHtml = window.TOPICS.analytics.chapters[2].html;
ok(abHtml.indexOf("p ≈ 0,145") >= 0 && abHtml.indexOf("p ≈ 0,0043") >= 0,
  "A/B: числовой пример в главе не согласован с расчётом");
var abCaseHtml = window.TOPICS.analytics.chapters[7].html;
ok(abCaseHtml.indexOf("p ≈ 0,28") >= 0 && abCaseHtml.indexOf("p ≈ 0,30") < 0,
  "A/B-кейс: числовой пример в главе не согласован с расчётом");
var st1 = window.CALC.twoPropP(48, 400, 64, 400);
ok(st1 && Math.abs(st1.z - 1.630) < 0.01 && Math.abs(st1.p - 0.103) < 0.005,
  "Статистика 48/400→64/400: " + JSON.stringify(st1));
var st2 = window.CALC.twoPropP(24000, 1200000, 24480, 1200000);
ok(st2 && Math.abs(st2.z - 2.202) < 0.01 && Math.abs(st2.p - 0.0276) < 0.001,
  "Статистика 2,00%→2,04%: " + JSON.stringify(st2));
var stHtml = window.TOPICS.statistics.chapters[14].html;
ok(stHtml.indexOf("z ≈ 1,63") >= 0 && stHtml.indexOf("p ≈ 0,10") >= 0,
  "Статистика: пример 48/400→64/400 не согласован с расчётом");
ok(window.HOME_PAGE && typeof window.HOME_PAGE.start === "function", "главная: нет стартового сценария");
var startHtml = window.HOME_PAGE ? window.HOME_PAGE.start() : "";
ok(startHtml.indexOf("Начать с нуля · 15 минут") >= 0 &&
  startHtml.indexOf("#/theory/analytics/0") >= 0 &&
  startHtml.indexOf("#/trainer/analytics") >= 0,
  "главная: стартовый сценарий неполный");
var oldIsRead = window.PROGRESS.isRead;
var oldLearning = window.LEARNING;
if (!window.LEARNING) window.LEARNING = {};
var oldRecent = window.LEARNING.recent;
window.PROGRESS.isRead = function (id, i) { return id === "analytics" && i === 0; };
window.LEARNING.recent = function () { return [{ type: "trainer", topic: "analytics" }]; };
var startDoneHtml = window.HOME_PAGE.start();
window.PROGRESS.isRead = oldIsRead;
window.LEARNING = oldLearning;
ok(startDoneHtml.indexOf("Первый шаг сделан") >= 0, "главная: не показан итог стартового сценария");

// --- поиск и deep links ---
ok(typeof window.SEARCH === "object", "SEARCH не загрузился");
if (window.SEARCH) {
  var badQuery = window.SEARCH.decode("%D0");
  ok(badQuery && badQuery.bad === true && badQuery.text === "%D0", "поиск: обрезанный URI должен обрабатываться без ошибки");
  var goodQuery = window.SEARCH.decode("%D0%91");
  ok(goodQuery && goodQuery.bad === false && goodQuery.text === "Б", "поиск: корректный URI должен декодироваться");
  var index = window.SEARCH.index(window.TOPICS);
  ok(index.length > 25, "индекс слишком мал: " + index.length);
  ok(index.every(function (e) { return /^#\/(theory\/[a-z]+\/\d+|quiz\/[a-z]+|glossary\/[a-z0-9-]+)$/.test(e.href); }),
    "в индексе есть ссылка неверного вида");

  var bayes = window.SEARCH.find(index, "байес");
  ok(bayes.length > 0, "поиск не нашёл «Байес»");
  ok(bayes.some(function (h) { return h.entry.href.indexOf("#/theory/probability") === 0; }),
    "поиск по «Байес» не нашёл главу про формулу Байеса");

  var windows = window.SEARCH.find(index, "оконн");
  ok(windows.some(function (h) { return h.entry.href === "#/theory/sql/7"; }), "глава про оконные функции не найдена");
  ok(window.SEARCH.find(index, "б").length === 0, "запрос из одного символа должен отбрасываться");
  ok(window.SEARCH.find(index, "ъъъъъ").length === 0, "мусорный запрос что-то нашёл");
  var synIndex = [
    { title: "p-значение", text: "объяснение p-значение", href: "#" },
    { title: "Надёжность", text: "надёжность системы", href: "#" },
    { title: "A/B-тест", text: "эксперимент и сплит", href: "#" }
  ];
  ok(window.SEARCH.find(synIndex, "p-value").length === 1, "поиск: p-value не находит p-значение");
  ok(window.SEARCH.find(synIndex, "надежность").length === 1, "поиск: ё/е не нормализуются");
  ok(window.SEARCH.find(synIndex, "ab").length === 1, "поиск: ab не находит A/B-тест");
}

// --- демо и песочница ---
ok(Object.keys(window.DEMOS).length === 14, "демонстраций: " + Object.keys(window.DEMOS).length);
Object.keys(window.DEMOS).forEach(function (id) {
  var d = window.DEMOS[id];
  ok(d.title && d.tag && typeof d.mount === "function", "демо " + id + " неполное");
});
var dashRows = [
  { city: "Москва", channel: "ads", revenue: 100, units: 2 },
  { city: "Москва", channel: "organic", revenue: 50, units: 1 },
  { city: "Казань", channel: "ads", revenue: 30, units: 3 }
];
var dashCols = window.DASHBOARD_BUILDER.columnsOf(dashRows);
ok(dashCols.filter(function (c) { return c.key === "revenue" && c.numeric; }).length === 1, "конструктор: выручка не распознана как число");
ok(dashCols.filter(function (c) { return c.key === "city" && !c.numeric; }).length === 1, "конструктор: город распознан как число");
var dashModel = window.DASHBOARD_BUILDER.buildModel(dashRows, { dim: "city", metric: "revenue", agg: "sum", chart: "bar" });
ok(dashModel.total === 180, "конструктор: неверная сумма");
ok(dashModel.groups[0].label === "Москва" && dashModel.groups[0].value === 150, "конструктор: неверная группировка");
var dashAvg = window.DASHBOARD_BUILDER.buildModel(dashRows, { dim: "city", metric: "revenue", agg: "avg", chart: "table" });
ok(dashAvg.total === 60, "конструктор: неверное среднее");
ok(window.DASHBOARD_BUILDER.parseCsv("a,b\n1,2\n")[0].b === "2", "конструктор: CSV не разобран");
ok(typeof window.SANDBOX === "object" && typeof window.SANDBOX.mount === "function", "SANDBOX не загрузился");
ok(typeof window.SANDBOX.normalize === "function", "SANDBOX: нет нормализации результата");
var sandboxRowsA = [{ values: [["Москва", 2], ["Казань", 3]] }];
var sandboxRowsB = [{ values: [["Казань", 3], ["Москва", 2]] }];
ok(window.SANDBOX.normalize(sandboxRowsA, false) === window.SANDBOX.normalize(sandboxRowsB, false),
  "SANDBOX: без сортировки порядок строк не должен влиять");
ok(window.SANDBOX.normalize(sandboxRowsA, true) !== window.SANDBOX.normalize(sandboxRowsB, true),
  "SANDBOX: при требуемой сортировке порядок строк должен влиять");
ok(typeof window.PYSANDBOX === "object" && typeof window.PYSANDBOX.mount === "function", "PYSANDBOX не загрузился");

// --- датасеты: проверяем только в Node, браузерный прогон их пропускает ---
if (typeof process !== "undefined" && process.versions && process.versions.node) {
  var fs = require("fs");
  function parseCsvLine(line) {
    var cells = [], cur = "", quoted = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") { cells.push(cur); cur = ""; }
      else cur += ch;
    }
    cells.push(cur);
    return cells;
  }
  function csv(name) {
    var lines = fs.readFileSync("data/" + name, "utf8").trim().split(/\r?\n/);
    var head = parseCsvLine(lines.shift());
    return lines.map(function (line) {
      var cells = parseCsvLine(line), row = {};
      head.forEach(function (h, i) { row[h] = cells[i]; });
      return row;
    });
  }
  function complete(rows) {
    return rows.every(function (r) {
      return Object.keys(r).every(function (k) { return r[k] !== ""; });
    });
  }
  var ab = csv("ab-test.csv");
  ok(ab.length === 1200 && complete(ab), "ab-test: строки/пропуски");
  ok(new Set(ab.map(function (r) { return r.user_id; })).size === 1200, "ab-test: user_id не уникален");
  ok(ab.filter(function (r) { return r.group === "A"; }).length === 600, "ab-test: группа A");
  ok(ab.filter(function (r) { return r.group === "B" && r.converted === "1"; }).length === 87, "ab-test: конверсии B");

  var co = csv("case-orders.csv");
  ok(co.length === 800 && complete(co), "case-orders: строки/пропуски");
  ok(co.filter(function (r) { return r.group === "A" && Number(r.orders) > 0; }).length === 43, "case-orders: покупатели A");
  ok(co.filter(function (r) { return r.group === "B" && Number(r.orders) > 0; }).length === 53, "case-orders: покупатели B");

  var ch = csv("churn.csv");
  ok(ch.length === 600 && complete(ch), "churn: строки/пропуски");
  ok(ch.filter(function (r) { return r.churned === "1"; }).length === 128, "churn: ушедшие");
  ok(ch.filter(function (r) { return r.churned === "1"; })
    .reduce(function (n, r) { return n + Number(r.monthly_charges || 0); }, 0) === 125320, "churn: выручка под риском");

  var mk = csv("marketing.csv");
  ok(mk.length === 90 && complete(mk), "marketing: строки/пропуски");
  var mkSpend = mk.reduce(function (n, r) { return n + Number(r.spend); }, 0);
  var mkRev = mk.reduce(function (n, r) { return n + Number(r.revenue); }, 0);
  var mkMail = mk.filter(function (r) { return r.channel === "Email"; });
  var mailRoas = mkMail.reduce(function (n, r) { return n + Number(r.revenue); }, 0) / mkMail.reduce(function (n, r) { return n + Number(r.spend); }, 0);
  ok(Math.abs(mkRev / mkSpend - 9.85) < 0.01, "marketing: ROAS");
  ok(Math.abs(mailRoas - 40.79) < 0.01, "marketing: Email ROAS");

  var bi = csv("bi-orders.csv");
  ok(bi.length === 28 && complete(bi), "bi-orders: строки/пропуски");
  var net = bi.filter(function (r) { return r.returned === "0"; })
    .reduce(function (n, r) { return n + Number(r.revenue); }, 0);
  ok(bi.filter(function (r) { return r.returned === "1"; }).length === 3, "bi-orders: возвраты");
  ok(net === 268100, "bi-orders: выручка без возвратов");
  ok(Math.round(net / 28) === 9575 && Math.round(net / 25) === 10724, "bi-orders: AOV");

  var dirty = csv("dirty-customers.csv");
  ok(dirty.length === 24, "dirty-customers: строки");
  ok(new Set(dirty.map(function (r) { return r.customer_id; })).size === 22, "dirty-customers: уникальные клиенты");
  ok(dirty.filter(function (r) { return !r.email || !r.email.trim(); }).length === 3, "dirty-customers: пропуски email");
  ok(dirty[0].amount === "1 200,50" && dirty[0].status === "active", "dirty-customers: кавычки и запятая в сумме");
  ok(new Set(dirty.filter(function (r) { return r.city.trim().toLowerCase() === "москва"; })
    .map(function (r) { return r.customer_id; })).size === 10, "dirty-customers: Москва");

  var ru = csv("retail-users.csv");
  ok(ru.length === 2000 && new Set(ru.map(function (r) { return r.user_id; })).size === 2000, "retail-users: строки/ключи");

  var ro = csv("retail-orders.csv");
  ok(ro.length === 10020, "retail-orders: строки");
  var orderMap = {};
  ro.forEach(function (r) { orderMap[r.order_id] = r; });
  ok(Object.keys(orderMap).length === 10000, "retail-orders: уникальные заказы");
  var paid = Object.keys(orderMap).map(function (k) { return orderMap[k]; })
    .filter(function (r) { return r.status === "paid"; });
  ok(paid.length === 7981, "retail-orders: оплаченные");
  ok(paid.reduce(function (n, r) { return n + Number(r.amount); }, 0) === 21984503, "retail-orders: выручка");
  ok(Object.keys(orderMap).filter(function (k) { return !orderMap[k].user_id; }).length === 334, "retail-orders: пропуски user_id");

  var re = csv("retail-events.csv");
  ok(re.length === 15000, "retail-events: строки");
  var viewers = new Set(re.filter(function (r) { return r.event_type === "view"; }).map(function (r) { return r.user_id; }));
  var buyers = new Set(re.filter(function (r) { return r.event_type === "purchase"; }).map(function (r) { return r.user_id; }));
  ok(Math.abs(100 * buyers.size / viewers.size - 3.66) < 0.01, "retail-events: конверсия");

  var rm = csv("retail-marketing.csv");
  ok(rm.length === 270, "retail-marketing: строки");
  var minCac = null;
  ["paid_search", "social", "email"].forEach(function (ch) {
    var rows = rm.filter(function (r) { return r.channel === ch; });
    var cac = rows.reduce(function (n, r) { return n + Number(r.spend); }, 0) /
      rows.reduce(function (n, r) { return n + Number(r.signups); }, 0);
    if (minCac === null || cac < minCac) minCac = cac;
  });
  ok(Math.abs(minCac - 177.37) < 0.01, "retail-marketing: минимальный CAC");

  var su = csv("sub-users.csv");
  ok(su.length === 3000 && new Set(su.map(function (r) { return r.user_id; })).size === 3000, "sub-users: строки/ключи");

  var ss = csv("sub-subscriptions.csv");
  ok(ss.length === 3604 && new Set(ss.map(function (r) { return r.subscription_id; })).size === 3604, "sub-subscriptions: строки/ключи");

  var sp = csv("sub-payments.csv");
  ok(sp.length === 20672, "sub-payments: строки");
  var paySeen = {}, payUnique = [];
  sp.forEach(function (r) { if (!paySeen[r.payment_id]) { paySeen[r.payment_id] = 1; payUnique.push(r); } });
  ok(payUnique.length === 20657 && sp.length - payUnique.length === 15, "sub-payments: дубли");
  ok(payUnique.filter(function (r) { return !r.user_id; }).length === 120, "sub-payments: пропуски user_id");

  var st = csv("sub-tickets.csv");
  ok(st.length === 2000, "sub-tickets: строки");
  ok(st.filter(function (r) { return !r.satisfaction; }).length === 158, "sub-tickets: пропуски satisfaction");
}

if (errors.length) {
  console.error("Провалено проверок: " + errors.length + " из " + checks);
  errors.slice(0, 20).forEach(function (e) { console.error(" - " + e); });
  process.exit(1);
}
console.log("Все проверки пройдены: " + checks);
