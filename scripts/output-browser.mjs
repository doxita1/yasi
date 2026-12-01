import assert from "node:assert/strict";
import { workedExamples } from "../public/output-examples.js";

export async function verifyOutputLabFlow(page, base) {
  const b = (id) => page.locator('[data-ol="' + id + '"]').first();
  await page.goto(base + "/#/writing/11/week-11-chart");
  await page.getByRole("button", { name: "原始数据表", exact: true }).click();
  assert.match(await page.getByRole("table").innerText(), /Enquiries/);
  await b("timer").click();
  assert.match(await page.locator("[data-ol-clock]").innerText(), /写作/);
  const work = workedExamples.chart.paras.map((p) => p[0]).join("\n\n");
  await page.locator("#ol-editor").fill(work);
  await page.locator("#ol-goal").fill("核对单位并补充数据对比");
  await b("second").first().click();
  assert.equal(await page.locator("#ol-editor").inputValue(), work);
  const updated = work + " The gap deserves a comparison across both decades.";
  await page.locator("#ol-editor").fill(updated);
  await page.locator("[data-ol-criterion]").first().check();
  await b("finish").click();
  assert.match(await page.locator("[data-ol-status]").innerText(), /已保存/);
  const entry = await page.evaluate(async () => {
    const s = await import("/sync.js");
    await s.flushSync();
    return s.getState().attempts["lab:writing:11:week-11-chart"];
  });
  assert.equal(entry.completed, true);
  assert.equal(entry.labRoute, "writing/11/week-11-chart");
  assert.equal(entry.labArea, "writing");
  await page.goto(base + "/#/writing/11/week-11-chart");
  assert.equal(await page.locator("#ol-editor").inputValue(), updated);
  await page.locator("[data-ol-topic]").selectOption("week-11-essay");
  assert.equal(await page.locator("#ol-editor").inputValue(), "");
  await page.locator("[data-ol-track]").selectOption("general");
  assert.match(await page.locator(".ol-question").innerText(), /colleague/);
  await page.goto(base + "/#/writing/0/a-map-market");
  const mapCells = page.locator(".ol-site-plan svg [data-map-cell]");
  await mapCells.first().waitFor();
  assert.equal(await mapCells.count(), 18);
  assert.match(await page.locator(".ol-map").innerText(), /2028 proposal only/);
  const filter = page.locator("[data-ol-filter]"),
    topics = page.locator("[data-ol-topic]"),
    support = page.locator("[data-ol-support]"),
    bands = page.locator("[data-ol-bands]");
  assert.equal(await topics.locator("option").count(), 38);
  await filter.selectOption("map");
  assert.equal(await topics.locator("option").count(), 2);
  await topics.selectOption("a-map-harbour");
  assert.equal(await mapCells.count(), 18);
  await filter.selectOption("chart");
  assert.equal(await topics.locator("option").count(), 8);
  await topics.selectOption("a-process-desalination");
  await page.locator(".ol-flow details summary").click();
  assert.equal(await page.locator(".ol-process li").count(), 7);
  assert.match(await page.locator(".ol-process").innerText(), /从第 4 步分出/);
  await topics.selectOption("a-freight-mix");
  await page.getByRole("button", { name: "原始数据表", exact: true }).click();
  assert.equal(await page.getByRole("table").count(), 2);
  await filter.selectOption("letter");
  assert.equal(await topics.locator("option").count(), 8);
  await filter.selectOption("essay");
  assert.equal(await topics.locator("option").count(), 20);
  await topics.selectOption("e-ai-drafting");
  assert.equal(await support.getAttribute("open"), null);
  await support.locator("summary").click();
  assert.match(await support.innerText(), /exercise independent judgement/);
  assert.equal(await bands.getAttribute("open"), null);
  await bands.locator("summary").click();
  assert.equal(await bands.locator("input").count(), 12);
  await bands.locator('[data-ol-band="first-7-TR"]').check();
  await page.locator("#ol-editor").fill("Students need a chance to form an independent judgement.");
  await b("second").click();
  await bands.locator("summary").click();
  assert.equal(await bands.locator('[data-ol-band="second-7-TR"]').isChecked(), false);
  await bands.locator('[data-ol-band="second-8-CC"]').check();
  await topics.selectOption("e-rental-housing");
  await topics.selectOption("e-ai-drafting");
  await page.reload();
  await bands.locator("summary").click();
  assert(await bands.locator('[data-ol-band="second-8-CC"]').isChecked());
  assert.match(await page.locator("#ol-editor").inputValue(), /independent judgement/);
  await page.goto(base + "/#/speaking/0/s-quiet-place");
  await page.getByRole("heading", { name: "可以安静坐一会儿的地方" }).waitFor();
  assert.equal(await topics.locator("option").count(), 36);
  await filter.selectOption("地点");
  assert.equal(await topics.inputValue(), "s-quiet-place");
  assert((await topics.locator("option").count()) < 36);
  await support.locator("summary").click();
  assert.match(await support.innerText(), /a bit of peace and quiet/);
  await b("part:2").click();
  assert.match(await page.locator("#ol-outline-hint").innerText(), /关键词/);
  await page.locator("#ol-notes").fill("greenhouse — wall — buses");
  await bands.locator("summary").click();
  await bands.locator('[data-ol-band="speech-2-7-P"]').check();
  await b("part:3").click();
  await b("part:2").click();
  assert.equal(await page.locator("#ol-notes").inputValue(), "greenhouse — wall — buses");
  await bands.locator("summary").click();
  assert(await bands.locator('[data-ol-band="speech-2-7-P"]').isChecked());
  await page.goto(base + "/#/speaking/19/s-transfer");
  await page.locator('[data-ol-topic] option[value="s-transfer"]:checked').waitFor({ state: "attached" });
  await page
    .locator("#ol-transcript")
    .fill("I learn by trying a new situation.");
  await b("part:2").click();
  await b("prep").click();
  assert.match(await page.locator("[data-ol-clock]").innerText(), /准备/);
  await b("record").click();
  await page.waitForFunction(() =>
    document
      .querySelector("[data-ol-status]")
      ?.textContent.includes("正在录音"),
  );
  assert.match(await page.locator("[data-ol-clock]").innerText(), /陈述/);
  await page.waitForTimeout(500);
  await b("record").click();
  await page.locator('[data-ol^="replay:"]').click();
  await page.waitForFunction(() =>
    document.querySelector("[data-ol-status]")?.textContent.includes("回听"),
  );
  await b("part:3").click();
  assert.equal(await page.locator(".ol-panel ol li").count(), 0);
  await b("surprise").click();
  await b("surprise").click();
  const shown = await page.locator(".ol-panel ol li").allTextContents();
  assert.equal(new Set(shown).size, 2);
  const answer =
    "Remembering the route is different from deciding what to do when the layout changes.";
  await page.locator("#ol-transcript").fill(answer);
  let payload;
  await page.route("**/api/coach", async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({
      json: {
        text: "Your answer distinguishes memory from adaptation. Explain one changed decision.",
        provider: "fixture",
        model: "test-model",
      },
    });
  });
  await b("ai").click();
  await page.getByText(/Your answer distinguishes/).waitFor();
  assert.equal(payload.input, answer);
  assert.equal(payload.task, "speaking");
  assert(
    payload.context.includes(shown[0]) &&
      payload.context.includes("发音无法由转写评定"),
  );
  await page.unroute("**/api/coach");
  await page.locator("[data-ol-criterion]").first().check();
  await b("finish").click();
  assert.match(await page.locator("[data-ol-status]").innerText(), /已保存/);
}
