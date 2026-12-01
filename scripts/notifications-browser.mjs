import assert from "node:assert/strict";
import { reviewShot } from "./wave22-review-shots.mjs";

async function assertNoOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    "Notification settings must fit the viewport");
}

async function verifyGuideReferences(page) {
  const guide = page.locator("[data-email-tutorial]");
  assert.equal(await guide.locator("[data-email-step]").count(), 4);
  assert.equal(await guide.locator("details").count(), 3);
  for (const detail of await guide.locator("details").all()) {
    await detail.locator("summary").click();
    assert.ok(await detail.evaluate(el => el.open));
  }
  assert.ok(await guide.getByRole("link", {name: "打开 Resend Domains ↗"}).isVisible());
  assert.match(await guide.innerText(), /HTTP 401/);
  assert.match(await guide.innerText(), /HTTP 403/);
  for (const service of ["飞书群机器人", "企业微信群机器人", "钉钉自定义机器人", "iOS Bark"]) {
    assert.ok(await guide.getByText(service, {exact: true}).isVisible());
  }
  await assertNoOverflow(page);
  for (const summary of await guide.locator("details > summary").all()) await summary.click();
}

// Exercise the successful send transition without delivering real email. The rest
// of the flow below uses the local server, including its persisted failure log.
async function verifyTestChecklist(page) {
  const now = new Date().toISOString();
  const scheduled = { id: "day", sentAt: now, channel: "resend", status: "sent", subject: "学习日报" };
  const webhookTest = { ...scheduled, id: "hook", channel: "webhook", subject: "[测试] 学习日报" };
  const sentTest = { ...scheduled, id: "test", subject: "[测试] 学习日报" };
  const testStatus = page.locator('[data-email-field="test"] [data-email-state]');
  let sent = false;
  const settingsRoute = "**/api/notifications", testRoute = "**/api/notifications/test";
  await page.route(settingsRoute, async route => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, logs: sent ? [sentTest] : [scheduled, webhookTest] } });
  });
  await page.route(testRoute, route => {
    sent = true;
    return route.fulfill({ json: { sent: true } });
  });
  try {
    await page.reload();
    assert.equal(await testStatus.innerText(), "待配置");
    await page.getByRole("button", {name: "立即发送测试邮件", exact: true}).click();
    await testStatus.filter({ hasText: "已完成" }).waitFor();
    assert.equal(await page.locator("[data-email-progress]").innerText(), "已完成 4 / 4 步");
  } finally {
    await page.unroute(testRoute);
    await page.unroute(settingsRoute);
  }
}

// Exercise the real local account API. The test clears its fixture key before
// attempting delivery, which produces a real failure log without sending mail.
export async function verifyNotificationSettings(page, mobile, base) {
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
  // Mirror the preview under a web hostname to exercise the hosted learner view.
  const hosted = await page.context().browser().newPage();
  try {
    await hosted.route("https://study.example.test/**", async route => {
      const url = new URL(route.request().url());
      const response = await hosted.request.get(base + url.pathname + url.search);
      await route.fulfill({ response });
    });
    await hosted.goto("https://study.example.test/#/settings/notifications");
    await hosted.getByRole("heading", { name: "云端自动投递" }).waitFor();
    assert.equal(await hosted.locator('[data-copy-field="windows"]').count(), 0);
    assert.doesNotMatch(await hosted.locator("#main").textContent(), /Windows|PowerShell/);
  } finally { await hosted.close(); }
  const path = base + "/#/settings/notifications";
  await page.goto(base + "/#/settings/appearance");
  await page.locator('[name="focusMinutes"]').selectOption("45");
  await page.locator("[data-study-focus]").click();
  assert.equal(await page.locator("[data-focus-clock]").innerText(), "45:00");
  await page.locator("[data-focus-close]").click();
  await page.locator('.settingsNav a[href="#/settings/learning"]').click();
  await page.locator("#profileForm").waitFor();
  assert.equal(await page.getByRole("link", {name: "查看智能计划"}).getAttribute("href"), "#/plan");
  await page.locator('.settingsNav a[href="#/settings/notifications"]').click();
  const form = page.locator("#notificationForm");
  const button = name => page.getByRole("button", {name, exact: true});
  const email = "fixture@example.com";
  const key = "re_123456789_abcdefghijklmnopqrstuvwxyz";
  const guide = page.locator("[data-email-tutorial]");
  const status = guide.locator("[data-email-state]");
  await guide.waitFor();
  assert.deepEqual(await status.allTextContents(), Array(4).fill("待配置"));
  assert.equal(await form.locator("[name=clearSecret]").isVisible(), false);
  await verifyGuideReferences(page);
  assert.equal(await guide.getByRole("link", {name: "前往 Resend 注册 ↗"}).getAttribute("href"), "https://resend.com/signup");
  assert.equal(await guide.getByRole("link", {name: "打开 API Keys 控制台 ↗"}).getAttribute("href"), "https://resend.com/api-keys");
  await page.evaluate(async () => (await import("/theme.js")).setAppearance({ theme: "paper" }));
  await page.evaluate(() => window.scrollTo(0, 0));
  await reviewShot(page, "settings-notifications-guide-paper.png", { fullPage: true });
  await guide.locator('[data-email-field="email"]').click();
  assert.equal(await form.locator("[name=email]").evaluate(el => document.activeElement === el), true);
  await form.locator("[name=email]").fill(email);
  await form.locator("[name=sendTime]").fill("09:47");
  await form.locator("[name=timezone]").fill("Europe/London");
  await form.locator('[name=days][value="0"]').uncheck();
  await form.locator("[name=secret]").fill(key);
  await form.locator("[name=enabled]").check();
  await button("保存推送设置").click();
  await form.locator("output").filter({hasText: "已保存"}).waitFor();
  assert.equal(await form.locator("[name=secret]").inputValue(), "");
  assert.deepEqual(await status.allTextContents(), ["已完成", "已完成", "待配置", "已完成"]);
  await page.reload();
  assert.equal(await form.locator("[name=email]").inputValue(), email);
  assert.equal(await form.locator("[name=timezone]").inputValue(), "Europe/London");
  assert.equal(await form.locator('[name=days][value="0"]').isChecked(), false);
  assert.equal(await form.locator("[name=enabled]").isChecked(), true);
  assert.equal(await form.locator("[name=secret]").inputValue(), "");
  assert.ok(!(await page.content()).includes(key));
  await verifyTestChecklist(page);

  await page.evaluate(async () => {
    const { saveReview } = await import("/sync.js");
    saveReview("wave8-browser", {
      word: "watchmaker", meaning: "钟表匠", example: "The watchmaker restored the old clock.",
      due: "1970-01-01T00:00:00.000Z",
    });
  });
  await form.locator('[name=sections][value="plan"]').uncheck();
  await button("立即发送测试邮件").click();
  await form.locator("output").filter({hasText: "请先保存推送设置"}).waitFor();
  await button("预览今日日报邮件").click();
  const iframe = page.locator("iframe[title='学习日报邮件预览']");
  await iframe.waitFor();
  assert.equal(await iframe.getAttribute("sandbox"), "");
  const preview = page.frameLocator("iframe[title='学习日报邮件预览']").locator("body");
  await preview.getByText("The watchmaker restored the old clock.", {exact: false}).waitFor();
  assert.match(await preview.innerText(), /钟表匠/);
  assert.doesNotMatch(await preview.innerText(), /今日智能学习清单/);
  assert.equal(await form.locator('[name=clearSecret]').isVisible(), true);

  await button("生成专属令牌").click();
  const tokenField = page.locator('[data-copy-field="token"]');
  await tokenField.waitFor();
  const token = await tokenField.inputValue();
  assert.ok(token.length >= 32);
  assert.equal(await page.locator('[data-copy-field="url"]').inputValue(), base + "/api/notifications/dispatch");
  await page.getByText("GitHub Actions 每日任务", {exact: true}).click();
  const yaml = await page.locator('[data-copy-field="github"]').inputValue();
  assert.match(yaml, /cron: '47 9 \* \* \*'/);
  assert.match(yaml, /timezone: 'Europe\/London'/);
  assert.match(yaml, /secrets.YASI_CRON_TOKEN/);
  assert.ok(!yaml.includes(token));
  await page.context().grantPermissions(["clipboard-read", "clipboard-write", "microphone"], {origin: base});
  await button("复制 GitHub Actions YAML").click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied.replaceAll("\r\n", "\n"), yaml);
  await page.getByText("Windows 计划任务", {exact: true}).click();
  const windows = await page.locator('[data-copy-field="windows"]').inputValue();
  assert.match(windows, /Register-ScheduledTask/);
  assert.ok(!windows.includes(token));
  await button("轮换专属令牌").click();
  await page.waitForFunction(old => document.querySelector('[data-copy-field="token"]').value !== old, token);
  await page.reload();
  await button("轮换专属令牌").waitFor();
  assert.equal(await tokenField.inputValue(), "");
  assert.equal(await tokenField.isVisible(), false);

  await form.locator("[name=clearSecret]").check();
  await button("保存推送设置").click();
  await form.locator("output").filter({hasText: "已保存"}).waitFor();
  await button("立即发送测试邮件").click();
  const record = page.locator("[data-notification-logs] li").first();
  await record.locator('[data-status="failed"]').waitFor();
  assert.deepEqual(await status.allTextContents(), ["待配置", "已完成", "待配置", "待配置"]);
  assert.match(await record.innerText(), /Resend/);
  assert.match(await record.innerText(), /\[测试\]/);
  const log = await record.innerText();
  await page.reload();
  assert.equal(await record.innerText(), log);

  await mobile.goto(base + "/__preview/account/b");
  await mobile.goto(path);
  await mobile.locator("#notificationForm").waitFor();
  assert.equal(await mobile.locator("[data-notification-logs] li").count(), 0);
  assert.equal(await mobile.locator("#notificationForm [name=email]").inputValue(), "");
  assert.equal(await mobile.getByRole("button", {name: "生成专属令牌"}).isVisible(), true);
  for (const theme of ["mint", "night", "paper"]) {
    await mobile.evaluate(async theme => (await import("/theme.js")).setAppearance({ theme }), theme);
    await verifyGuideReferences(mobile);
  }
  const mobileForm = mobile.locator("#notificationForm");
  await mobileForm.locator("[name=channel]").selectOption("webhook");
  assert.equal(await mobileForm.locator("[name=email]").isVisible(), false);
  await mobile.locator('[data-email-field="secret"]').click();
  assert.equal(await mobileForm.locator("[name=channel]").evaluate(el => document.activeElement === el), true);
  await mobile.goto(base + "/__preview/account/signedout");
  await mobile.goto(path);
  await mobile.getByRole("link", {name: "登录 / 注册", exact: true}).waitFor();
  assert.equal(await mobile.locator("[data-email-tutorial] ol li").count(), 4);
  assert.equal(await mobile.locator("#notificationForm").count(), 0);
  await assertNoOverflow(mobile);
  console.log("PASS · Resend tutorial, live progress, guest guide, theme/mobile layout, saved notifications, sandboxed digest, token rotation, failure logs and account isolation");
}
