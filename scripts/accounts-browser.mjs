import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { withIsolatedPreview } from "./exam-level-browser.mjs";

const shots = fileURLToPath(new URL("../.local/wave18-shots/", import.meta.url));
const password = "a local fixture password";
const popover = (page) => page.locator("#account-popover");
const form = (page, name) => page.locator(`form[data-account-form="${name}"]:visible`);
const accountRow = (area, id) => area.locator(`[data-account-row="${id}"]`);
const submit = (target) => target.locator("button[type=submit]").click();

async function chooseColor(fields, color) {
  const option = fields.locator("label").filter({ has: fields.page().locator(`input[name=avatarColor][value="${color}"]`) });
  await option.click();
  assert.ok(await option.locator("input").isChecked());
}

async function openAccounts(page) {
  if (!await popover(page).isVisible()) await page.locator(".avatar").click();
  await popover(page).waitFor();
  return popover(page);
}
async function setTheme(page, theme) {
  await page.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
}
async function capture(page, filename, surface) {
  assert.equal(await page.evaluate(async () => (await import("/sync.js")).flushSync()), true);
  await surface.locator("[data-account-sync]").filter({ hasText: /^进度已同步$/ }).waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(shots, filename) });
}
async function noOverflow(page, element) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow");
  const rect = await element.boundingBox();
  assert.ok(rect && rect.width > 0 && rect.x >= -0.5 && rect.x + rect.width <= page.viewportSize().width + 0.5,
    "account controls should fit the viewport");
}
async function waitOwner(page, id) {
  await page.waitForFunction(async id => (await import("/sync.js")).getAccountInfo()?.activeAccountId === id, id);
}
async function submitAccount(page, name, action, status = 200) {
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/api/accounts/" + action && r.request().method() !== "GET"),
    submit(form(page, name)),
  ]);
  const session = await response.json();
  assert.equal(response.status(), status, action + " " + (session.error || ""));
  await waitOwner(page, session.activeAccountId);
  return session;
}
async function register(page, username, displayName, color) {
  const panel = await openAccounts(page);
  await panel.locator("[data-account-open=register]").click();
  const fields = form(page, "register");
  await fields.locator("[name=username]").fill(username);
  await fields.locator("[name=displayName]").fill(displayName);
  await fields.locator("[name=password]").fill(password);
  await chooseColor(fields, color);
  await noOverflow(page, fields);
  const session = await submitAccount(page, "register", "register", 201);
  await fields.waitFor({ state: "hidden" });
  return session.activeAccountId;
}
async function go(page, route) {
  await page.evaluate(route => { location.hash = "/" + route; }, route);
  await page.waitForFunction(route => document.querySelector("#main")?.dataset.route === route, route);
}
async function activeSession(page) {
  const response = await page.request.get("/api/session");
  assert.ok(response.ok());
  return response.json();
}
async function switchTo(page, target) {
  const panel = await openAccounts(page);
  await accountRow(panel, target).locator("[data-account-switch]").click();
  await waitOwner(page, target);
  await panel.waitFor({ state: "hidden" });
}

async function verifyStaleDraft(page, context, a, b, errors) {
  await switchTo(page, a);
  const editor = await context.newPage();
  editor.on("pageerror", error => errors.push(error.message));
  const text = "An unfinished essay about reading on the train.";
  try {
    await editor.goto("/#/learn/4/exam");
    const input = editor.locator("[data-input]");
    await input.waitFor();
    await editor.evaluate(() => { window.wave18Document = "editor"; });
    // The editor can still navigate and observe the shared cookie while a draft awaits network recovery.
    const draftPath = "**/api/drafts/**";
    await editor.route(draftPath, route => route.fulfill({ status: 503, json: { error: "service_unavailable" } }));
    await input.fill(text);
    const flush = () => editor.evaluate(async () => (await import("/sync.js")).flushSync());
    assert.equal(await flush(), false);
    await switchTo(page, b);
    const reconcile = editor.locator("[data-account-reconcile]");
    await reconcile.waitFor();
    await editor.unroute(draftPath);
    assert.equal(await flush(), false, "server should refuse the previous owner's draft");
    await reconcile.click();
    await waitOwner(editor, b);
    await editor.waitForFunction(() => document.querySelector("[data-input]")?.value === "");
    assert.equal(await editor.evaluate(() => window.wave18Document), "editor");
    assert.equal(new URL(editor.url()).hash, "#/learn/4/exam");
    const other = await (await editor.request.get("/api/state")).json();
    assert.ok(!Object.values(other.drafts).some(draft => draft.text === text));
    await switchTo(editor, a);
    await editor.waitForFunction(text => document.querySelector("[data-input]")?.value === text, text);
    assert.equal(await flush(), true);
    const own = await (await editor.request.get("/api/state")).json();
    assert.ok(Object.values(own.drafts).some(draft => draft.text === text));
  } finally {
    await editor.close();
  }
}

async function exerciseViewport(browser, base, width, theme) {
  const context = await browser.newContext({
    baseURL: base, viewport: { width, height: width === 1440 ? 960 : 844 },
    isMobile: width < 500, hasTouch: width < 500, deviceScaleFactor: 1,
  });
  const errors = [];
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  const username = width === 1440 ? "linxi" : "linxi." + width;
  const otherName = width === 1440 ? "bozhou" : "bozhou." + width;
  try {
    await page.goto("/#/home");
    await page.locator("[data-pace]").waitFor();
    assert.equal((await activeSession(page)).activeAccountId, "primary");
    await page.evaluate(() => { window.wave18Document = "first"; });
    await setTheme(page, theme);
    const a = await register(page, username, "林溪", "sage");
    await go(page, "learn/1/vocab");
    await page.locator("[data-opt]").first().click();
    await page.locator("[data-act=check]").click();
    await page.locator("[data-act=next]").click();
    await go(page, "home");
    await page.locator("[data-pace]").selectOption("20");
    await setTheme(page, theme);
    // Do not flush here: registration and switching must drain the prior owner's edits.
    const b = await register(page, otherName, "柏舟", "plum");
    const pace = page.locator("[data-pace]");
    await page.waitForFunction(() => document.querySelector("[data-pace]")?.value === "30");
    const fresh = await (await page.request.get("/api/state")).json();
    assert.equal(Object.keys(fresh.progress).some(key => key.startsWith("attempt.")), false);
    assert.deepEqual(fresh.attempts, []);
    await pace.selectOption("45");
    await setTheme(page, theme === "night" ? "mint" : "night");
    await switchTo(page, a);
    await page.waitForFunction(() => document.querySelector("[data-pace]")?.value === "20");
    assert.equal(new URL(page.url()).hash, "#/home");
    assert.equal(await page.evaluate(() => window.wave18Document), "first");
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    const recovered = await (await page.request.get("/api/state")).json();
    assert.equal(recovered.progress.profile.dailyMinutes, 20);
    assert.ok(Object.keys(recovered.progress).some(key => key.startsWith("attempt.")));

    await page.reload();
    await waitOwner(page, a);
    await page.waitForFunction(() => document.querySelector("[data-pace]")?.value === "20");
    const panel = await openAccounts(page);
    assert.equal(await panel.locator("[data-account-row]").count(), 3);
    const vault = (await context.cookies()).find(cookie => cookie.name === "yasi_acct_vault");
    assert.ok(vault?.httpOnly);
    assert.equal(vault.sameSite, "Lax");
    assert.equal(vault.secure, false);
    assert.ok(!await page.evaluate(() => document.cookie.includes("yasi_acct_vault=")));
    for (const choice of ["paper", "mint", "night"]) {
      await setTheme(page, choice);
      await noOverflow(page, panel);
      if (width === 1440 && choice === "paper") await capture(page, "switcher-paper.png", panel);
    }
    await panel.locator('a[href="#/settings/accounts"]').click();
    const profile = form(page, "profile");
    await profile.waitFor();
    assert.equal(await profile.locator("[name=displayName]").inputValue(), "林溪");
    assert.equal(await page.locator("#main [data-account-row]").count(), 3);
    for (const choice of ["paper", "mint", "night"]) {
      await setTheme(page, choice);
      await noOverflow(page, profile);
      await noOverflow(page, form(page, "password"));
    }
    if (width === 1440) await capture(page, "accounts-settings-night.png", page.locator("#main"));

    const rowB = accountRow(page.locator("#main"), b);
    await rowB.locator("[data-account-remove]").click();
    await rowB.waitFor({ state: "detached" });
    assert.equal((await activeSession(page)).activeAccountId, a);
    await profile.locator("[name=displayName]").fill("林溪同学");
    await chooseColor(profile, "blue");
    const edited = await submitAccount(page, "profile", "profile");
    assert.equal(edited.accounts.find(account => account.id === a).avatarColor, "blue");
    const credentials = form(page, "password");
    await credentials.locator("[name=currentPassword]").fill(password);
    await credentials.locator("[name=newPassword]").fill(password + " updated");
    await submitAccount(page, "password", "password");
    await page.reload();
    await profile.waitFor();
    assert.equal(await profile.locator("[name=displayName]").inputValue(), "林溪同学");
    assert.ok(await profile.locator('[name=avatarColor][value=blue]').isChecked());
    assert.equal(await page.locator("#main [data-account-row]").count(), 2);
    await (await openAccounts(page)).locator("[data-account-open=login]").click();
    const login = form(page, "login");
    await login.locator("[name=username]").fill(otherName);
    await login.locator("[name=password]").fill(password);
    const restored = await submitAccount(page, "login", "login");
    assert.equal(restored.activeAccountId, b);
    assert.equal(restored.accounts.length, 3);
    await go(page, "home");
    await page.waitForFunction(() => document.querySelector("[data-pace]")?.value === "45");
    if (width === 1440) await verifyStaleDraft(page, context, a, b, errors);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

export async function verifyPublicAccounts(page, base) {
  await page.goto(new URL("/__preview/account/signedout", base).href);
  const trigger = page.getByRole("button", { name: "登录 / 注册", exact: true });
  await trigger.waitFor();
  assert.deepEqual(await activeSession(page), { authenticated: false });
  await page.evaluate(() => { window.wave19AccountDocument = true; });
  // Exercise as a visitor first. Its unsyncable guest queue must not block registration.
  await go(page, "home");
  await page.locator("[data-pace]").selectOption("15");
  const suffix = Date.now().toString(36);
  const a = await register(page, "public.a." + suffix, "云杉", "forest");
  assert.deepEqual((await activeSession(page)).accounts.map(account => account.id), [a]);
  await go(page, "learn/1/vocab");
  await page.locator("[data-opt]").first().click();
  await page.locator("[data-act=check]").click();
  await page.locator("[data-act=next]").click();
  await go(page, "home");
  const b = await register(page, "public.b." + suffix, "山岚", "sage");
  const readState = async () => (await page.request.get("/api/state")).json();
  assert.deepEqual((await readState()).progress, {});
  await switchTo(page, a);
  assert.ok(Object.keys((await readState()).progress).some(key => key.startsWith("attempt.")));
  await switchTo(page, b);
  assert.deepEqual((await readState()).progress, {});
  const panel = await openAccounts(page);
  assert.equal(await panel.locator('a[href="/signin-with-chatgpt?return_to=/"]').getAttribute("target"), "_top");
  for (const id of [a, b]) {
    const button = panel.locator(`[data-account-remove="${id}"]`);
    await button.click();
    await button.waitFor({ state: "detached" });
  }
  await trigger.waitFor();
  assert.ok(await page.evaluate(() => window.wave19AccountDocument));
  assert.deepEqual(await activeSession(page), { authenticated: false });
  await go(page, "home");
  assert.equal(await page.locator("[data-pace]").inputValue(), "15");
}

export async function verifyAccounts(browser, base) {
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
  await mkdir(shots, { recursive: true });
  for (const [width, theme] of [[1440, "paper"], [390, "mint"], [360, "night"]])
    await exerciseViewport(browser, base, width, theme);
  console.log("PASS · account registration, same-page switching, saved exercise & themes, reload, removal, profile, password and login at 1440/390/360 px.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const executablePath = [process.env.BROWSER_PATH,
    process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"),
    process.env["PROGRAMFILES(X86)"] && path.join(process.env["PROGRAMFILES(X86)"], "Microsoft/Edge/Application/msedge.exe"),
    "/usr/bin/chromium", "/usr/bin/google-chrome"].find(p => p && existsSync(p));
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    await withIsolatedPreview(base => verifyAccounts(browser, base));
  } finally {
    await browser.close();
  }
}
