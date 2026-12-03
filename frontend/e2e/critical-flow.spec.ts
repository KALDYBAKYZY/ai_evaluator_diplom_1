import { expect, test } from "@playwright/test";

async function loginAs(page: import("@playwright/test").Page, role: "Студент" | "Преподаватель" | "Админ") {
  await page.goto("/login");
  await page.getByRole("button", { name: role, exact: true }).click();
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByRole("heading", { name: /Здравствуйте/ })).toBeVisible();
}

async function logout(page: import("@playwright/test").Page) {
  const menu = page.getByRole("button", { name: "Открыть меню" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: "Выйти" }).first().click();
  await expect(page).toHaveURL(/\/login/);
}

test("student submits startup, AI evaluates, mentor approves", async ({ page }) => {
  const title = `E2E Startup ${Date.now()}`;

  await loginAs(page, "Студент");
  await page.goto("/courses/1");
  await page.getByRole("link", { name: "Отправить стартап" }).first().click();

  await page.getByRole("button", { name: "Отправить" }).click();
  await expect(page.getByText("Минимум 3 символа")).toBeVisible();

  await page.getByLabel("Название стартапа *").fill(title);
  await page.getByLabel("Проблема *").fill("Малому бизнесу сложно вести учёт. Мы провели 15 интервью с клиентами.");
  await page.getByLabel("Решение *").fill("Мобильное приложение с AI и рабочим MVP, аналогов нет.");
  await page.getByLabel("Бизнес-модель").fill("Подписка 2000 тенге в месяц, канал продаж — Instagram.");
  await page.getByRole("button", { name: "Отправить" }).click();

  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByRole("button", { name: "Запустить оценку ИИ" }).click();
  await expect(page.getByText("Предварительная оценка ИИ (взвешенная)")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Бизнес-модель").first()).toBeVisible();

  await logout(page);
  await loginAs(page, "Преподаватель");
  await page.goto("/startups?status=evaluated");
  await page.getByRole("link", { name: title }).first().click();
  await page.getByLabel("Итоговый балл (1–5)").fill("4");
  await page.getByLabel("Комментарий для студента").fill("Добавьте финансовый план.");
  await page.getByRole("button", { name: "Утвердить оценку" }).click();
  await expect(page.getByText("Итоговая оценка сохранена")).toBeVisible();
  await expect(page.getByText("Проверен преподавателем").first()).toBeVisible();
});

test("student cannot open admin page", async ({ page }) => {
  await loginAs(page, "Студент");
  await page.goto("/admin/users");
  await expect(page.getByText("Нет доступа")).toBeVisible();
});
