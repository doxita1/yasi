import assert from "node:assert/strict";

// Exercise the real local account API. The test clears its fixture key before
// attempting delivery, which produces a real failure log without sending mail.
export async function verifyNotificationSettings(page, mobile, base) {
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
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
  await form.locator("[name=email]").fill(email);
  await form.locator("[name=sendTime]").fill("09:47");
  await form.locator("[name=timezone]").fill("Europe/London");
  await form.locator('[name=days][value="0"]').uncheck();
  await form.locator("[name=secret]").fill(key);
  await form.locator("[name=enabled]").check();
  await button("保存推送设置").click();
  await form.locator("output").filter({hasText: "已保存"}).waitFor();
  assert.equal(await form.locator("[name=secret]").inputValue(), "");
  await page.reload();
  assert.equal(await form.locator("[name=email]").inputValue(), email);
  assert.equal(await form.locator("[name=timezone]").inputValue(), "Europe/London");
  assert.equal(await form.locator('[name=days][value="0"]').isChecked(), false);
  assert.equal(await form.locator("[name=enabled]").isChecked(), true);
  assert.equal(await form.locator("[name=secret]").inputValue(), "");
  assert.ok(!(await page.content()).includes(key));

  await page.evaluate(async () => {
    const { saveReview } = await import("/sync.js");
    saveReview("wave8-browser", {
      word: "watchmaker", meaning: "钟表匠", example: "The watchmaker restored the old clock.",
      due: "1970-01-01T00:00:00.000Z",
    });
  });
  await form.locator('[name=sections][value="plan"]').uncheck();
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
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  console.log("PASS · real notification settings, sandboxed digest, token rotation, scheduler templates, failure logs and account isolation");
}
