const { test, expect } = require("@playwright/test");

test("старт с нуля: глава -> задача -> итог", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="#/start"]').first()).toBeVisible();
  await page.locator('a[href="#/start"]').first().click();
  await expect(page.locator("#app h1")).toContainText("Начать с нуля");

  await page.locator('a[href="#/theory/analytics/0"]').click();
  await expect(page.locator("#app h1")).toContainText("Аналитика данных");
  await page.locator('button[data-read="0"]').click();
  await expect(page.locator('button[data-read="0"]')).toHaveText("Прочитано");

  await page.goto("/#/start");
  await expect(page.locator("#app")).toContainText("Готово");
  await page.locator('a[href="#/trainer/analytics"]').click();
  await expect(page.locator("#app h1")).toContainText("Аналитика данных");

  if (await page.locator(".option[data-k]").count()) {
    await page.locator(".option[data-k]").first().click();
  } else {
    await page.locator("#ans").fill("1");
    await page.locator("#check").click();
  }
  await expect(page.locator(".verdict")).toBeVisible();

  await page.goto("/#/start");
  await expect(page.locator("#app")).toContainText("Первый шаг сделан");
});

test("ленивые разделы загружаются по маршрутам", async ({ page }) => {
  const cases = [
    ["/#/games", "Игры", "GAMES"],
    ["/#/trainer/analytics", "Аналитика данных", "TRAINERS"],
    ["/#/calc", "Калькуляторы аналитика", "CALC"],
    ["/#/sandbox", "Песочница SQL", "SANDBOX"],
    ["/#/search/Байес", "Поиск", "GLOSSARY"],
    ["/#/dashboard", "Конструктор дашборда", "DASHBOARD_BUILDER"],
    ["/#/pandas-case", "Pandas-кейс: отчёт по подписке", "PANDAS_CASE"],
    ["/#/analyst-exam", "Сертификация аналитика", "EXAMS"],
    ["/#/glossary", "Словарь", "GLOSSARY_PAGE"]
  ];

  for (const [route, heading, globalName] of cases) {
    await page.goto(route);
    await expect(page.locator("#app h1").first()).toContainText(heading);
    expect(await page.evaluate((name) => typeof window[name], globalName)).toBe("object");
  }
});

test("SQL-песочница: выбор задачи и проверка сортировки", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/#/sandbox");
  await expect(page.locator("#sCheck")).toBeDisabled();
  await expect(page.locator("#sOut")).toContainText("Готово", { timeout: 20000 });

  await page.locator("#sTask").selectOption("1");
  await expect(page.locator("#sCheck")).toBeEnabled();
  await expect(page.locator("#sTaskPrompt")).toContainText("алфавитном порядке");

  const sorted = "SELECT u.city, COUNT(*) AS orders FROM orders o JOIN users u ON u.id = o.user_id GROUP BY u.city HAVING COUNT(*) > 1 ORDER BY u.city;";
  const unsorted = "SELECT u.city, COUNT(*) AS orders FROM orders o JOIN users u ON u.id = o.user_id GROUP BY u.city HAVING COUNT(*) > 1 ORDER BY u.city DESC;";

  await page.locator("#sQuery").fill(sorted);
  await page.locator("#sCheck").click();
  await expect(page.locator("#sTaskOut")).toContainText("Верно");

  await page.locator("#sQuery").fill(unsorted);
  await page.locator("#sCheck").click();
  await expect(page.locator("#sTaskOut")).toContainText("Пока не совпало");
});

test("экзамен: 20 вопросов и результат", async ({ page }) => {
  await page.goto("/#/analyst-exam");
  await expect(page.locator(".progress span").first()).toContainText("Вопрос 1 из 20");

  for (let i = 0; i < 20; i++) {
    await page.locator(".option").first().click();
    await page.locator("#examNext").click();
  }

  await expect(page.locator("#examRoot")).toContainText("из 20");
  await expect(page.locator("#retry")).toBeVisible();
});

test("поиск: синонимы и битый URI", async ({ page }) => {
  await page.goto("/#/search/p-value");
  await expect(page.locator("#q")).toHaveValue("p-value");
  await expect(page.locator("#results .result").first()).toBeVisible();

  await page.goto("/#/search/%D0");
  await expect(page.locator("#results")).toContainText("Ссылка содержит некорректный запрос");
  await page.locator("#q").fill("надежность");
  await expect(page.locator("#results .result").first()).toBeVisible();
});

test("Service Worker показывает плашку обновления", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event("controllerchange")));
  await expect(page.locator("#swToast")).toContainText("Доступна новая версия");
});

test("320 px: нет горизонтального переполнения", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const routes = [
    "/#/",
    "/#/theory/analytics/0",
    "/#/quiz/analytics",
    "/#/trainer/analytics",
    "/#/calc",
    "/#/sandbox",
    "/#/search/Байес",
    "/#/glossary",
    "/#/games",
    "/#/dashboard",
    "/#/project",
    "/#/analyst-exam"
  ];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("#app h1").first()).toBeVisible();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth, route).toBeLessThanOrEqual(320);
  }
});
