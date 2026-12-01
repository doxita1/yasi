import assert from "node:assert/strict";
import path from "node:path";
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { answerVariants, gradeExam, normalizeAnswer } from "../public/real-exams-grader.js";
import { displayFields, supplementFields, textIssues } from "./real-exam-text-quality.mjs";
import { verifyRenderedGroup, verifyGradedGroup } from "./real-exam-layout-quality.mjs";
import { verifyProductiveSource } from "./real-exam-productive-source.mjs";

const dirArg = process.argv.indexOf("--dir");
const root = dirArg >= 0 ? path.resolve(process.argv[dirArg + 1]) : fileURLToPath(new URL("../public/real-exams/", import.meta.url));
const keys = fileURLToPath(new URL("./real-exam-keys/", import.meta.url));
const json = file => JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const load = name => json(path.join(root, name));
function privateFile(option, name) {
  const arg = process.argv.indexOf(option);
  return arg < 0 ? fileURLToPath(new URL(name, import.meta.url)) : path.resolve(process.argv[arg + 1]);
}
const sources = json(privateFile("--sources", "./real-exam-sources.json"));
const reportPath = privateFile("--report", "./real-exam-quality-report.json");
const proof = name => JSON.parse(gunzipSync(readFileSync(new URL(name, import.meta.url))).toString());
const readingProofs = proof("./real-exam-reading-proofs.json.gz");
const reviewedCopy = proof("./real-exam-reviewed-copy.json.gz");
const signatures = json(fileURLToPath(new URL("./real-exam-proof-signatures.json", import.meta.url)));
const spellings = Object.assign({"essay-2019-08-17":["iPad"]}, ...["reading","question","reference","supplement","productive"].map(kind =>
  json(fileURLToPath(new URL(`./real-exam-${kind}-spellings.json`,import.meta.url)))));
const range = n => Array.from({length:n}, (_, i) => i + 1);
const badText = /[\u0000-\u0008\u000B-\u001F\u007F\uFFFD]|erosicm|\bJetter\b|If you score|Answer Keys?|examination conditions/i;
const damagedDisplay = value => /[{}~^\\\uFFFD]|[a-z][0-9][a-z]|[a-z][@_|][a-z]|\bo{4,}\b|\berosicm\b|\bJetter\b/i
  .test(value.replace(/\b[\w.%+-]+@[\w.-]+\.[a-z]{2,}\b/gi,""));
const overlap = (a,b) => a.some(v => b.includes(v));
const figures = new Set();
const brokenText = /[\u0000-\u0008\u000b-\u001f\u007f\ufffd\p{Script=Han}\p{Co}]|请作答上方原题中标为/u;

function english(value, label) {
  assert.ok(typeof value === "string" && /[a-z]{2}/i.test(value) && !brokenText.test(value), label);
}

function verifyGraphic(item, required) {
  assert.equal(typeof item.hasGraphic, "boolean", "Missing explicit graphic classification");
  if (required !== undefined) assert.equal(item.hasGraphic, required);
  const clips = item.graphicFigures || (item.graphicFigure ? [item.graphicFigure] : []);
  assert.equal(clips.length > 0, item.hasGraphic, "Artwork and classification disagree");
  if (!item.hasGraphic) return;
  assert.ok(["chart","map","diagram","flowchart","plan","table","process","graph"].includes(item.graphicKind), item.graphicKind);
  const originals = (item.figures || [item.figure]).filter(Boolean).map(p => p.replace(/^\/real-exams\//, ""));
  for (const clip of clips) {
    assert.ok(!originals.includes(clip.replace(/^\/real-exams\//, "")), "Artwork must be cropped to the visual");
    figure(clip);
  }
}

function verifySourceText(paper, kind, id) {
  const fields = [
    paper.groups.map(g => [g.id,g.sourcePages,g.instruction,g.text]),
    paper.questions.map(q => [q.number,q.sourcePage,q.prompt]),
    kind === "reading" ? paper.parts.map(p => [p.number,p.sourcePages,p.title,p.text]) : []
  ];
  verifySignature(fields,id);
}

function verifySignature(value, id) {
  const signature = createHash("sha256").update(JSON.stringify(value)).digest("hex");
  assert.equal(signature,signatures[id],id + " differs from the independent source-page transcription");
}
const sourcePageRows = pages => pages.map(p => [p.number,p.side || "",p.text]);

function safeRelative(value) {
  assert.equal(typeof value, "string");
  assert.ok(value.length && !/[:\\\x00]/.test(value) && value.split("/").every(s => s && s !== "." && s !== ".."), value);
}

function figure(file) {
  const rel = file.replace(/^\/real-exams\//, "");
  safeRelative(rel);
  if (!figures.has(rel)) {
    assert.match(rel, /^(?:supplements\/)?figures\/.+\.(?:png|webp|jpg)$/);
    assert.ok(existsSync(path.join(root,rel)), "Missing original figure " + rel);
    figures.add(rel);
  }
}

function verifyPaper(paper, kind, official) {
  const qs = paper.questions;
  assert.deepEqual(qs.map(q => q.number), range(40), "Numbering");
  assert.deepEqual(paper.parts.map(p => p.number), range(kind === "reading" ? 3 : 4), "Part numbering");
  assert.ok(official && official.answers.length === 40, "Missing independent printed-key transcription");
  for (const p of paper.parts) {
    p.figures?.forEach(figure);
    if (kind === "reading") assert.ok(p.text?.length > 500, "Missing selectable passage " + p.number);
    if (kind === "listening") {
      assert.ok(p.audioscript?.split(/\s+/).length > 220, "Missing transcript for part " + p.number);
      assert.ok(p.audioscriptPages?.length && p.audioscriptPages.every(n => Number.isInteger(n) && n > 0), "Missing transcript folios");
    }
  }
  const groupIds = new Set();
  const groupNumbers = [];
  for (const g of paper.groups) {
    assert.ok(!groupIds.has(g.id), "Duplicate group " + g.id);
    english(g.instruction, "Missing instructions for Q" + g.id);
    english(g.text, "Missing native text for Q" + g.id);
    assert.doesNotMatch(g.instruction, /\bD o the following/i, "Split word in the printed directions");
    assert.ok(!/^Questions?\s*[\d\s–—-]+$/i.test(g.instruction.trim()), "Bare question range for Q" + g.id);
    verifyGraphic(g);
    assert.ok(!damagedDisplay(g.instruction) && !damagedDisplay(g.text),"Damaged selectable text in group "+g.id);
    groupIds.add(g.id);
    const groupRows = qs.filter(q => q.group === g.id);
    verifyRenderedGroup(g, groupRows);
    verifyGradedGroup(g, groupRows);
    const instruction = g.instruction.replace(/[–—]/g,"-");
    const declared = /(?:correct|appropriate) letters?[, ]+([A-Z])\s*-\s*([A-Z])(?=\W|$)/.exec(instruction);
    const upper = instruction.toUpperCase();
    for (let n = g.first; n <= g.last; n++) {
      groupNumbers.push(n);
      const q = qs[n-1];
      assert.equal(q?.group,g.id);
      assert.equal(q.part,g.part);
      assert.ok(!damagedDisplay(q.prompt) && !/[\u0000-\u0008\u000b-\u001f]/.test(q.prompt),"Damaged question text: Q"+n);
      english(q.prompt, "Missing English question stem for Q" + n);
      assert.doesNotMatch(q.prompt, /^Example(?: Answer)?:/i, "Printed example attached to Q" + n);
      assert.ok(g.sourcePages.includes(q.sourcePage),"Numbered question outside its PDF group: "+n);
      assert.ok(["text-layer","printed-heading","page-ocr","page-image"].includes(q.numberEvidence),"Missing printed question witness: "+n);
      if (declared) {
        const start = declared[1].charCodeAt(0), end = declared[2].charCodeAt(0);
        assert.deepEqual(q.options,Array.from({length:end-start+1},(_,i)=>String.fromCharCode(start+i)),"Options conflict with printed response instruction: Q"+n);
      }
      if (/\bTRUE\b/.test(upper) && /\bFALSE\b/.test(upper) && upper.includes("NOT GIVEN")) assert.equal(q.type,"tfng");
      if (/\bYES\b/.test(upper) && /\bNO\b/.test(upper) && upper.includes("NOT GIVEN")) assert.equal(q.type,"ynng");
    }
    g.figures.forEach(figure);
  }
  assert.deepEqual(groupNumbers,range(40),"Question group coverage");
  const correct = {}, wrong = {}, groups = new Map();
  for (const q of qs) {
    const tag = "Q" + q.number + " " + q.answer;
    assert.ok(q.prompt.trim() && q.sourcePage > 0 && q.answerPage === paper.answerPage, tag);
    assert.ok(!badText.test(q.answer) && !/[\p{Script=Han}{}]/u.test(q.answer), tag);
    assert.equal(q.unorderedGroup ?? null,official.unordered[q.number] ?? null,tag);
    const variants = answerVariants(q.answer);
    assert.equal(q.answer,official.answers[q.number-1],tag);
    assert.deepEqual(variants.sort(),answerVariants(official.answers[q.number-1]).sort(),tag);
    assert.ok(variants.length && variants.every(v => v.length <= 120 && !/[()]/.test(v)), tag);
    if (q.type === "tfng" || q.type === "ynng") {
      const options = q.type === "tfng" ? ["TRUE","FALSE","NOT GIVEN"] : ["YES","NO","NOT GIVEN"];
      assert.ok(options.includes(q.answer), tag);
      assert.deepEqual(new Set(q.options),new Set(options), tag);
    } else if (q.type === "matching" || q.type === "choice") {
      assert.ok(q.options.length >= 2 && new Set(q.options).size === q.options.length,tag);
      const opts = q.options.map(normalizeAnswer);
      for (const v of variants) {
        const members = q.selectionCount ? v.split(/\s+/) : [v];
        assert.ok(members.length === (q.selectionCount || 1) && members.every(val => opts.includes(val)) && new Set(members).size === members.length,tag);
      }
    } else {
      assert.equal(q.type,"fill",tag);
      assert.ok(variants.every(v => v.length <= 110 && v.split(" ").length <= 16),tag);
      assert.ok(!/^(?:TRUE|FALSE|NOT GIVEN|YES|NO)$/.test(q.answer),tag);
    }
    correct[q.number] = variants[0];
    wrong[q.number] = "this answer is deliberately incorrect 00491";
    if (q.unorderedGroup) {
      if (!groups.has(q.unorderedGroup)) groups.set(q.unorderedGroup,[]);
      groups.get(q.unorderedGroup).push(q);
    }
    // Exercise *every* permitted spelling with the same public grader used by the UI.
    for (const variant of variants) {
      assert.equal(gradeExam([q],{[q.number]:"  " + variant.toUpperCase() + "  "}).score,1,tag);
    }
    if (q.options?.length && !q.selectionCount) {
      const distractor = q.options.find(option => !variants.includes(normalizeAnswer(option)));
      if (distractor) assert.equal(gradeExam([q],{[q.number]:distractor}).score,0,tag);
    }
  }
  assert.equal(gradeExam(qs,correct).score,40,"Official paper must score 40/40");
  assert.equal(gradeExam(qs,wrong).score,0,"Wrong paper must score 0/40");
  assert.equal(gradeExam(qs,{}).score,0,"Empty responses");
  for (const members of groups.values()) {
    assert.ok(members.length > 1);
    assert.equal(new Set(members.map(q => q.part)).size,1);
    const rotated = {...correct}, duplicate = {...correct};
    for (const [i,q] of members.entries()) {
      rotated[q.number] = correct[members[(i+1)%members.length].number];
      duplicate[q.number] = correct[members[0].number];
    }
    assert.equal(gradeExam(qs,rotated).score,40);
    const available = members.filter(q => overlap(answerVariants(q.answer),[duplicate[q.number]])).length;
    assert.equal(gradeExam(qs,duplicate).score,40-members.length+available);
  }
}

export function verifyRealExams() {
  figures.clear();
  const index = load("index.json"), results = [], books = new Set(), files = new Set();
  const bookNumbers = index.books.map(book => book.number);
  assert.deepEqual(bookNumbers,[...bookNumbers].sort((a,b) => b-a),"Cambridge catalog must list the newest books first");
  const archivedReading = {};
  const errors = [];
  const coverage = {papers:0, groups:0, questions:0, graphicGroups:0, writing:0, samples:0, speaking:0};
  const textCoverage = {fields:0, tokens:0, referencePapers:0, passages:0, scripts:0, renderedGroups:0};
  const audit = fields => {
    for (const [label, value] of fields) {
      textCoverage.fields++;
      textCoverage.tokens += value.match(/[\p{L}\d]+(?:[’'][\p{L}\d]+)*/gu)?.length || 0;
      if (label.endsWith("audioscript")) textCoverage.scripts++;
      errors.push(...textIssues(label,value,spellings));
    }
  };
  for (const b of index.books) {
    assert.match(b.id,/^cam\d+-[ag]$/);
    assert.ok(!books.has(b.id) && !files.has(b.shard));
    books.add(b.id); files.add(b.shard);
    safeRelative(b.shard);safeRelative(sources.books[b.id]);
    const shard = load(b.shard);
    verifyProductiveSource(shard);
    audit(displayFields(shard));
    assert.equal(shard.id,b.id);assert.equal(shard.sourcePath,undefined);
    assert.deepEqual(shard.tests.map(t => t.number),b.tests.map(t => t.number));
    assert.equal(new Set(shard.tests.map(t => t.number)).size,shard.tests.length);
    const counts = {book:b.id,tests:shard.tests.length,listening:0,reading:0,writing:0,speaking:0,checked:0};
    for (const [i,t] of shard.tests.entries()) {
      const entry = b.tests[i];
      const transcriptProof = reviewedCopy[`${b.id}/${t.number}`] || {};
      const scriptRows = t.listening?.parts.map(p => [p.number,p.audioscriptPages,p.audioscript]) ||
        Object.entries(t.audioscripts || {}).map(([number,script]) => [Number(number),script]);
      verifySignature(scriptRows,`${b.id} T${t.number} scripts`);
      for (const part of t.reading?.parts || []) {
        textCoverage.passages++;
        const label = `${b.id} T${t.number} P${part.number}`, canonical = readingProofs[label];
        if (canonical) {
          assert.deepEqual(part.sourcePages, canonical.pages, label + " physical pages");
          assert.equal(part.text, canonical.text, label + " differs from the reading transcription");
        }
      }
      for (const [number, script] of [...Object.entries(t.audioscripts || {}), ...(t.listening?.parts || []).map(p => [p.number,p.audioscript])]) {
        const expected = transcriptProof["listening/script/" + number];
        if (expected !== undefined) assert.equal(script, expected, `${b.id} T${t.number} listening transcript ${number}`);
      }
      assert.deepEqual(Object.keys(t.readOnly ?? {}).sort(),Object.keys(entry.readOnly ?? {}).sort());
      for (const [kind,original] of Object.entries(t.readOnly ?? {})) {
        textCoverage.referencePapers++;
        verifySignature(sourcePageRows(original.pages),`${b.id} T${t.number} ${kind} reference`);
        assert.ok(!t[kind] && original.reason && original.pages?.length, `${b.id} T${t.number} ${kind}: read-only original`);
        assert.equal(original.sourcePath,undefined);
        for (const page of original.pages) {
          assert.ok(Number.isInteger(page.number) && page.number > 0);
          english(page.text, `${b.id} T${t.number} ${kind} p${page.number}: missing archived text`);
          const reference = transcriptProof[`${kind}/leaf/${page.number}${page.side || ""}`];
          if (reference !== undefined) assert.equal(page.text,reference,`${b.id} T${t.number} ${kind} p${page.number} text/order differs from the reading copy`);
          if (kind === "reading") archivedReading[page.figure] = page.text;
          figure(page.figure);
        }
      }
      for (const [part,mp3] of Object.entries(entry.audio ?? {})) {
        const original = sources.audio[b.id][t.number][part];
        assert.match(part,/^[1-4]$/); safeRelative(original); assert.match(original,/\.mp3$/i);
        assert.equal(mp3.name, path.posix.basename(original));
        assert.ok(Number.isSafeInteger(mp3.size) && mp3.size > 0);
      }
      for (const [kind,field] of Object.entries({listening:"questions",reading:"questions",writing:"tasks",speaking:"parts"})) {
        const paper = t[kind], n = paper?.[field]?.length ?? 0;
        assert.equal(n,entry.counts[kind],`${b.id}/${t.number}/${kind} index`);
        if (!paper) continue;
        try {
          if (["listening","reading"].includes(kind)) {
            verifySourceText(paper,kind,`${b.id} T${t.number} ${kind}`);
            const sourceBook = paper.sourceBook ?? b.id;
            const ledger = json(path.join(keys,sourceBook+".json"));
            const firstPage = Math.min(...Object.keys(ledger.keys).map(Number));
            assert.equal(paper.answerPage, firstPage + 2*i + Number(kind === "reading"),"Printed test/key page linkage");
            verifyPaper(paper,kind,ledger.keys[paper.answerPage]);
            coverage.papers++;
            coverage.groups += paper.groups.length;
            coverage.questions += n;
            coverage.graphicGroups += paper.groups.filter(g => g.hasGraphic).length;
            counts.checked += n;
            counts[kind]++;
          } else {
            counts[kind] += n;
            const count = kind === "writing" ? 2 : paper.sourceFormat === "legacy" ? 1 : 3;
            assert.deepEqual(paper[field].map(item => item.number),range(count));
            for (const item of paper[field]) {
              english(item.prompt, "Missing original task text");
              assert.ok(item.sourcePages?.length);
              verifyGraphic(item, kind === "writing" && b.category === "A" && item.number === 1);
              coverage[kind]++;
              if (item.samplePages?.length) {
                english(item.sample, "Missing candidate or model answer");
                assert.ok(item.sample.trim().length > 200, "Incomplete candidate or model answer");
                if (item.comment) english(item.comment, "Unreadable examiner comment");
                coverage.samples++;
              }
              if (item.figure) figure(item.figure);
              item.sampleFigures?.forEach(figure);
            }
          }
        } catch (error) {
          errors.push(`${b.id} Test ${t.number} ${kind}: ${error.message}`);
        }
      }
    }
    results.push(counts);
  }
  assert.deepEqual(readdirSync(root).filter(f => /^cam.*\.json$/.test(f)).sort(),[...files].sort());
  assert.deepEqual(load("archive-reading-text.json"), archivedReading, "Stale archived reference-page transcription");
  const {essays} = load(index.essays.shard);
  assert.equal(essays.length,index.essays.count);
  assert.deepEqual(essays.map(e => e.id),index.essays.ids);
  assert.equal(new Set(essays.map(e => e.id)).size,essays.length);
  const byYear = {};
  audit(essays.map(e => [e.id,e.prompt]));
  for (const e of essays) {
    assert.ok(e.prompt.trim().length > 30 && e.topic && e.sourcePages.length && e.sourceHeading,e.id);
    assert.ok(!e.date || e.date.startsWith(e.year+"-"),e.id);
    safeRelative(sources.essays[e.year]);
    byYear[e.year] = (byYear[e.year] || 0) + 1;
  }
  assert.deepEqual(byYear,index.essays.years);
  for (const scan of sources.scans) {
    safeRelative(scan.sourcePath);scan.audioPaths.forEach(safeRelative);
    assert.ok(Number.isInteger(scan.textPages) && scan.pages >= scan.textPages);
  }
  if (index.supplements) {
    safeRelative(index.supplements.shard);
    const {papers} = load(index.supplements.shard);
    audit(supplementFields(papers));
    assert.equal(papers.length,index.supplements.count);
    assert.equal(new Set(papers.map(p=>p.id)).size,papers.length);
    for (const paper of papers) {
      safeRelative(sources.supplements[paper.id]);
      verifySignature(sourcePageRows([...paper.reading,...paper.writing]),paper.id);
      for (const pages of [paper.reading,paper.writing]) {
        assert.ok(pages.length && pages.every(p=>Number.isInteger(p.number) && p.number>0));
        assert.deepEqual(pages.map(p=>p.number),pages.map(p=>p.number).sort((a,b)=>a-b));
        pages.forEach(p => {
          english(p.text, paper.id + " p" + p.number + ": missing appendix text");
          figure(p.figure);
        });
      }
    }
  }
  if (errors.length) throw Error(errors.join("\n"));
  assert.deepEqual([coverage.papers, coverage.groups, coverage.questions, coverage.writing, coverage.samples, coverage.speaking],
    [182, 1434, 7280, 192, 176, 296], "Published paper and text coverage");
  textCoverage.renderedGroups = coverage.groups;
  assert.equal(textCoverage.referencePapers, 18, "Archived paper count");
  assert.equal(textCoverage.passages, 258, "Reading passage count");
  assert.equal(textCoverage.scripts, 416, "Scored and archived transcript count");
  return {results,coverage,textCoverage,essays:essays.length,figures:figures.size,scans:sources.scans.length};
}

if (path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const {results,...summary} = verifyRealExams();
  if (process.argv.includes("--record")) {
    const report=json(reportPath);
    report.verification={
      papers:results.reduce((sum,b)=>sum+b.listening+b.reading,0),
      checked:results.reduce((sum,b)=>sum+b.checked,0),
      passRate:results.some(b=>b.checked) ? 1 : null,
      textCoverage:summary.textCoverage,
      books:results.map(b=>({...b,passRate:b.checked ? 1 : null})),
    };
    const destination=reportPath;
    const temporary=destination+`.${process.pid}.tmp`;
    writeFileSync(temporary,JSON.stringify(report)+"\n");
    renameSync(temporary,destination);
  }
  console.table(results);
  console.log("PASS",summary);
}
