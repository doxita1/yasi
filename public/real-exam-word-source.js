import { byId } from "./core-word-bank.js";
import { esc } from "./icons.js";
import { buildMatcher } from "./vocab-matcher.js";
import { answerVariants } from "./real-exams-grader.js";
import { paperRoute, paperTitle } from "./real-exams-index.js";
import { nativeText, originScan } from "./real-exams-print.js";
import { passageHtml } from "./real-exams-workspace.js";

export function findPaperWordSource(test, skill, word) {
  if (!word) return;
  const match = buildMatcher([word]);
  const has = value => {
    if (typeof value !== "string") return false;
    let found = false;
    match(value, () => { found = true; });
    return found;
  };
  const paper = test[skill];
  if (skill === "listening") {
    const scripts = paper?.parts.map(part => [part.number, part.audioscript]) || Object.entries(test.audioscripts || {});
    const script = scripts.find(([, text]) => has(text?.replace(/^[\t ]*[\p{L}][\p{L}\p{M}.' -]{0,32}:[\t ]*/gmu, "")));
    if (script) return { transcript: script[0] };
  } else {
    const passage = paper?.parts.find(part => has(part.title) || has(part.text));
    if (passage) return { passage, part: passage.number };
  }
  if (paper) {
    // The index also cites printed questions, options, and official answer variants.
    const fields = q => [q.prompt, ...(q.options || []), ...answerVariants(q.answer)];
    const question = paper.questions.find(q => fields(q).some(has));
    const group = question ? paper.groups.find(g => g.id === question.group && g.part === question.part)
      : paper.groups.find(g => has(g.text) || has(g.instruction));
    if (group) {
      const evidence = question && !has(group.text) && !has(group.instruction) ? fields(question).find(has) : "";
      return { group, question: question?.number || group.first, part: group.part, evidence };
    }
  }
  const page = test.readOnly?.[skill]?.pages.find(p => has(p.text));
  if (page) return { page };
}

export function openPaperWordSource(root, { book, test, skill, wordId }) {
  const word = byId.get(wordId);
  const source = findPaperWordSource(test, skill, word);
  if (source?.transcript) {
    location.replace(`#/transcript/pastpapers/${book.id}/${test.number}/part/${source.transcript}`);
    return;
  }
  const route = paperRoute(book, test.number, skill);
  const label = skill === "reading" ? "Passage" : "Part";
  let content;
  if (source?.passage) {
    content = `<h2 lang="en">${esc(source.passage.title)}</h2><div class="re-passage" data-re-passage-text lang="en">${passageHtml(source.passage, [])}</div>`;
  } else if (source?.group) {
    const g = source.group;
    content = `<h2 lang="en">Question ${source.question}</h2>
      ${g.instruction && !g.text?.includes(g.instruction) ? `<p lang="en">${esc(g.instruction)}</p>` : ""}
      <div class="re-copy" lang="en">${nativeText(g.text || "")}</div>
      ${source.evidence ? `<p lang="en">${esc(source.evidence)}</p>` : ""}${originScan(g)}`;
  } else if (source?.page) {
    content = `<div class="archive-text re-copy" lang="en">${nativeText(source.page.text)}</div>${originScan(source.page)}`;
  } else content = "<p>这条出处暂时无法定位，可以打开试卷查看。</p>";
  const question = source?.question || (source?.part && test[skill]?.questions.find(q => q.part === source.part)?.number);
  const enter = question ? "/q" + question : "";
  root.innerHTML = `<a class="re-back" href="#/${esc(route + enter)}">查看完整试卷 →</a>
    <header class="pageHead"><div><span class="eyebrow">词汇出处${word ? " · " + esc(word.term) : ""}</span>
    <h1>${esc(paperTitle(book, test.number, skill))}</h1></div></header>
    <article class="panel re-panel re-source">${source?.part ? `<span class="eyebrow" data-paper-part="${source.part}" aria-current="page">${label} ${source.part}</span>` : ""}${content}</article>`;
}
