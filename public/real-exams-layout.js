import { esc } from "./icons.js";
import { examOption } from "./exam-tools.js";
import { gapPattern, graphic, nativeText, originScan } from "./real-exams-print.js";

const printedRange = /^(?:(?:PART|SECTION)\s+\d+\s+)?Questions?\s+\d+(?:\s*(?:[–—-]|and|to)\s*\d+)?\b\s*/i;
const normalized = value => value.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, " ").trim();
const numberedLine = /^(\d{1,2})[.)]?\s+(.+)$/;

function groupBadge(group, question) {
  const directions = group.instruction.replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ");
  const words = directions.match(/\b(?:(?:(?:A )?NUMBERS? (?:AND\/OR|OR|AND) )?(?:NO MORE THAN )?(?:ONE|TWO|THREE|FOUR) WORDS?(?: (?:AND\/OR|OR|AND) (?:A |ONE )?NUMBERS?)?|(?:A|ONE) NUMBER)(?: ONLY)?\b/i);
  if (words) return words[0].toUpperCase();
  return {tfng:"判断题", ynng:"观点判断", choice:"选择题", matching:"配对题", fill:"填空题"}[question.type];
}

function bodyOf(group, instruction) {
  const body = group.text.replace(printedRange, "").trim();
  const words = instruction.split(/\s+/);
  const tokens = [...body.matchAll(/\S+/g)];
  if (words.every((word,i) => tokens[i]?.[0] === word)) {
    const last = tokens[words.length - 1];
    return body.slice(last.index + last[0].length).trim();
  }
  return body;
}

// Consume a sequence of printed choices in order. A wrapped line belongs to
// its preceding option. An article "A" in the stem is never a second choice.
function choicesFrom(lines, keys) {
  const options = [];
  const before = [];
  for (const line of lines) {
    const match = /^([A-Z])[.)]?\s+(.+)$/.exec(line);
    if (match && match[1] === keys[options.length]) {
      options.push({key:match[1], text:match[2]});
    } else if (options.length) {
      options.at(-1).text += (line ? " " + line : "");
    } else before.push(line);
  }
  return {stem:before.join("\n").trim(), options};
}

// Each printed row belongs to exactly one question or to the common context.
// The printed number and boundaries are authoritative even if prompt spelling
// or punctuation in an older shard differs.
function splitPrintedRows(body, rows) {
  const byNumber = new Map(rows.map(q => [q.number, q]));
  const lines = body.replace(/(\b(?:Paragraph|Section)\s+[A-Z])\s+(?=\d{1,2}\s+(?:Paragraph|Section)\s+[A-Z]\b)/g, "$1\n").split("\n");
  const blocks = new Map(rows.map(q => [q.number, []]));
  const shared = [];
  let active, consumeChoices = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const marker = numberedLine.exec(line);
    const gapStart = /^_{2,}\s*(\d+)\s*_{2,}\s+(.*)$/.exec(line);
    let q = marker && byNumber.get(+marker[1]);
    let stem = marker?.[2];
    if (!q && gapStart && byNumber.has(+gapStart[1])) {
      q = byNumber.get(+gapStart[1]);
      stem = "____ " + gapStart[2];
    }
    if (!q && !marker && line) {
      const key = normalized(line);
      q = rows.find(row => !blocks.get(row.number).length && normalized(row.prompt) === key);
      if (q) stem = line;
    }
    if (!q && !marker && !consumeChoices && rows.every(row => row.type === "tfng" || row.type === "ynng") &&
        lines.filter(Boolean).length === rows.length) {
      q = rows[lines.slice(0, i).filter(Boolean).length];
      stem = line;
    }
    if (q) {
      active = {stem, extra:[]};
      blocks.get(q.number).push(active);
      consumeChoices = q.type === "choice";
      if (!consumeChoices) {
        const goal = normalized(q.prompt);
        while (i + 1 < lines.length && lines[i + 1].trim() &&
               goal.startsWith(normalized(active.stem + " " + lines[i + 1]) + " ")) {
          active.stem += " " + lines[++i].trim();
        }
        if (i + 1 < lines.length && lines[i + 1].trim() && normalized(active.stem + " " + lines[i + 1]) === goal) {
          active.stem += " " + lines[++i].trim();
        }
      }
    } else if (active && consumeChoices) active.extra.push(line);
    else shared.push(line);
  }
  return {shared:shared.join("\n").trim(), blocks};
}

function choicesFor(q, group) {
  const options = q.options || [];
  const last = group.printedPoolEnd || /\bi\s*[–—-]\s*([ivx]+)\b/.exec(group.instruction)?.[1];
  return options.includes(last) ? options.slice(0, options.indexOf(last) + 1) : options;
}

// Bring a printed reference bank above its exercise, including banks printed
// after a summary. Only move a contiguous run with all the expected labels.
function matchingContext(source, keys, gaps, renderGap) {
  const lines = source.split("\n");
  for (let i = 0; i < lines.length; i++) {
    let end = i;
    const options = [];
    while (end < lines.length && options.length < keys.length) {
      if (!lines[end].trim()) { end++; continue; }
      const item = /^(\S+?)[.)]?\s+(.+)$/.exec(lines[end].trim());
      if (!item || item[1] !== keys[options.length]) break;
      options.push(item[2]);
      end++;
    }
    if (keys.length < 2 || options.length !== keys.length) continue;
    const title = lines[i - 1]?.trim();
    const hasTitle = title && /^(?:list of|box\b)/i.test(title);
    const rest = [...lines.slice(0,hasTitle ? i - 1 : i),...lines.slice(end)].join("\n").trim();
    const tiles = options.map((description,j) =>
      `<li><b class="re-choice-key">${esc(keys[j])}</b><span>${esc(description)}</span></li>`).join("");
    const compact = options.every(text => text.length < 35) ? " re-short-bank" : "";
    return `<div class="re-bank" aria-label="共享配对选项">${hasTitle ? `<h3 lang="en">${esc(title)}</h3>` : ""}
      <ul class="re-bank-options${compact}" lang="en">${tiles}</ul></div>${rest ? `<div class="re-group-text re-copy" lang="en">${nativeText(rest,gaps,renderGap)}</div>` : ""}`;
  }
  if (source) return `<div class="re-group-text re-copy" lang="en">${nativeText(source,gaps,renderGap)}</div>`;
  return `<ul class="re-key-bank" aria-label="可用配对选项">${keys.map(key => `<li class="re-choice-key">${esc(key)}</li>`).join("")}</ul>`;
}

export function renderObjectiveGroup(g, allRows, {activeRows = allRows, responses = {}, results = [], submitted = false} = {}) {
  if (!activeRows.length) return "";
  const instruction = g.instruction.replace(printedRange, "").trim();
  const body = bodyOf(g,instruction);
  const active = new Set(activeRows.map(q => q.number));
  const byNumber = new Map(allRows.map(q => [q.number,q]));
  const resultsByNumber = new Map(results.map(r => [r.number,r]));
  const disabled = submitted ? " disabled" : "";
  const resultFor = q => resultsByNumber.get(q.number);
  const verdict = q => resultFor(q) ? resultFor(q).correct ? "right" : "wrong" : "";
  const official = q => q.unorderedGroup ? allRows.filter(row => row.unorderedGroup === q.unorderedGroup).map(row => row.answer).join(" / ") : q.answer;
  const attr = q => `aria-label="Q${q.number} 答案" data-paper-answer="${q.number}"${disabled}`;
  function details(q) {
    const result = resultFor(q);
    if (!result) return "";
    const label = result.correct ? "✓ 答对" : result.response.trim() ? "✗ 答错" : "✗ 未作答";
    return `<span class="re-feedback" data-verdict="${verdict(q)}"><b>${label}</b> · 正确答案 <strong lang="en">${esc(official(q))}</strong></span>`;
  }
  const textField = q => `<input type="text" ${attr(q)} maxlength="500" value="${esc(responses[q.number] || "")}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
  const select = q => `<select ${attr(q)}><option value="">选择答案</option>${choicesFor(q,g).map(key =>
    `<option value="${esc(key)}"${responses[q.number] === key ? " selected" : ""}>${esc(key)}</option>`).join("")}</select>`;
  const valueField = q => `<input type="hidden" ${attr(q)} value="${esc(responses[q.number] || "")}">`;
  const anchor = q => `id="paper-question-${q.number}" data-verdict="${verdict(q)}"`;
  const badge = q => `<span class="re-qnum">${q.number}</span>`;
  const inline = n => {
    if (!active.has(n)) return `<span class="re-skipped-gap">${n} ____</span>`;
    const q = byNumber.get(n);
    return `<span class="re-inline-question" ${anchor(q)}><label>${badge(q)}${q.type === "matching" ? select(q) : textField(q)}</label>${details(q)}</span>`;
  };
  const context = (source, gaps) => {
    if (allRows.every(q => q.type === "matching")) return matchingContext(source,choicesFor(allRows[0],g),gaps,inline);
    return source ? `<div class="re-group-text re-copy" lang="en">${nativeText(source, gaps, gaps ? inline : null)}</div>` : "";
  };
  const sharedMulti = allRows.every(q => q.unorderedGroup && q.unorderedGroup === allRows[0].unorderedGroup && q.type !== "fill") || allRows[0].selectionCount > 1;
  function cards(rows, options, count, compact) {
    const members = rows.map(q => q.number).join(",");
    const selected = rows.flatMap(q => {
      const answer = responses[q.number] || "";
      return count === 1 ? [answer] : answer.split(/[\s,;/&]+/);
    });
    return `<div class="re-option-buttons${compact ? " re-verdict-buttons" : ""}" role="group" aria-label="Q${rows.map(q => q.number).join("、")} 选项" data-re-members="${members}" data-re-limit="${count}">
      ${options.map(({key,text}) => {
        const button = `<button type="button" data-re-option="${esc(key)}" aria-pressed="${selected.includes(key)}"${disabled} lang="en">${text ? `<span class="re-choice-key">${esc(key)}</span><span class="re-choice-text">${esc(text)}</span>` : esc(key)}</button>`;
        return examOption(members, key, button, {disabled: submitted});
      }).join("")}</div>`;
  }
  function multiple() {
    const q = activeRows[0];
    const keys = choicesFor(q,g);
    const {stem,options} = choicesFrom(body.split("\n"),keys);
    const count = q.selectionCount || allRows.length;
    const picked = activeRows.flatMap(row => String(responses[row.number] || "").split(/[\s,;/&]+/)).filter(Boolean).length;
    const asksForParagraphs = /\bwhich\s+(?:two|three)\s+paragraphs\b/i.test(stem);
    const opts = options.length ? options : keys.map(key => ({key,text:asksForParagraphs ? `Paragraph ${key}` : ""}));
    return `<div class="re-multiple"><div class="re-question-stem" lang="en">${nativeText(stem)}</div>
      <p class="re-choose-count" data-re-count aria-live="polite">${submitted ? `已选 ${picked} / ${count} 项` : `请选择 ${count} 项${picked ? ` · 已选 ${picked} 项` : ""}`}</p>${cards(activeRows,opts,count)}
      ${activeRows.map(row => `<span class="re-multi-answer" ${anchor(row)}>${valueField(row)}${resultFor(row) ? `<span>Q${row.number} · ${esc(responses[row.number] || "未作答")}</span>${details(row)}` : ""}</span>`).join("")}</div>`;
  }
  function individual(q, blocks) {
    const block = blocks.at(-1) || {stem:q.prompt,extra:[]};
    let stem = block.stem, controls;
    if (q.type === "choice") {
      const keys = choicesFor(q,g);
      const source = blocks.find(b => b.extra.some(line => /^A[.)]?\s+/.test(line))) || block;
      const parsed = choicesFrom(source.extra,keys);
      if (source === block && parsed.stem) stem += "\n" + parsed.stem;
      controls = valueField(q) + cards([q],parsed.options,1);
    } else if (q.type === "tfng" || q.type === "ynng") {
      const keys = q.options || [q.type === "tfng" ? "TRUE" : "YES", q.type === "tfng" ? "FALSE" : "NO", "NOT GIVEN"];
      controls = valueField(q) + cards([q],keys.map(key => ({key})),1,true);
    } else if (q.type === "matching") {
      controls = select(q);
      stem = stem.replace(/\s*_{2,}\s*$/, "");
    } else if ((stem.match(/_{2,}/g) || []).length === 1) {
      const withControl = nativeText(stem.replace(/_{2,}/,"___ " + q.number + " ___"),new Set([q.number]),
        () => `<span class="re-inline-question"><label>${textField(q)}</label>${details(q)}</span>`);
      return `<div ${anchor(q)} class="re-question re-kind-fill"><div class="re-question-line">${badge(q)}
        <div lang="en" class="re-question-stem">${withControl}</div></div></div>`;
    } else controls = textField(q);
    return `<div ${anchor(q)} class="re-question re-kind-${q.type}"><div class="re-question-line">${badge(q)}
      <div lang="en" class="re-question-stem">${nativeText(stem)}</div></div>${controls}${details(q)}</div>`;
  }

  const numbers = new Set(byNumber.keys());
  const gapNumbers = new Set([...body.matchAll(gapPattern(numbers))].map(match => Number(match[1] || match[2])).filter(Boolean));
  let content;
  if (gapNumbers.size === numbers.size) {
    content = context(body,numbers);
  } else if (sharedMulti) {
    content = multiple();
  } else {
    const {shared,blocks} = splitPrintedRows(body,allRows);
    if (allRows.length === 1 && (allRows[0].type === "choice" || allRows[0].type === "matching") && !blocks.get(allRows[0].number).length) {
      const q = allRows[0], parsed = choicesFrom(body.split("\n"),choicesFor(q,g));
      if (parsed.options.length) {
        blocks.set(q.number,[{stem:parsed.stem,extra:parsed.options.map(o => o.key + " " + o.text)}]);
        content = q.type === "matching" ? context(parsed.options.map(o => o.key + " " + o.text).join("\n")) : "";
      }
    }
    content ??= context(shared);
    content += activeRows.map(q => individual(q,blocks.get(q.number))).join("");
  }
  const poolNote = g.printedPoolEnd ? `<p class="re-caption">原书选项框实际列到 ${esc(g.printedPoolEnd)}。</p>` : "";
  const shownSets = new Set();
  const strip = submitted ? `<div class="re-group-key" aria-label="本组答案对照"><b>本组答案</b>${activeRows.map(q => {
    if (!q.unorderedGroup) return `<span>${q.number} · <strong lang="en">${esc(q.answer)}</strong></span>`;
    if (shownSets.has(q.unorderedGroup)) return "";
    shownSets.add(q.unorderedGroup);
    const peers = allRows.filter(row => row.unorderedGroup === q.unorderedGroup);
    return `<span>${peers.map(row => row.number).join("、")} · <strong lang="en">${esc(official(q))}</strong>（顺序不限）</span>`;
  }).join("")}</div>` : "";
  return `<section class="re-group" data-first="${g.first}" data-has-graphic="${g.hasGraphic === true}">
    <header class="re-group-head"><h2 lang="en">${g.first === g.last ? "Question " + g.first : `Questions ${g.first}–${g.last}`}</h2><span class="re-rule">${esc(groupBadge(g,allRows[0]))}</span></header>
    <div class="re-instruction" lang="en">${nativeText(instruction)}</div>${poolNote}${graphic(g)}${content}${strip}${originScan(g)}</section>`;
}

