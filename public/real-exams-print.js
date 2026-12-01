import { esc } from "./icons.js";
import { assetPath } from "./real-exams-index.js";

function images(paths, label) {
  return paths.map((path, index) => {
    const url = esc(assetPath(path));
    const alt = esc(label + (paths.length > 1 ? " " + (index + 1) : ""));
    return `<a class="re-figure" href="${url}" target="_blank" rel="noopener"><img src="${url}" loading="lazy" decoding="async" alt="${alt}"></a>`;
  }).join("");
}

export function figures(item) {
  return images(item.figures?.length ? item.figures : item.figure ? [item.figure] : [], "原书印刷版面");
}

export function originScan(item) {
  const scans = figures(item);
  return scans ? `<details class="re-origin-scan"><summary>对照原书印刷版面（可选）</summary>${scans}</details>` : "";
}

const graphicLabels = {map:"题目地图", plan:"题目平面图", diagram:"题目示意图", chart:"题目图表", flowchart:"题目流程图"};
export function graphic(item) {
  if (item.hasGraphic !== true) return "";
  const paths = item.graphicFigures || (item.graphicFigure ? [item.graphicFigure] : []);
  if (!paths.length) return "";
  const label = graphicLabels[item.graphicKind] || "题目示意图";
  return `<figure class="re-graphic"><figcaption>${label}</figcaption>${images(paths, label)}</figure>`;
}

// Only recognise the numbers that belong to this printed exercise. A price or
// street number immediately before a blank is part of the question.
export function gapPattern(numbers) {
  const keys = [...numbers].join("|") || "(?!)";
  const rule = "(?:_{2,}|\\.{3,}|…+)";
  return new RegExp(`${rule}[ \\t]*\\(?(${keys})\\)?[ \\t]*${rule}|\\(?\\b(${keys})\\)?[ \\t]*${rule}|_{3,}`, "g");
}

export function nativeText(text, gapNumbers, renderGap) {
  const gaps = gapPattern(gapNumbers || []);
  function inlineText(value) {
    return esc(value).replace(gaps, (match, middle, before) => {
      const number = Number(middle || before);
      if (number && renderGap) return renderGap(number);
      return `<span class="re-blank">${number || match}</span>`;
    });
  }
  const lines = (text || "").trim().split(/\r?\n/).map(s => s.trim());
  const optionPattern = /^([A-Z]|[ivx]{1,6}|[A-Z]{2,3}(?=\s{2}))[.)]?\s+(.+)$/;
  const roman = "i ii iii iv v vi vii viii ix x xi xii xiii xiv xv".split(" ");
  // Pairs establish a printed option sequence. An ordinary sentence starting
  // with "A" elsewhere in the same bank must keep its initial article.
  const optionRows = new Set();
  let previous;
  lines.forEach((line,i) => {
    const key = optionPattern.exec(line)?.[1];
    if (!key) return;
    if (previous && i - previous.i <= 3) {
      const prior = previous.key;
      const sequence = /^[A-Z]$/.test(key) && /^[A-Z]$/.test(prior) && key.charCodeAt(0) === prior.charCodeAt(0) + 1;
      const romans = roman.includes(prior) && roman.indexOf(key) === roman.indexOf(prior) + 1;
      const codes = /^[A-Z]{2,3}$/.test(key) && /^[A-Z]{2,3}$/.test(prior);
      if (sequence || romans || codes) { optionRows.add(previous.i); optionRows.add(i); }
    }
    previous = {i,key};
  });
  const bulletPattern = /^(?:[•●▪·]\s*|[-–]\s+)(.+)$/;
  function headingCandidate(s) {
    return !!s && /^[A-Z]/.test(s) && s.length <= 80 && s.split(/\s+/).length <= 10 &&
      !/[_.!?;|]/.test(s) && !optionPattern.test(s);
  }
  const output = [];
  let list = "", entries = [];
  function flush() {
    if (entries.length) {
      const items = entries.map(({key, body}) => key
        ? `<li><span class="re-option-key">${esc(key)}</span><span>${body}</span></li>`
        : `<li>${body}</li>`);
      output.push(`<ul class="re-${list}">${items.join("")}</ul>`);
    }
    list = ""; entries = [];
  }
  function cells(line = "") {
    if (line.startsWith("|") && line.endsWith("|")) return line.slice(1,-1).split("|").map(s => s.trim());
    return line.split(/\s+\|\s+/);
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // A pipe-delimited row preserves the column identity verified in the book.
    const headers = cells(line);
    if (headers.length > 1 && cells(lines[i + 1]).length === headers.length) {
      flush();
      const rows = [];
      while (i + 1 < lines.length) {
        const row = cells(lines[i + 1]);
        if (row.length !== headers.length) break;
        i++;
        if (!rows.length && row.every(cell => /^:?-+:?$/.test(cell))) continue;
        rows.push(`<tr>${row.map(cell => `<td>${inlineText(cell)}</td>`).join("")}</tr>`);
      }
      if (rows.length) {
        output.push(`<div class="re-table-scroll" role="region" aria-label="题目表格" tabindex="0"><table><thead><tr>${headers.map(s => `<th scope="col">${inlineText(s)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
        continue;
      }
    }
    const option = optionPattern.exec(line);
    const bullet = bulletPattern.exec(line);
    // Require a pool so an ordinary sentence starting with "A" stays intact.
    const kind = optionRows.has(i) ? "options" : bullet ? "bullets" : "";
    if (!kind && list && /^[a-z]/.test(line) && !option) {
      entries.at(-1).body += " " + inlineText(line);
      continue;
    }
    if (!kind || kind !== list) flush();
    if (!line) continue;
    if (!kind) {
      // The chapter title and its note sections sit above a list or table.
      // Require that structural evidence before promoting a short line.
      if (gapNumbers && headingCandidate(line)) {
        const next = lines.slice(i + 1).find(Boolean);
        if (next && (bulletPattern.test(next) || cells(next).length > 1 || headingCandidate(next))) {
          const tag = i === 0 ? "h3" : "h4";
          output.push(`<${tag} class="re-note-heading">${esc(line)}</${tag}>`);
          continue;
        }
      }
      output.push(`<p>${inlineText(line)}</p>`);
      continue;
    }
    list = kind;
    entries.push(kind === "options"
      ? {key:option[1], body:inlineText(option[2])}
      : {body:inlineText(bullet[1])});
  }
  flush();
  return output.join("");
}
