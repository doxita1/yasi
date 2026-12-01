import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { open } from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import { withIsolatedPreview } from "./exam-level-browser.mjs";
import { verifyRealExams } from "./verify-real-exams.mjs";
import { answerVariants, gradeExam } from "../public/real-exams-grader.js";
import { paperProgressSnapshot, readPaperProgress, mergePaperProgress } from "../public/real-exams-transfer.js";
import { referenceBand } from "../public/real-exams-results.js";
import { verifyProductiveSource } from "./real-exam-productive-source.mjs";
import { readingRangeModule } from "./build-reading-ranges.mjs";
import { evaluateMilestones } from "../public/milestones.js";

const read = name => JSON.parse(readFileSync(new URL("../public/real-exams/"+name+".json",import.meta.url),"utf8"));
const internal = name => JSON.parse(readFileSync(new URL("./real-exam-" + name + ".json", import.meta.url), "utf8"));
test("milestone ranges match all published Cambridge papers and individual General Training texts", async () => {
  const published = readFileSync(new URL("../public/cambridge-reading-ranges.js", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  assert.equal(published, await readingRangeModule());
  function progress(book, responses, retryHistory = []) {
    const key = "pastpaper:" + book + ":1:reading";
    return evaluateMilestones({ attempts: { [key]: { completed: true, responses, retryHistory } } })
      .find(row => row.id === "reading").current;
  }
  const answered = (from, to) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [i + from, "answer"]));
  // Cambridge 17 General, Test 1 opens with separate airport arrival, tax and city-guide texts.
  assert.equal(progress("cam17-g", { 1: "a", 6: "b", 11: "c", 15: "d", 21: "e", 28: "f" }), 0);
  assert.equal(progress("cam17-g", answered(1, 14)), 3);
  assert.equal(progress("cam17-g", answered(1, 13), [{ at: "2025-01-01", responses: { 14: "guide" } }]), 3);
  assert.equal(progress("cam3-a", answered(1, 13)), 0);
  assert.equal(progress("cam3-a", answered(1, 14)), 1);
});
test("Cambridge progress migration keeps absolute offsets, colors and the target's existing answers", async () => {
  const text = "First note.\n\nNext paragraph.";
  const paper = {parts:[{number:1,text}], questions:[{number:1,answer:"yes"}]};
  const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([[1,text]])));
  const payload = {format:"ielts-studio-pastpaper",version:1,bookId:"cam17-a",testNo:1,skill:"reading",
    passages:Buffer.from(digest).toString("hex"),responses:{1:"yes"},submitted:true,marks:{1:[[13,17]]}};
  const readImport = data => readPaperProgress(new Blob([JSON.stringify(data)]),"cam17-a",1,"reading",paper);
  const legacy = await readImport(payload);
  assert.deepEqual(legacy.highlights,[{scope:"1",start:13,text:"Next",color:"yellow"}]);
  assert.equal(mergePaperProgress({},legacy,paper).patch.score,1);
  const colored = await readImport({...payload,colors:{1:["pink"]}});
  const target = {marks:{1:[[0,5]]}, responses:{1:"no"}};
  const {patch,regrade} = mergePaperProgress(target,colored,paper);
  assert.equal(regrade,false);
  assert.equal(patch.responses[1],"no");
  assert.deepEqual(patch.highlights.toSorted((a,b) => a.start-b.start),[
    {scope:"1",start:0,text:"First",color:"yellow"}, {scope:"1",start:13,text:"Next",color:"pink"},
  ]);
  assert.deepEqual(mergePaperProgress(patch,colored,paper).patch.highlights,patch.highlights);
  const oldExport = await paperProgressSnapshot("cam17-a",1,"reading",paper,{marks:payload.marks});
  assert.deepEqual(oldExport.marks,payload.marks);
  assert.equal(Object.hasOwn(oldExport,"colors"),false);
  const newExport = await paperProgressSnapshot("cam17-a",1,"reading",paper,patch);
  assert.deepEqual((await readImport(newExport)).highlights,patch.highlights);
  assert.equal((await readImport(newExport)).responses[1],"no");
  await assert.rejects(readImport({...payload,colors:{1:["red"]}}),/高亮颜色/);
});
test("full-paper IDP thresholds distinguish listening, Academic reading and General reading", () => {
  assert.deepEqual([32,33,35,39,40].map(n => referenceBand(n,"reading","A")),
    ["Band 7.0","Band 7.5","Band 8.0","Band 9.0","Band 9.0"]);
  assert.deepEqual([32,36,39,40].map(n => referenceBand(n,"reading","G")),
    ["Band 6.5","Band 7.5","Band 8.5","Band 9.0"]);
  assert.equal(referenceBand(32,"listening","G"),"Band 7.5");
  assert.equal(referenceBand(2,"reading","G"),"低于 Band 3");
});
test("source transcription gate rejects a fluent substitution in a writing prompt", () => {
  const shard = read("cam17-a");
  verifyProductiveSource(shard);
  shard.tests[0].writing.tasks[0].prompt = shard.tests[0].writing.tasks[0].prompt.replace("industrial","residential");
  assert.throws(() => verifyProductiveSource(shard),/differs from the source/);
});
test("every indexed paper agrees with its separate edition-bound key; test all accepted answer forms", () => {
  const {results,essays,scans,textCoverage} = verifyRealExams();
  assert.equal(results.length,26);
  for (const b of results) {
    assert.equal(b.tests,4,b.book);
    const legacy = ["cam1-a","cam2-a"].includes(b.book);
    const scan = ["cam16-a","cam18-a"].includes(b.book);
    assert.equal(b.listening,legacy ? 0 : 4,b.book);
    assert.equal(b.reading,legacy || scan ? 0 : ["cam11-a","cam11-g"].includes(b.book) ? 3 : 4,b.book);
    assert.equal(b.writing,scan ? 0 : 8,b.book);
    assert.equal(b.speaking,legacy ? 4 : 12,b.book);
  }
  assert.equal(results.reduce((s,b) => s+b.checked,0),7280);
  const record=internal("quality-report").verification;
  assert.equal(record.papers,182);
  assert.equal(record.checked,7280);
  assert.deepEqual(record.textCoverage,textCoverage);
  assert.deepEqual(record.books,results.map(b=>({...b,passRate:b.checked ? 1 : null})));
  assert.equal(essays,281);
  assert.deepEqual(read("index").essays.years,{"2015":48,"2016":49,"2017":48,"2018":48,"2019":50,"2020":38});
  assert.ok(scans>=20);
});
test("manually checked official anchors tie prompt, passage, numbered row and answer",()=>{
  const t = read("cam17-a").tests[0];
  assert.match(t.reading.parts[0].title+" "+t.reading.parts[0].text,/development of the London underground railway/i);
  const reading = t.reading.questions;
  assert.deepEqual(reading.slice(0,13).map(q=>q.answer), ["population","suburbs","businessmen","funding","press","soil","FALSE","NOT GIVEN","TRUE","TRUE","FALSE","FALSE","NOT GIVEN"]);
  assert.match(t.reading.groups[0].text,/1800 and 1850/);
  assert.match(t.listening.groups[0].text,/Buckworth Conservation Group/i);
  const qs = t.listening.questions;
  assert.deepEqual(qs.slice(0,9).map(q=>q.answer),["litter","dogs","insects","butterflies","wall","island","boots","beginners","spoons"]);
  assert.deepEqual(answerVariants(qs[9].answer),["35","thirty five"]);
  assert.deepEqual(qs.slice(30).map(q=>q.answer),["puzzle","logic","confusion","meditation","stone","coins","tree","breathing","paper","anxiety"]);
  const pair = qs.slice(14,16);
  assert.deepEqual(pair.map(q=>q.answer),["A","D"]);
  assert.equal(gradeExam(pair,{15:"d",16:"a"}).score,2);
  assert.equal(gradeExam(pair,{15:"A",16:"A"}).score,1);
  const c14 = read("cam14-a").tests[0].reading;
  assert.match(c14.parts[0].title+" "+c14.parts[0].text,/importance of children.s play/i);
  assert.deepEqual(c14.questions.slice(0,6).map(q=>q.answer),["creativity","rules","cities","traffic","crime","competition"]);
  assert.equal(gradeExam(c14.questions.slice(3,5),{4:"crime",5:"traffic"}).score,2);
  const c12 = read("cam12-a").tests.find(t=>t.number===5);
  assert.equal(c12.listening.questions[0].answer,"mountains");
  assert.deepEqual(answerVariants(c12.listening.questions[2].answer),["garden","gardens"]);
  assert.equal(c12.listening.questions[39].answer,"market share");
  assert.equal(c12.reading.questions[12].answer,"desertification");
  assert.equal(c12.reading.questions[39].answer,"NO");
  assert.match(c12.reading.parts[0].text,/many of the trees themselves, are around 200 years old/i);
  assert.match(read("cam5-a").tests[0].reading.parts[1].text,/fascinating and disturbing experiments/i);
  const c10 = read("cam10-a").tests[0].listening;
  assert.equal(c10.questions[33].answer,"erosion");
  const repairDialogue=read("cam10-a").tests[3].listening.parts[0].audioscript;
  assert.match(repairDialogue,/strip the old paint and plaster it about a week before I paint it/i);
  assert.match(repairDialogue,/May tells me you also do work in the garden/i);
  assert.match(read("cam17-g").tests[0].listening.parts[2].audioscript,/placement for a month, but I could only get one for two weeks/i);
  const c11 = read("cam11-a");
  assert.equal(c11.tests[2].listening.questions[34].answer,"patients");
  assert.equal(c11.tests[3].reading, undefined, "Conflicting printed Test 4 reading key must stay quarantined");
  assert.ok(c11.tests[3].readOnly.reading.pages.length);
  const g11 = read("cam11-g").tests[1];
  assert.equal(g11.reading,undefined,"Printed Q9 answer I falls outside the A–H response instruction");
  assert.ok(g11.readOnly.reading.pages.length);
  for (const book of ["cam16-a","cam18-a"]) {
    for (const test of read(book).tests) {
      assert.equal(test.listening.sourceBook,book.replace("-a","-g"));
      assert.equal(test.speaking.sourceBook,test.listening.sourceBook);
    }
  }
});
test("parenthetical prefixes, suffixes, embedded alternatives and overlapping unordered answer forms",()=>{
  assert.deepEqual(answerVariants("(a) museum"),["museum","a museum"]);
  assert.deepEqual(answerVariants("(a/the) museum / garden(s)"),["museum","a museum","the museum","garden","gardens"]);
  const q = [{number:1,answer:"A/B",unorderedGroup:"1-2"},{number:2,answer:"A",unorderedGroup:"1-2"}];
  assert.equal(gradeExam(q,{1:"A",2:"B"}).score,2);
  assert.equal(gradeExam(q,{1:"B",2:"B"}).score,1);
  assert.equal(gradeExam([{number:1,answer:"4 ¼ / 4.25"}],{1:"4 1/4"}).score,1);
  assert.equal(gradeExam([{number:1,answer:"D F / F D",selectionCount:2}],{1:"F,D"}).score,1);
  assert.equal(gradeExam([{number:1,answer:"D F / F D",selectionCount:2}],{1:"D,D"}).score,0);
});

test("recovered groups include the actual numbered material and the applicable answer limits", () => {
  const t = read("cam15-a").tests[0];
  assert.match(t.reading.groups[0].instruction, /ONE WORD ONLY/);
  assert.match(t.reading.groups[0].text, /The nutmeg tree and fruit/);
  assert.match(t.reading.questions[1].prompt, /surrounds the fruit and breaks open/);
  assert.equal(t.reading.groups[0].hasGraphic, false);
  assert.match(t.listening.questions[8].prompt, /you receive at interview/);
  assert.match(read("cam15-g").tests[0].reading.questions[18].prompt, /likelihood of injury/);
  const wheel = read("cam11-a").tests[0].reading;
  const group = wheel.groups.find(g => g.first === 20);
  assert.equal(group.graphicKind, "diagram");
  assert.match(group.text, /Falkirk Wheel/);
  assert.match(wheel.questions[21].prompt, /Hydraulic motors drive/);
  const glazing = read("cam3-a").tests[3].listening.groups.find(g => g.first === 39);
  assert.equal(glazing.graphicFigures.length, 2, "Both the glazing and house-layout options are graphical");
  assert.match(glazing.text, /Highway/i);
  const hazards = read("cam18-g").tests[3].reading.groups.find(g => g.first === 22);
  assert.match(hazards.text, /Overhead obstacles[^\n]*23/);
  assert.match(hazards.text, /Unsuitable steps[^\n]*24/);
  assert.match(read("cam9-a").tests[0].listening.questions[0].prompt, /^Type of work/i);
});

test("candidate scripts and examiner feedback stay attached to the printed writing task",()=>{
  let samples=0;
  for (const {id} of read("index").books) {
    if (["cam1-a","cam2-a","cam16-a","cam18-a"].includes(id)) continue;
    const tasks=read(id).tests.flatMap(t=>t.writing.tasks);
    let previous=0;
    for (const task of tasks) {
      assert.ok(task.samplePages.length && task.samplePages[0]>previous,id);
      assert.ok(task.sample.length > 200, id + " missing native sample");
      if (id==="cam17-a") assert.ok(task.comment.length>80);
      else assert.deepEqual(task.sampleFigures,task.samplePages.map(n=>`figures/${id}-sample-p${n}.webp`));
      previous=task.samplePages.at(-1);
      samples++;
    }
  }
  assert.equal(samples,176);
});

test("on the source computer every catalogue path resolves to its local PDF or audio", {
  skip: !existsSync("E:/yasi")
},()=>{
  const idx = read("index");
  const sources = internal("sources");
  const check = rel => assert.ok(existsSync(path.join("E:/yasi",rel)),rel);
  for (const book of idx.books) {
    check(sources.books[book.id]);
    for (const t of book.tests) {
      assert.deepEqual(Object.keys(t.audio),["1","2","3","4"],book.id+" T"+t.number);
      Object.values(sources.audio[book.id][t.number]).forEach(check);
    }
  }
  sources.scans.forEach(s => {check(s.sourcePath);s.audioPaths.forEach(check);});
  const essays = new Set(Object.values(sources.essays));
  assert.equal(essays.size,6);essays.forEach(check);
});

test("preview only streams indexed MP3 bytes, supports seeking and rejects illegal routes",async()=>{
  const rel = internal("sources").audio["cam17-a"]["1"]["1"];
  await withIsolatedPreview(async base=>{
    const route="/api/local-exam-audio/";
    for (const raw of ["missing/1/1","cam17-a/0/1","cam17-a/1/5","cam17-a/1/%2e%2e","../index.html","cam17-a%2F1%2F1","cam17-a/1/1.mp3"]) {
      // Send the request target as-is; a URL constructor normalises dot segments.
      const status = await new Promise((resolve,reject)=>{
        const r=http.get({hostname:"127.0.0.1",port:new URL(base).port,path:route+raw},res=>{
          res.resume();resolve(res.statusCode);
        });r.on("error",reject);
      });
      assert.ok([400,404].includes(status),raw+" returned "+status);
    }
    const url=base+route+"cam17-a/1/1";
    assert.equal((await fetch(url,{method:"POST"})).status,405);
    const file=path.join("E:/yasi",rel);
    const head=await fetch(url,{method:"HEAD"});
    if (!existsSync(file)) { assert.equal(head.status,404); return; }
    assert.equal(head.status,200);
    assert.equal(head.headers.get("content-type"),"audio/mpeg");
    const slice=await fetch(url,{headers:{Range:"bytes=16-63"}});
    assert.equal(slice.status,206);
    assert.match(slice.headers.get("content-range"),/^bytes 16-63\/\d+$/);
    const handle=await open(file);
    try {
      const expected=Buffer.alloc(48);await handle.read(expected,0,48,16);
      assert.deepEqual(Buffer.from(await slice.arrayBuffer()),expected);
    } finally { await handle.close(); }
    assert.equal((await fetch(url,{headers:{Range:"bytes=99999999999999-"}})).status,416);
  });
});
