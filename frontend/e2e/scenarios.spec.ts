import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const password = "Testing-password-123";
const scenariosPath = /\/admin\/scenarios$/;

async function fillRegistration(page: Page) {
  const email = `e2e-${randomUUID()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Имя", { exact: true }).fill("Анна");
  await page.getByLabel("Фамилия", { exact: true }).fill("Тестова");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
}

async function register(page: Page) {
  await page.getByLabel("Повторите пароль").fill(password);
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page).toHaveURL(scenariosPath);
}

test("registration rejects mismatched passwords and accepts a corrected form", async ({ page }) => {
  await fillRegistration(page);
  await page.getByLabel("Повторите пароль").fill("Mismatched-password-123");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("alert")).toHaveText("Пароли не совпадают.");
  await expect(page).toHaveURL(/\/register$/);

  await register(page);
  await expect(page.getByRole("button", { name: /Создать сценарий/ })).toBeVisible();
});

test("edits a draft, publishes two versions, and restores the archived version", async ({ page }) => {
  await fillRegistration(page);
  await register(page);

  const title = "Знакомство с тестовым сайтом";
  const firstStep = "Первая версия подсказки";
  const secondStep = "Обновлённая подсказка";
  const draftStep = "Подсказка только в черновике";
  const row = page.getByRole("row", { name: new RegExp(title) });
  const saveDraft = page.getByRole("button", { name: "Сохранить черновик" });
  const publish = page.getByRole("button", { name: "Опубликовать" });
  const stepTitle = page.getByLabel(/^Название шага/);

  await page.getByRole("button", { name: /Создать сценарий/ }).click();
  await saveDraft.click();
  await expect(page.getByText("Введите название сценария")).toBeVisible();
  await page.getByLabel(/^Название сценария/).fill(title);
  await page.getByLabel("Путь на сайте").fill("/widget-test");

  const saveStep = page.getByRole("button", { name: "Сохранить шаг" });
  const selector = page.getByLabel("Элемент сайта");
  await saveStep.click();
  await expect(page.getByText("Введите название шага")).toBeVisible();
  await stepTitle.fill(firstStep);
  await page.getByLabel(/^Текст подсказки/).fill("Добро пожаловать на тестовый сайт.");
  await selector.fill("[");
  await saveStep.click();
  await expect(page.getByText("Некорректный CSS-селектор")).toBeVisible();
  await selector.fill("#home-title");
  await saveStep.click();
  await expect(page.getByText(`Шаг 1 — ${firstStep}`, { exact: true })).toBeVisible();

  await saveDraft.click();
  await expect(page).toHaveURL(scenariosPath);
  await expect(row.getByText("Черновик", { exact: true })).toBeVisible();

  async function editScenario() {
    await row.getByRole("button", { name: "Редактировать" }).click();
    await expect(page).toHaveURL(/\/edit$/);
  }

  async function renameStep(name: string) {
    await page.getByRole("button", { name: "Изменить шаг" }).click();
    await stepTitle.fill(name);
    await page.getByRole("button", { name: "Сохранить изменения" }).click();
    await expect(page.getByText(`Шаг 1 — ${name}`, { exact: true })).toBeVisible();
  }

  async function publishVersion() {
    const published = page.waitForResponse((response) =>
      response.request().method() === "POST" && response.url().endsWith("/publish"));
    await publish.click();
    expect((await published).ok()).toBe(true);
    await expect(page).toHaveURL(scenariosPath);
  }

  await editScenario();
  await expect(page.getByText(`Шаг 1 — ${firstStep}`, { exact: true })).toBeVisible();
  await publishVersion();
  await editScenario();
  await renameStep(secondStep);
  await publishVersion();
  await editScenario();
  await renameStep(draftStep);
  await saveDraft.click();
  await expect(page).toHaveURL(scenariosPath);

  await row.getByRole("button", { name: "Действия сценария" }).click();
  await page.getByRole("menuitem", { name: "История версий" }).click();
  const history = page.getByRole("dialog", { name: /^История версий/ });
  const versions = history.getByRole("article");
  const archived = versions.filter({ hasText: "Архивная" });
  const current = versions.filter({ hasText: "Текущая" });
  const draft = versions.filter({ hasNotText: /Архивная|Текущая/ });

  await archived.getByRole("button", { name: "Посмотреть" }).click();
  await expect(archived.getByText(firstStep, { exact: true })).toBeVisible();
  const currentVersion = await current.locator("strong").first().innerText();

  const rollback = archived.getByRole("button", { name: "Откатить" });
  const confirm = page.getByRole("alertdialog", { name: /Восстановить/ });
  await rollback.click();
  await confirm.getByRole("button", { name: "Отмена" }).click();
  await expect(confirm).toBeHidden();
  await draft.getByRole("button", { name: "Посмотреть" }).click();
  await expect(draft.getByText(draftStep, { exact: true })).toBeVisible();

  await rollback.click();
  const restored = page.waitForResponse((response) =>
    response.request().method() === "POST" && response.url().endsWith("/restore"));
  await confirm.getByRole("button", { name: "Заменить черновик" }).click();
  const response = await restored;
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON()).toEqual({ confirm_replace_draft: true });

  await expect(current.getByText(currentVersion, { exact: true })).toBeVisible();
  await current.getByRole("button", { name: "Посмотреть" }).click();
  await expect(current.getByText(secondStep, { exact: true })).toBeVisible();
  await history.getByRole("button", { name: "Открыть черновик" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByText(`Шаг 1 — ${firstStep}`, { exact: true })).toBeVisible();
  await expect(page.getByText(`Шаг 1 — ${draftStep}`, { exact: true })).toHaveCount(0);
});
