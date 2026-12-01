import { fixture } from '../server/test-fixture.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeSentence,
  analyzeWriting,
  conversationTurn,
  diagnoseLearning,
  scenes,
  sentenceExamples,
} from "../public/ai-coach-engine.js";
import {
  parseCoachResponse,
  renderAIResponse,
  renderFeedback,
} from "../public/ai-response.js";
import { handleApi } from "../server/api.js";
import { coachPresets, presetMaterial, presetTemplate } from "../public/coach-presets.js";

test("each scenario starts in its intended mode and submits only the learner's completed fields", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(coachPresets).map(([id, p]) => [id, p.mode])), {
    "task2-plan": "polish", "task1-trends": "polish", "reading-syntax": "sentence",
    "speaking-story": "conversation", "writing-upgrade": "polish", "mistake-review": "diagnose",
  });
  for (const preset of Object.values(coachPresets)) {
    const template = presetTemplate(preset);
    assert.ok(template.includes(preset.request));
    assert.deepEqual(presetMaterial(preset, template), [], preset.title);
    for (const [label, hint] of preset.fields) {
      const material = "A learner's first line.\n这是我补充的第二句。";
      const draft = template.replace("【" + hint + "】", material);
      assert.deepEqual(presetMaterial(preset, draft), [{ label, text: material }], preset.title + " " + label);
    }
    assert.deepEqual(presetMaterial(preset, "I replaced the whole draft."), [{ label: "", text: "I replaced the whole draft." }]);
  }
});

test("six close readings and free-input structural analysis keep the learner's words", () => {
  assert.equal(sentenceExamples.length, 6);
  for (const sample of sentenceExamples) {
    const report = analyzeSentence(sample.text);
    assert.equal(report.sections[0].quote, sample.core);
    assert.equal(report.sections.at(-1).quote, sample.rewrite);
  }
  const result = analyzeSentence(
    "Although the library was busy, attendance remained stable.",
  );
  assert.equal(result.count, 8);
  assert.equal(result.sections[0].quote, "Attendance remained stable.");
  assert.match(result.sections[1].text, /Although/);
  assert.match(result.sections[2].text, /stable|attendance/i);
  assert.match(
    result.sections[3].quote,
    /^Attendance remained stable, although/i,
  );
});

test("moving a reason clause keeps the complete original relative modifier", () => {
  const text =
    "The survey, which lasted a year, ended early because the funding ran out.";
  const result = analyzeSentence(text);
  assert.equal(result.sections[0].quote, "The survey ended early.");
  assert.equal(
    result.sections.at(-1).quote,
    "Because the funding ran out, the survey, which lasted a year, ended early.",
  );
});

test("chart decimals stay in their original sentence, and close reading covers every sentence", () => {
  const text = "Although spending rose by 3.5%, attendance fell.";
  const single = analyzeSentence(text);
  assert.equal(single.sections[0].quote, "Attendance fell.");
  assert.equal(
    single.sections.at(-1).quote,
    "Attendance fell, although spending rose by 3.5%.",
  );
  const passage = analyzeSentence(text + " Revenue remained stable.");
  assert.equal(passage.sections.length, 8);
  assert.equal(passage.sections[4].quote, "Revenue remained stable.");
});

test("writing feedback ties four bounded indicators and edits to the submitted genre and wording", () => {
  const email = analyzeWriting(
    "We discussed about the deadline. However, I look forward to hear your update.",
    "email",
  );
  assert.deepEqual(
    email.scores.map((s) => s.label),
    ["任务完成", "连贯衔接", "词汇表达", "语法准确"],
  );
  assert.ok(email.scores.every((s) => s.value >= 0 && s.value <= 100));
  assert.equal(email.rewrites[0].after, "We discussed the deadline.");
  assert.equal(
    email.rewrites[1].after,
    "However, I look forward to hearing your update.",
  );
  assert.equal(email.phrases[0].term, "confirm the deadline");
  assert.deepEqual(email.links, ["however"]);
  const essay = analyzeWriting("The evidence indicates a significant impact.");
  assert.ok(essay.academicCount >= 3);
  assert.equal(
    essay.rewrites[0].before,
    "The evidence indicates a significant impact.",
  );
  assert.notEqual(essay.phrases[0].term, email.phrases[0].term);
});

test("email feedback recognizes a concrete meeting request and excludes salutation and signature from the body", () => {
  const request = "Could we discuss the revised timetable on Thursday? Please bring the latest draft.";
  const email = analyzeWriting("Dear Alex,\n\n" + request + "\n\nBest wishes,\nSam", "email");
  assert.equal(email.count, 13);
  assert.match(email.sections[0].text, /13 词 · 2 句 · 1 段/);
  assert.equal(email.scores[0].value, 100);
});

test("a scene follows up on the learner's own detail and advances on later turns", () => {
  assert.equal(scenes.length, 6);
  const input = "Could you explain the deposit?";
  const first = conversationTurn(3, input);
  assert.match(first.reply, /deposit/);
  const next = conversationTurn(3, input, [first]);
  assert.notEqual(first.reply, next.reply);
  assert.ok(first.hint && next.hint);
});

test("prescriptions distinguish scored answers, completed work, actual errors and saved phrases", () => {
  const empty = diagnoseLearning({});
  assert.match(empty.sections[1].title, /起点/);
  const record = diagnoseLearning(
    {
      attempts: {
        r1: {
          labArea: "reading",
          labRoute: "reading/set",
          graded: 4,
          correct: 2,
          completed: true,
          elapsedSeconds: 180,
        },
        g1: {
          day: 1,
          blockId: "grammar",
          answers: { 0: { submitted: true, correct: false } },
        },
      },
      review: {
        wrong: { labRoute: "reading/set", category: "reading", labQuestion: 1 },
        saved: {
          word: "could you confirm",
          blockId: "vocab",
          due: "2099-01-01",
        },
      },
    },
    Date.parse("2026-01-01"),
  );
  assert.equal(record.summary.graded, 5);
  assert.equal(record.summary.correct, 2);
  assert.equal(record.summary.completed, 1);
  assert.equal(record.summary.minutes, 3);
  assert.equal(record.summary.mistakeTotal, 1);
  assert.equal(record.summary.due, 1);
  assert.deepEqual(
    record.routes.map((r) => r.href),
    ["#/reading", "#/quickreview", "#/mistakes"],
  );
  assert.doesNotMatch(JSON.stringify(record.summary), /could you confirm/);
});

test("a bookmark or corrected word with a retained source route is due without being an open mistake", () => {
  const state = {
    attempts: {
      "accuracy:4": {
        labRoute: "accuracy/5",
        checked: true,
        correct: true,
        labArea: "grammar",
      },
    },
    review: {
      bookmark: {
        blockId: "vocab",
        labRoute: "lexis/1",
        word: "research",
        due: "2025-01-01",
      },
      corrected: {
        blockId: "vocab",
        labRoute: "words/card/w-access",
        corePractice: { open: [], misses: 1 },
        due: "2099-01-01",
      },
      "accuracy-4": { labRoute: "accuracy/5", due: "2099-01-01" },
    },
  };
  const report = diagnoseLearning(state, Date.parse("2026-01-01"));
  assert.equal(report.summary.mistakeTotal, 0);
  assert.equal(report.summary.due, 1);
  assert.equal(report.routes[0].href, "#/quickreview");
});

test("AI cards escape quoted, structured and Markdown text and handle absent fields", () => {
  const html = renderAIResponse("## 改写\n> <b>sample</b>\n- **Review**");
  assert.match(html, /<h3>改写<\/h3>/);
  assert.match(html, /<blockquote>&lt;b&gt;sample&lt;\/b&gt;<\/blockquote>/);
  assert.match(html, /<li><strong>Review<\/strong><\/li>/);
  const reply = {
    scores: [{ label: "语法", value: 110, reason: "<b>" }],
    sections: [null],
    rewrites: [{ before: "a", after: "b", reason: "edit" }],
  };
  const parsed = parseCoachResponse(
    "\x60\x60\x60json\n" + JSON.stringify(reply) + "\n\x60\x60\x60",
  );
  assert.equal(parsed.scores[0].value, 100);
  assert.equal(parsed.sections.length, 0);
  assert.match(renderFeedback(parsed), /&lt;b&gt;/);
  assert.equal(parseCoachResponse('{"other":1}'), null);
});

test("the /api/ai alias recognizes only supported modes with the same account, origin and input checks", async () => {
  const db = fixture().env.DB;
  async function request(task, input = "demo", headers = {}) {
    const response = await handleApi(
      new Request("https://studio.example/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "oai-authenticated-user-id": "alice",
          ...headers,
        },
        body: JSON.stringify({ task, input, provider: "openai" }),
      }),
      { DB: db },
    );
    return [response.status, (await response.json()).error];
  }
  for (const mode of ["sentence", "polish", "diagnose", "conversation"])
    assert.deepEqual(await request(mode), [409, "provider_not_configured"]);
  assert.deepEqual(await request("unsupported"), [400, "unknown_task"]);
  assert.deepEqual(await request("polish", ""), [400, "invalid_input"]);
  assert.equal(
    (
      await request("diagnose", "summary", { Origin: "https://other.example" })
    )[0],
    403,
  );
  assert.deepEqual(
    await request("sentence", "demo", { "X-Yasi-Account": "bob" }),
    [409, "account_changed"],
  );
});
