import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { THEME_LABELS } from "../public/theme.js";
import { withIsolatedPreview } from "./exam-level-browser.mjs";
const shots = fileURLToPath(
  new URL("../.local/wave25-shots/", import.meta.url),
);
await mkdir(shots, { recursive: true });
const executablePath = [
  process.env.BROWSER_PATH,
  process.env.PROGRAMFILES + "/Google/Chrome/Application/chrome.exe",
  process.env["PROGRAMFILES(X86)"] + "/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true });
try {
  await withIsolatedPreview(async (base) => {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    async function capture(file) {
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.scrollTo({ top: 0, behavior: "instant" });
        await Promise.allSettled(
          document
            .getAnimations()
            .filter(
              (a) => a.effect?.getComputedTiming().iterations !== Infinity,
            )
            .map((a) => a.finished),
        );
      });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "horizontal overflow: " + file,
      );
      await page.screenshot({
        animations: "disabled",
        path: path.join(shots, file),
      });
      console.log("PASS " + file);
    }
    const theme = (value) =>
      page.evaluate(
        async (theme) => (await import("/theme.js")).setAppearance({ theme }),
        value,
      );
    const learner = await browser.newContext();
    const reg = await learner.request.post(base + "/api/accounts/register", {
      data: {
        username: "mira.study",
        displayName: "米拉 · 阅读练习",
        password: "fixture-only-password",
      },
    });
    assert.equal(reg.status(), 201);
    const local = (await reg.json()).userId;
    for (const [path, data] of [
      ["progress/profile", { value: { dailyMinutes: 25, targetBand: 7 } }],
      [
        "progress/attempt.reading%3Asample",
        { value: { completed: true, updatedAt: new Date().toISOString() } },
      ],
    ])
      assert.ok(
        (await learner.request.put(base + "/api/" + path, { data })).ok(),
      );
    await learner.close();
    await page.request.get(base + "/__preview/account/admin");
    await page.route("**/api/admin/overview", route => route.fulfill({
      status: 503, json: { error: "service_unavailable" },
    }), { times: 1 });
    await page.goto(base + "/#/admin");
    assert.match(await page.locator(".admNotice").filter({ hasText: "重试" }).innerText(), /检查网络/);
    await page.getByRole("button", { name: "重新读取" }).click();
    await page.locator(".admBars").waitFor();
    await theme("paper");
    await capture("admin-overview-paper.png");
    await page.locator('.admTabs a[href="#/admin/users"]').click();
    await page
      .locator("[data-action=detail]")
      .filter({ visible: true })
      .and(page.locator('[data-value="' + local + '"]'))
      .click();
    await page.locator(".admDialog[open]").waitFor();
    await theme("night");
    await capture("admin-users-detail-night.png");
    await page.locator("[data-action=close]").click();
    const download = page.waitForEvent("download");
    await page.locator("[data-action=csv]").click();
    const bytes = await (
      await import("node:fs/promises")
    ).readFile(await (await download).path());
    assert.equal(bytes.subarray(0, 3).toString("hex"), "efbbbf");
    assert.match(bytes.toString(), /mira\.study/);
    assert.doesNotMatch(
      bytes.toString(),
      /password_hash|token_hash|fixture-only-password|secret/,
    );
    await page.locator('.admTabs a[href="#/admin/whitelist"]').click();
    const invite = page.locator("[data-form=add]");
    await invite
      .locator("textarea")
      .fill("member@example.test, reader@example.test");
    await invite.locator("[name=note]").fill("学习小组");
    await invite.locator("button").click();
    await page.getByText("member@example.test", { exact: true }).waitFor();
    await theme("paper");
    await capture("admin-whitelist-paper.png");
    await page.setViewportSize({ width: 390, height: 844 });
    for (const skin of Object.keys(THEME_LABELS)) {
      await theme(skin);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await theme("paper");
    await capture("admin-mobile-whitelist.png");
    const settings = page.locator("[data-form=settings]");
    await settings.locator("select").selectOption("on");
    await settings.locator("input").fill("本期学习室仅向已登记的学员开放。");
    await settings.locator("button").click();
    await page.getByText("白名单模式已开启", { exact: true }).waitFor();
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(base + "/__preview/account/b");
    await page.getByRole("heading", { name: "白名单访问限制" }).waitFor();
    await capture("user-whitelist-gate.png");
    await page.locator("#gateLogin").click();
    await page.locator("dialog[open] input[name=username]").waitFor();
    const operator = await browser.newPage();
    await operator.goto(base + "/__preview/account/admin2");
    await operator.goto(base + "/#/admin/activity");
    await operator
      .getByRole("button", { name: "一键加入白名单" })
      .first()
      .click();
    await operator.getByText("已保存。", { exact: true }).waitFor();
    await page.locator("[data-account-close]").click();
    await page.reload();
    await page.locator(".accessGate").waitFor({ state: "detached" });
    assert.equal(
      (await (await page.request.get(base + "/api/session")).json())
        .authenticated,
      true,
    );
    await operator.goto(base + "/#/admin/whitelist");
    const row = operator
      .locator(".admRow")
      .filter({
        has: operator.getByText("preview-b@example.test", { exact: true }),
      });
    await row.getByRole("button", { name: "暂停" }).click();
    await row.getByRole("button", { name: "启用" }).waitFor();
    const add = operator.locator("[data-form=add]");
    await add.locator("select").selectOption("username");
    await add.locator("textarea").fill("mira.study");
    await add.locator("button").click();
    await operator.getByText("mira.study", { exact: true }).waitFor();
    await page.reload();
    await page.locator("#gateLogin").click();
    const login = page.locator("dialog[open] form");
    await login.locator("[name=username]").fill("mira.study");
    await login.locator("[name=password]").fill("fixture-only-password");
    await login.locator("[type=submit]").click();
    await login.waitFor({ state: "hidden" });
    await page.locator(".accessGate").waitFor({ state: "detached" });
    assert.equal(
      (await (await page.request.get(base + "/api/session")).json()).userId,
      local,
    );
    assert.deepEqual(errors, []);
    await operator.close();
    await page.close();
    console.log(
      "PASS CSV export, activity quick-add, pause and whitelisted local login",
    );
  });
} finally {
  await browser.close();
}
