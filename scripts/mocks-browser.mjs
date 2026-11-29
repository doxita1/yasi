import assert from "node:assert/strict";

// Use an empty preview account. Runtime, database, and media permissions are owned by the caller.
export async function verifyMockFlow(page, base) {
  const action = (id) => page.locator('[data-mock="' + id + '"]').first();
  await page.goto(base + "/#/mocks");
  await action("begin:0:listening").click();
  await action("listen").click();
  await page.waitForFunction(() =>
    document.querySelector("[data-notice]")?.textContent.includes("正在播放"),
  );
  await page.locator('[data-answer="0"]').fill("Park");
  await action("part:1").click();
  await action("home").click();
  await action("begin:0:listening").click();
  await action("part:0").click();
  assert.equal(await page.locator('[data-answer="0"]').inputValue(), "Park");
  await action("submit").click();
  await action("confirm").click();
  await page.getByText("客观题答对 1 / 40。逐题核对依据。").waitFor();
  await action("home").click();
  await page.locator("[data-track]").selectOption("general");
  await action("round:1").click();
  await action("begin:1:writing").click();
  await page
    .getByRole("heading", { name: "Task 1 · Helping a new colleague" })
    .waitFor();
  await page
    .locator("textarea")
    .fill("Dear Alex, the buses in my district run every fifteen minutes.");
  await action("part:1").click();
  await page
    .locator("textarea")
    .fill("Flexible working hours can make travel easier for employees.");
  await action("part:0").click();
  assert.match(await page.locator("textarea").inputValue(), /Dear Alex/);
  await action("home").click();
  await action("round:0").click();
  await action("begin:0:speaking").click();
  await action("record").click();
  await page.waitForFunction(() =>
    document.querySelector("[data-notice]")?.textContent.includes("正在录音"),
  );
  await page.waitForTimeout(500);
  await action("record").click();
  await action("replay").click();
  await page.waitForFunction(() =>
    document.querySelector("[data-notice]")?.textContent.includes("正在回听"),
  );
  await action("home").click();
  await page.locator("[data-track]").selectOption("academic");
  await action("round:1").click();
  await action("begin:1:reading").click();
  await page
    .getByRole("heading", { name: "Listening to a moving river" })
    .waitFor();
  await page.locator('[data-answer="0"]').fill("six");
  await action("part:1").click();
  await action("home").click();
  await page.evaluate(async () => {
    const { getState, saveAttempt } = await import("/sync.js");
    const key = "mock:2:academic:reading";
    saveAttempt(key, { ...getState().attempts[key], deadline: Date.now() - 1 });
  });
  await action("begin:1:reading").click();
  await page.getByText("客观题答对 1 / 40。逐题核对依据。").waitFor();
  assert.equal(
    await page.locator("[data-notice]").textContent(),
    "时间已到，本场作答已保存。",
  );

  await action("home").click();
  await action("round:2").click();
  await page.getByRole("heading", { name: "第 3 轮模拟" }).waitFor();
  assert.equal(await action("round:2").getAttribute("aria-pressed"), "true");
  await action("begin:2:listening").click();
  const recordings = new Set();
  for (let part = 0; part < 4; part++) {
    await action("part:" + part).click();
    assert.equal(await page.locator("[data-answer]").count(), 10);
    const [audio] = await Promise.all([
      page.waitForResponse((r) => /\/audio\/[a-f0-9]+\.mp3$/.test(r.url()) && r.ok()),
      action("listen").click(),
    ]);
    recordings.add(audio.url());
    await page.waitForFunction(() => document.querySelector("[data-notice]")?.textContent.includes("正在播放"));
    if (part === 0) await page.getByRole("textbox", { name: "Question 1", exact: true }).fill("Fenwick");
    if (part === 1) {
      await page.getByRole("combobox", { name: "Question 11", exact: true }).selectOption("To point out a trace of a flood");
      await page.getByRole("combobox", { name: "Question 15", exact: true }).selectOption("Listen to an emergency message");
    }
    if (part === 2) await page.getByRole("combobox", { name: "Question 27", exact: true }).selectOption("Amir alone");
    if (part === 3) await page.getByRole("textbox", { name: "Question 40", exact: true }).fill("tiles");
  }
  assert.equal(recordings.size, 4);
  await action("submit").click();
  await action("confirm").click();
  await page.getByText("客观题答对 5 / 40。逐题核对依据。").waitFor();
  await page.getByText("查看听力原文", { exact: true }).click();
  await page.getByText(/you've reached the lettings desk/i).waitFor();
  await action("home").click();

  for (const [track, title] of [
    ["academic", "Designing a crate for the second journey"],
    ["general", "Taking part in the Larch Street clothes exchange"],
  ]) {
    await page.locator("[data-track]").selectOption(track);
    await action("begin:2:reading").click();
    await page.getByRole("heading", { name: title }).waitFor();
    await action("part:2").click();
    assert.equal(await page.locator("[data-answer]").count(), 14);
    await action("home").click();
  }
  await action("begin:2:writing").click();
  await page.getByRole("heading", { name: "Task 1 · Photographs for a club anniversary" }).waitFor();
  const letter = "Dear Ms Evans, I have two photographs from the opening of our clubhouse.";
  await page.locator("textarea").fill(letter);
  await action("part:1").click();
  await page.locator("textarea").fill("A day of paid volunteering can put a small local charity in touch with a trained accountant.");
  await action("home").click();
  await page.locator("[data-track]").selectOption("academic");
  await action("begin:2:writing").click();
  await page.getByRole("heading", { name: "Task 1 · Clothing collected in Coastbridge" }).waitFor();
  assert.equal(await page.locator("textarea").inputValue(), "");
  assert.equal(await page.locator(".mock-table table tr").count(), 4);
  await action("home").click();
  await page.locator("[data-track]").selectOption("general");
  await action("begin:2:writing").click();
  await action("part:0").click();
  assert.equal(await page.locator("textarea").inputValue(), letter);
  await action("submit").click();
  await action("confirm").click();
  await page.getByRole("heading", { name: "改稿时核对" }).waitFor();
  await page.getByText(letter, { exact: true }).waitFor();
  await action("home").click();

  await action("begin:2:speaking").click();
  await action("part:1").click();
  await page.getByText("Would you like to keep an object like that yourself?", { exact: false }).waitFor();
  await action("prepare").click();
  await page.getByText(/准备结束时间/).waitFor();
  await page.locator("textarea").fill("My grandfather keeps a pocket watch in the drawer by his chair.");
  await action("submit").click();
  await action("confirm").click();
  for (let part = 0; part < 3; part++) {
    await action("part:" + part).click();
    await page.getByRole("heading", { name: "本部分自检" }).waitFor();
    assert.equal(await page.locator(".mock-material ul li").count(), 2);
  }
}
