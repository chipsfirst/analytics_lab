// Калькуляторы аналитика.
(function () {
  "use strict";
  var Z95 = 1.959964;
  function normInv(p) {
    if (!(p > 0 && p < 1)) return NaN;
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    var plow = 0.02425, phigh = 1 - plow, q, r;
    if (p < plow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p > phigh) {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  function zAlpha(a) { return normInv(1 - a / 2); }
  function zPower(p) { return normInv(p); }
  function size(p1, p2, power, alpha) {
    var za = zAlpha(alpha), zp = zPower(power), d = Math.abs(p2 - p1);
    if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1) || d < 0.000001) return null;
    return Math.ceil(Math.pow(za + zp, 2) * (p1 * (1 - p1) + p2 * (1 - p2)) / (d * d));
  }
  function wilson(c, n, z) {
    if (!(n > 0) || !(c >= 0 && c <= n)) return null;
    z = z || Z95;
    var p = c / n, z2 = z * z, denom = 1 + z2 / n;
    var center = (p + z2 / (2 * n)) / denom;
    var half = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / denom;
    return { p: p, lo: Math.max(0, center - half), hi: Math.min(1, center + half) };
  }
  function mdeSolve(p1, n, power, alpha) {
    if (!(p1 > 0 && p1 < 1) || !(n > 0) || !(power > 0 && power < 1) || !(alpha > 0 && alpha < 1)) return null;
    var za = zAlpha(alpha), zp = zPower(power), maxD = 1 - p1;
    var reqMax = Math.pow(za + zp, 2) * (p1 * (1 - p1)) / (maxD * maxD);
    if (reqMax > n) return { ok: false, required: Math.ceil(reqMax) };
    var lo = 0, hi = maxD;
    for (var i = 0; i < 60; i++) {
      var mid = (lo + hi) / 2, p2 = p1 + mid;
      var req = Math.pow(za + zp, 2) * (p1 * (1 - p1) + p2 * (1 - p2)) / (mid * mid);
      if (req > n) lo = mid; else hi = mid;
    }
    var d = (lo + hi) / 2;
    return { ok: true, d: d, p2: p1 + d };
  }
  function normCdf(x) {
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var d = 0.3989422804014327 * Math.exp(-x * x / 2);
    var p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  }
  function twoPropP(c1, n1, c2, n2) {
    if (!(n1 > 0 && n2 > 0 && c1 >= 0 && c2 >= 0 && c1 <= n1 && c2 <= n2)) return null;
    var p1 = c1 / n1, p2 = c2 / n2, p = (c1 + c2) / (n1 + n2);
    var se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
    if (!(se > 0)) return { z: 0, p: 1, se: 0 };
    var z = (p2 - p1) / se;
    return { z: z, p: 2 * (1 - normCdf(Math.abs(z))), se: se };
  }
  function calcPage() {
    function field(id, label, value, step) {
      return '<label>' + label + '<input id="' + id + '" type="number" inputmode="decimal" step="' + (step || "any") + '" value="' + value + '"></label>';
    }
    return '<h1>Калькуляторы аналитика</h1>' +
      '<p class="lead">Быстрые расчёты для планирования эксперимента и юнит-экономики. ' +
      "Формулы приближённые: для маленьких выборок и редких событий проверяйте результат симуляцией.</p>" +
      '<section class="card calc-card"><h2>Размер выборки для A/B</h2>' +
      '<div class="calc-grid">' + field("csP1", "Конверсия A, %", 10) + field("csP2", "Конверсия B, %", 12) +
      field("csPower", "Мощность", 0.8) + field("csAlpha", "Уровень значимости", 0.05) + "</div>" +
      '<p class="calc-out" id="csOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>Минимальный детектируемый эффект</h2>' +
      '<div class="calc-grid">' + field("mdeBase", "Базовая конверсия, %", 10) +
      field("mdeN", "Выборка на группу", 4000) + field("mdePower", "Мощность", 0.8) +
      field("mdeAlpha", "Уровень значимости", 0.05) + "</div>" +
      '<p class="calc-out" id="mdeOut2" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>Длительность теста</h2>' +
      '<div class="calc-grid">' + field("durN", "Нужно на группу", 4000) +
      field("durTraffic", "Трафик в день, всего", 1200) + "</div>" +
      '<p class="calc-out" id="durOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>Доверительный интервал доли</h2>' +
      '<div class="calc-grid">' + field("ciConv", "Конверсий", 120) + field("ciVisitors", "Визитов", 1000) + "</div>" +
      '<p class="calc-out" id="ciOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>LTV, CAC и окупаемость</h2>' +
      '<div class="calc-grid">' + field("ueArpu", "Выручка с клиента в месяц, ₽", 900) +
      field("ueCac", "CAC, ₽", 2400) + field("ueChurn", "Отток в месяц, %", 5) + "</div>" +
      '<p class="calc-out" id="ueOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>ROAS и ROMI</h2>' +
      '<div class="calc-grid">' + field("roasSpend", "Расход на рекламу, ₽", 100000) +
      field("roasRevenue", "Выручка, ₽", 350000) + field("roasMargin", "Маржа, %", 35) + "</div>" +
      '<p class="calc-out" id="roasOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>CPA, CPC и конверсия</h2>' +
      '<div class="calc-grid">' + field("cpaSpend", "Расход, ₽", 50000) +
      field("cpaClicks", "Клики", 12000) + field("cpaConv", "Конверсии", 360) + "</div>" +
      '<p class="calc-out" id="cpaOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>Разница конверсий: 95% ДИ</h2>' +
      '<div class="calc-grid">' + field("dAConv", "A: конверсий", 120) + field("dAN", "A: визитов", 1000) +
      field("dBConv", "B: конверсий", 156) + field("dBN", "B: визитов", 1000) + "</div>" +
      '<p class="calc-out" id="diffOut" aria-live="polite"></p></section>' +
      '<section class="card calc-card"><h2>NPS</h2>' +
      '<div class="calc-grid">' + field("npsProm", "Промоутеры", 45) +
      field("npsPass", "Нейтралы", 30) + field("npsDetr", "Критики", 25) + "</div>" +
      '<p class="calc-out" id="npsOut" aria-live="polite"></p></section>';
  }

  function bindCalc() {
    function num(id) { return Number((document.getElementById(id) || {}).value); }
    function fmt(n, digits) {
      return Number(n).toLocaleString("ru-RU", { maximumFractionDigits: digits == null ? 0 : digits });
    }
    function sample() {
      var p1 = num("csP1") / 100, p2 = num("csP2") / 100;
      var power = num("csPower"), alpha = num("csAlpha");
      if (!(power > 0 && power < 1) || !(alpha > 0 && alpha < 1)) {
        document.getElementById("csOut").textContent = "Мощность и α должны быть между 0 и 1.";
        return;
      }
      var n = size(p1, p2, power, alpha);
      document.getElementById("csOut").textContent = n
        ? "Нужно примерно " + fmt(n) + " наблюдений в каждой группе, всего " + fmt(2 * n) + "."
        : "Введите две разные конверсии от 0 до 100%.";
    }
    function mde() {
      var p1 = num("mdeBase") / 100, n = num("mdeN"), power = num("mdePower"), alpha = num("mdeAlpha");
      if (!(p1 > 0 && p1 < 1) || !(n > 0)) { document.getElementById("mdeOut2").textContent = "Проверьте базовую конверсию и выборку."; return; }
      if (!(power > 0 && power < 1) || !(alpha > 0 && alpha < 1)) {
        document.getElementById("mdeOut2").textContent = "Мощность и α должны быть между 0 и 1.";
        return;
      }
      var got = mdeSolve(p1, n, power, alpha);
      if (!got.ok) {
        document.getElementById("mdeOut2").textContent = "При такой выборке заданная мощность недостижима в рамках этого метода: даже для роста до 100% потребуется около " +
          fmt(got.required) + " наблюдений на группу.";
        return;
      }
      document.getElementById("mdeOut2").textContent = "При такой выборке эффект, обнаружимый с заданной мощностью: рост с " +
        fmt(p1 * 100, 1) + "% примерно до " + fmt(got.p2 * 100, 1) + "% (эффект " + fmt(got.d * 100, 1) + " п.п.).";
    }
    function duration() {
      var n = num("durN"), traffic = num("durTraffic");
      if (!(n > 0 && traffic > 0)) { document.getElementById("durOut").textContent = "Проверьте выборку и трафик."; return; }
      var days = Math.ceil(2 * n / traffic);
      document.getElementById("durOut").textContent = "Примерно " + fmt(days) + " дней, или " +
        fmt(days / 7, 1) + " нед. Округляйте вверх и не останавливайте тест раньше срока.";
    }
    function interval() {
      var c = num("ciConv"), n = num("ciVisitors");
      if (!(c >= 0 && n > 0 && c <= n)) { document.getElementById("ciOut").textContent = "Конверсий должно быть от 0 до числа визитов."; return; }
      var w = wilson(c, n, Z95);
      document.getElementById("ciOut").textContent = "Конверсия " + fmt(w.p * 100, 1) + "%, 95% ДИ (Уилсон): " +
        fmt(w.lo * 100, 1) + "–" + fmt(w.hi * 100, 1) + "%. Ширина интервала: " + fmt((w.hi - w.lo) * 100, 1) + " п.п.";
    }
    function unit() {
      var arpu = num("ueArpu"), cac = num("ueCac"), churn = num("ueChurn");
      if (!(arpu > 0 && cac > 0 && churn > 0 && churn < 100)) {
        document.getElementById("ueOut").textContent = "Проверьте выручку, CAC и отток (0–100%).";
        return;
      }
      var ltv = arpu / (churn / 100), ratio = ltv / cac, payback = cac / arpu;
      var verdict = ratio >= 3 ? "запас есть" : ratio >= 1 ? "на границе" : "экономика отрицательная";
      document.getElementById("ueOut").textContent = "LTV ≈ " + fmt(ltv) + " ₽, LTV/CAC = " +
        fmt(ratio, 2) + " (" + verdict + "), окупаемость CAC ≈ " + fmt(payback, 1) + " мес.";
    }
    function roas() {
      var spend = num("roasSpend"), revenue = num("roasRevenue"), margin = num("roasMargin");
      var out = document.getElementById("roasOut");
      if (!(spend > 0) || !(revenue >= 0) || !(margin >= 0 && margin <= 100)) {
        out.textContent = "Проверьте расход, выручку и маржу (0–100%).";
        return;
      }
      var profit = revenue * margin / 100 - spend;
      out.textContent = "ROAS = " + fmt(revenue / spend, 2) + "×, прибыль после рекламы ≈ " +
        fmt(profit) + " ₽, ROMI = " + fmt(profit / spend * 100, 1) + "%. ROAS не учитывает маржу.";
    }
    function cpa() {
      var spend = num("cpaSpend"), clicks = num("cpaClicks"), conv = num("cpaConv");
      var out = document.getElementById("cpaOut");
      if (!(spend > 0 && clicks > 0 && conv >= 0 && conv <= clicks)) {
        out.textContent = "Проверьте расход, клики и конверсии (не больше кликов).";
        return;
      }
      out.textContent = "CPC = " + fmt(spend / clicks, 1) + " ₽, CR = " + fmt(conv / clicks * 100, 1) +
        "%, CPA = " + (conv ? fmt(spend / conv, 1) + " ₽" : "— (нет конверсий)") + ".";
    }
    function diff() {
      var aC = num("dAConv"), aN = num("dAN"), bC = num("dBConv"), bN = num("dBN");
      var out = document.getElementById("diffOut");
      if (!(aN > 0 && bN > 0 && aC >= 0 && bC >= 0 && aC <= aN && bC <= bN)) {
        out.textContent = "Проверьте конверсии и визиты: конверсий не больше визитов.";
        return;
      }
      var pa = aC / aN, pb = bC / bN, d = pb - pa;
      var se = Math.sqrt(pa * (1 - pa) / aN + pb * (1 - pb) / bN);
      var lo = d - 1.959964 * se, hi = d + 1.959964 * se;
      var verdict = lo > 0 ? "B выше" : hi < 0 ? "A выше" : "разница не доказана";
      out.textContent = "A: " + fmt(pa * 100, 1) + "%, B: " + fmt(pb * 100, 1) + "%, разница " +
        fmt(d * 100, 1) + " п.п. 95% ДИ: " + fmt(lo * 100, 1) + "…" + fmt(hi * 100, 1) +
        " п.п. — " + verdict + ". Это интервал, а не p-value.";
    }
    function nps() {
      var p = num("npsProm"), n = num("npsPass"), d = num("npsDetr");
      var out = document.getElementById("npsOut");
      var total = p + n + d;
      if (!(p >= 0 && n >= 0 && d >= 0) || !(total > 0)) {
        out.textContent = "Введите неотрицательные числа; всего ответов должно быть больше нуля.";
        return;
      }
      var score = (p - d) / total * 100;
      out.textContent = "NPS = " + fmt(score, 1) + " (" + fmt(p / total * 100, 1) + "% промоутеров, " +
        fmt(d / total * 100, 1) + "% критиков). Нейтралы не входят в числитель.";
    }
    var map = { csP1: sample, csP2: sample, csPower: sample, csAlpha: sample,
      mdeBase: mde, mdeN: mde, mdePower: mde, mdeAlpha: mde,
      durN: duration, durTraffic: duration, ciConv: interval, ciVisitors: interval,
      ueArpu: unit, ueCac: unit, ueChurn: unit,
      roasSpend: roas, roasRevenue: roas, roasMargin: roas,
      cpaSpend: cpa, cpaClicks: cpa, cpaConv: cpa,
      dAConv: diff, dAN: diff, dBConv: diff, dBN: diff,
      npsProm: nps, npsPass: nps, npsDetr: nps };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.addEventListener("input", map[id]); el.addEventListener("change", map[id]); }
    });
    sample(); mde(); duration(); interval(); unit(); roas(); cpa(); diff(); nps();
  }

  window.CALC = { page: calcPage, bind: bindCalc, size: size, wilson: wilson, mdeSolve: mdeSolve, twoPropP: twoPropP };
})();
