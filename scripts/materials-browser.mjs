import assert from "node:assert/strict";
import { materialCategories, units } from "../public/material-lessons.js";
import { dayPlan } from "../public/exam-desk.js";
import { applyAppearance, checkThemeLayouts, wave23Shot } from "./wave23-review.mjs";

const routeFor = (u) => "materials/" + u.id;
const planDay = (unit) =>
  Array.from({ length: 156 }, (_, i) => i + 1).find(
    (n) => dayPlan(n).route === routeFor(unit),
  );
async function flush(page) {
  assert.equal(
    await page.evaluate(
      async () => await (await import("/sync.js")).flushSync(),
    ),
    true,
  );
}
async function navigate(page, base, route) {
  await page.goto(base + "/#/" + route);
  await page.waitForFunction(
    (route) =>
      document.querySelector("#main")?.dataset.route === route &&
      !!document.querySelector("#main h1"),
    route,
  );
}

async function checkCatalogue(page) {
  const cards = page.locator("a.paperCard");
  for (const category of [...materialCategories, "全部"]) {
    const button = page.getByRole("button", { name: category, exact: true });
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    const visible = category === "全部" ? units : units.filter((u) => u.category === category);
    assert.deepEqual(
      await cards.evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
      visible.map((u) => "#/" + routeFor(u)),
    );
  }
  const guides = page.locator(".sourceItem");
  assert.equal(await guides.count(), 7);
  const guideRoutes = new Set();
  for (const guide of await guides.all()) {
    await guide.locator("summary").click();
    assert.deepEqual(await guide.locator("dt").allTextContents(), ["核心方法与重点", "站内推荐练法"]);
    const links = guide.getByRole("link");
    assert.ok(await links.count());
    for (const link of await links.all()) guideRoutes.add(await link.getAttribute("href"));
  }
  for (const path of ["words", "dictation", "listening", "reading", "accuracy", "writing", "speaking", "mocks", "pastpapers"]) {
    assert.ok(guideRoutes.has("#/" + path), path);
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const level = "雅思 7.0+ 冲刺";
  await page.locator("[data-material-level]").selectOption(level);
  assert.equal(await cards.count(), units.filter(u => u.level === level).length);
  const selected = units.find(u => u.level === level);
  await page.locator("[data-material-search]").fill(selected.name);
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.first().getAttribute("href"), "#/" + routeFor(selected));
  assert.match(await page.locator("[data-material-count]").innerText(), /1/);
  await page.locator("[data-material-search]").fill("no-such-workshop-zzz");
  assert.equal(await cards.count(), 0);
}

export async function verifyMaterialsFlow(p, base) {
  await verifyWorkshop(p, base, "rates");
  await verifyWorkshop(p, base, "corpus-spelling");
  const ctx = await p.context().browser().newContext({ viewport: { width: 1440, height: 960 } });
  try {
    const page = await ctx.newPage();
    await navigate(page, base, "materials");
    await checkThemeLayouts(page);
    await applyAppearance(page, { theme: "paper" });
    await wave23Shot(page, "materials-catalog-paper.png", true);
    for (const u of units) {
      await navigate(page, base, routeFor(u));
      assert.equal(await page.locator(".materialPassage").textContent(), u.text);
      assert.equal(await page.locator(".numberGrid [data-jump]").count(), 4);
      assert.equal(await page.locator(".matVocabList button").count(), u.vocabCards.length);
    }
    const u = units.find(u => u.id === "reading-tfng-traps");
    await navigate(page, base, routeFor(u));
    await checkThemeLayouts(page);
    await applyAppearance(page, { theme: "oxford" });
    const answer = u.tasks[0][1].split("|")[0];
    await page.getByRole("radio", { name: answer, exact: true }).check();
    await page.locator('[data-act="check"]').click();
    assert.equal((await page.locator(".matEvidence").textContent()).toLowerCase(), u.evidence[0].toLowerCase());
    await wave23Shot(page, "materials-room-oxford.png", true);
    await page.getByRole("button", { name: /下一题/ }).click();
    assert.equal(await page.locator(".materialPrompt").innerText(), u.tasks[1][0]);
    const draft = "The conclusion only applies to the surveyed group.";
    await page.locator("[data-material-draft]").fill(draft);
    assert.match(await page.locator("[data-material-word-count]").innerText(), /已写 8 词/);
    await page.locator("[data-rubric]").first().check();
    await page.locator('[data-act="coach"]').click();
    await page.locator("[data-coach-input]").waitFor();
    assert.equal(await page.locator("[data-coach-input]").inputValue(), draft);
    await navigate(page, base, routeFor(u));
    assert.ok(await page.locator("[data-rubric]").first().isChecked());
    await navigate(page, base, "materials");
    await page.locator("[data-material-status]").selectOption("进行中");
    assert.ok(await page.locator('a.matCard[href="#/materials/reading-tfng-traps"]').count());
    await page.locator("[data-material-status]").selectOption("已完成");
    assert.equal(await page.locator('a.matCard[href="#/materials/reading-tfng-traps"]').count(), 0);
  } finally {
    await ctx.close();
  }
}

async function verifyWorkshop(p, base, preferredId) {
  const origin = new URL(base);
  assert.ok(
    ["127.0.0.1", "localhost"].includes(origin.hostname),
    "Use an isolated local preview",
  );
  // Keep the caller's cookies, page and test progress independent of the workshop.
  const browser = p.context().browser();
  const desk = await browser.newContext(),
    phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    let owner, unit;
    for (const name of ["b", "a"]) {
      const response = await fetch(origin.origin + "/api/state", {
        headers: { cookie: "yasi-preview=" + name },
      });
      assert.ok(response.ok);
      const { progress } = await response.json();
      const candidates = [
        units.find((u) => u.id === preferredId),
        ...units.filter((u) => u.id !== preferredId),
      ];
      unit = candidates.find(
        (u) =>
          planDay(u) !== undefined &&
          !Object.hasOwn(progress, "attempt.material:" + u.id) &&
          !Object.hasOwn(progress, "attempt.examday:" + planDay(u)),
      );
      if (unit) {
        owner = name;
        break;
      }
    }
    assert.ok(
      owner,
      "No untouched material/day in this QA database. Start a fresh local preview.",
    );
    const url = origin.origin,
      unitRoute = routeFor(unit),
      day = planDay(unit),
      dayRoute = "day/" + day;
    const other = owner === "a" ? "b" : "a";
    async function otherDraft() {
      const response = await fetch(url + "/api/state", {
        headers: { cookie: "yasi-preview=" + other },
      });
      assert.ok(response.ok);
      return (
        (await response.json()).drafts["material:" + unit.id + ":rewrite"] ||
        null
      );
    }
    const initialOtherDraft = await otherDraft();
    for (const ctx of [desk, phone]) {
      await ctx.addCookies([{ url, name: "yasi-preview", value: owner }]);
      await ctx.route("**/*", (r) =>
        r
          .request()
          .url()
          .startsWith(url + "/")
          ? r.continue()
          : r.abort(),
      );
    }
    const page = await desk.newPage(),
      mobile = await phone.newPage();
    const errors = [];
    for (const pg of [page, mobile])
      pg.on("pageerror", (e) => errors.push(e.message));
    const drafts = (pg) => pg.locator("[data-material-draft]");
    const act = (pg, id) => pg.locator('[data-act="' + id + '"]').first();
    const scratch =
      "This is my private working draft before checking the evidence.";
    const final =
      unit.id === "rates"
        ? "Cycling lost four percentage points even though eighteen more apprentices used bicycles."
        : unit.model +
          " This result depends on the precise scope of the claim.";
    await navigate(page, url, "materials");
    assert.equal(await page.locator(".paperCard").count(), units.length);
    if (preferredId === "corpus-spelling") {
      await navigate(mobile, url, "materials");
      await checkCatalogue(mobile);
    }
    await page.locator('a.paperCard[href="#/' + unitRoute + '"]').click();
    await page.getByRole("heading", { name: unit.name, exact: true }).waitFor();
    assert.equal(
      await page.locator(".materialPassage").textContent(),
      unit.text,
    );
    assert.equal(await page.getByText(unit.model, { exact: true }).count(), 0);
    await act(page, "check").click();
    assert.match(await act(page, "check").innerText(), /先作答/);
    await drafts(page).fill(scratch);
    await act(page, "finish").click();
    assert.match(await page.locator("[data-msg]").innerText(), /先核对/);
    await flush(page);
    await navigate(mobile, url, unitRoute);
    await mobile.waitForFunction(text => document.querySelector("[data-material-draft]")?.value === text, scratch);
    assert.equal(await drafts(mobile).inputValue(), scratch);
    await navigate(page, url, dayRoute);
    const dailyLink = page.locator('a.btn[href="#/' + unitRoute + '"]');
    await dailyLink.waitFor();
    await dailyLink.click();
    await drafts(page).waitFor();

    const wrong = unit.tasks.findIndex((t) => !!t[3]);
    for (const [
      i,
      [prompt, accepted, reason, options],
    ] of unit.tasks.entries()) {
      await page.locator('[data-jump="' + i + '"]').click();
      assert.equal(await page.locator(".materialPrompt").innerText(), prompt);
      const answers = accepted.split("|");
      if (options) {
        const value =
          i === wrong
            ? options.split("|").find((v) => !answers.includes(v))
            : answers[0];
        const radio = page.getByRole("radio", { name: value, exact: true });
        await radio.check();
        assert.equal(await radio.isChecked(), true);
        if (i === wrong) {
          await page.locator('[data-jump="' + ((i + 1) % 4) + '"]').click();
          await page.locator('[data-jump="' + i + '"]').click();
          assert.equal(
            await radio.isChecked(),
            true,
            "An unchecked submission must preserve the chosen radio after navigating",
          );
        }
      } else {
        const value = i === 3 ? answers.at(-1) : answers[0];
        await page.locator("[data-material-answer]").fill(value.toUpperCase());
      }
      if (!options) await page.locator("[data-material-answer]").press("Enter");
      else await act(page, "check").click();
      assert.equal((await page.locator(".matEvidence").textContent()).toLowerCase(), unit.evidence[i].toLowerCase());
      assert.equal(await page.locator(".materialPassage").textContent(), unit.text);
      const feedback = page.locator(".readSplit .readFeedback");
      assert.ok((await feedback.innerText()).includes(reason));
      assert.match(
        await feedback.locator("b").innerText(),
        i === wrong ? /需要订正/ : /答对/,
      );
      assert.equal(await act(page, "check").count(), 0);
    }
    assert.equal(await page.locator(".numberGrid .answered").count(), 4);
    const card = page.locator(".matVocabList button").first();
    await card.click();
    assert.match(await card.innerText(), /已收藏/);
    assert.ok(await page.evaluate(async term =>
      Object.values((await import("/sync.js")).getState().review).some(entry => entry.word === term), unit.vocabCards[0].term));
    assert.equal(await page.getByText(unit.model, { exact: true }).count(), 0);
    for (const insufficient of ["one two three", "... ... ... ... ... ..."]) {
      await drafts(page).fill(insufficient);
      await act(page, "finish").click();
      assert.equal(
        await page.getByText(unit.model, { exact: true }).count(),
        0,
      );
      assert.match(await page.locator("[data-msg]").innerText(), /至少\s*6/);
    }
    await drafts(page).fill(final);
    await act(page, "finish").click();
    await page.getByText(unit.model, { exact: true }).waitFor();
    assert.match(
      await page.locator(".taskCard .readFeedback").innerText(),
      /3\s*\/\s*4/,
    );
    await flush(page);
    await navigate(page, url, "mistakes");
    const errorCard = page
      .locator("section.panel")
      .filter({ hasText: unit.tasks[wrong][0] });
    await errorCard.getByRole("link", { name: /回到原题/ }).click();
    assert.equal(
      await page.locator(".materialPrompt").innerText(),
      unit.tasks[wrong][0],
    );
    assert.match(
      await page.locator(".readSplit .readFeedback").innerText(),
      /需要订正/,
    );
    await navigate(page, url, dayRoute);
    await page.getByRole("link", { name: /重看已交专项/ }).waitFor();
    await page
      .locator("[data-plan]")
      .fill(
        "I checked the scope of the evidence before interpreting the change.",
      );
    await page.locator("[data-done]").click();
    assert.match(
      await page.locator("[data-message]").innerText(),
      /专项与复盘均已完成/,
    );
    await flush(page);
    await mobile.goto(url + "/#/" + unitRoute);
    await mobile.reload();
    assert.equal(await drafts(mobile).inputValue(), final);
    assert.match(
      await mobile.locator(".taskCard .readFeedback").innerText(),
      /3\s*\/\s*4/,
    );
    assert.deepEqual(await otherDraft(), initialOtherDraft);
    await navigate(page, url, "report");
    const entry = page.locator('#main a[href="#/' + unitRoute + '"]').filter({ hasText: unit.name });
    assert.match(await entry.first().innerText(), /3\s*\/\s*4/);
    assert.deepEqual(errors, []);
    console.log(
      "PASS · " + unit.id + " workshop, linked study day, radio recall, correction, synced rewrite and report",
    );
  } finally {
    await Promise.all([desk.close(), phone.close()]);
  }
}
