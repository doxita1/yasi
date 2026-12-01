import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { readingSets } from "../public/reading-lab.js";
import { unknownWords } from "./real-exam-text-quality.mjs";

const root = fileURLToPath(new URL("../public/", import.meta.url));
const forbidden = /[Ee]:[\\/]+yasi\b|01\.雅思|02\.雅思|05\.剑雅|07\.书籍\+资料|本机预览|本地合成|本地扫描版|12\s*讲视频|11\s*个视频单元/gu;

test("learner pages and public catalog assets never expose offline study folders or developer copy", async () => {
  const violations = [];
  const files = await readdir(root, { recursive: true, withFileTypes: true });
  for (const file of files) {
    if (!file.isFile() || !/\.(?:[cm]?js|html?|css|json|webmanifest|md|svg|txt|csv)$/i.test(file.name)) continue;
    const name = path.relative(root, path.join(file.parentPath, file.name));
    if (name === "admin.js") continue;
    const source = await readFile(path.join(root, name), "utf8");
    for (const match of source.matchAll(forbidden)) {
      // Only the loopback AI connectivity diagnostics describe the preview host.
      if (name === "ai-response.js" && match[0] === "本机预览") continue;
      violations.push(name + " — " + match[0]);
      break;
    }
  }
  assert.deepEqual(violations, []);
});

test("English learner copy in every reading passage and question is spellchecked", () => {
  const namesAndTerms = new Set([
    "Adichie", "Chimamanda", "Fei", "Fide", "Fide's", "Foer", "ImageNet", "Jamieson", "Johan",
    "McGonigal", "Ngozi", "Nia", "Ranehill", "Rockström", "Rockström's", "Sinek", "Sinek's",
    "TEDxVancouver", "Waldinger", "Waldinger's", "tobermorite",
    "Harbourside", "Mauritshuis", "Tollesbury", "harbourmaster", "harbourmaster's", "resuspension", "saltmarsh",
  ]);
  const issues = [];
  for (const set of readingSets) {
    const fields = [set.title, ...set.paragraphs.map(p => p.text)];
    for (const g of set.groups) {
      fields.push(g.title, g.instruction, ...(g.choices || []));
      for (const q of g.questions) fields.push(q.prompt, q.answer, ...(q.choices || []), ...(q.alternatives || []));
    }
    for (const field of fields) {
      for (const [word] of unknownWords(field)) {
        if (!namesAndTerms.has(word)) issues.push(set.id + " — " + word);
      }
    }
  }
  assert.deepEqual([...new Set(issues)], []);
});
