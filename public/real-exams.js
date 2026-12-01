import { mountVocabLens, vocabLensToggle, renderStudyLinks } from "./study-links.js";
import { esc, icon } from "./icons.js";
import { loadRealExamIndex } from "./training-catalog.js";
import { getState } from "./sync.js";
import { mountObjective } from "./real-exams-workspace.js";
import { mountExamVocabDrawer } from "./exam-vocab-drawer.js";
import { mountWriting, mountSpeaking } from "./real-exams-output.js";
import { assetPath, loadShard, paperKey, paperRoute, paperTitle, skills } from "./real-exams-index.js";
import { figures, nativeText, originScan } from "./real-exams-print.js";
export { assetPath, figures, paperKey, paperRoute, paperTitle, skills };

const symbols = {reading:"book", listening:"headphones", writing:"pen", speaking:"mic"};
export const back = '<a class="re-back" href="#/pastpapers">← 剑雅真题库</a>';
const filters = {category:"", number:"", skill:"", search:""};
function titleBlock(title, sub = "") {
  return `<header class="pageHead"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ""}</div></header>`;
}
function options(entries, current) {
  return entries.map(([value, text]) => `<option value="${esc(value)}"${String(value) === current ? " selected" : ""}>${esc(text)}</option>`).join("");
}
const localPath = path => "E:\\yasi\\" + path.replaceAll("/", "\\");
const pageLabel = page => `PDF 第 ${page.number} 页${page.side === "L" ? " · 左页" : page.side === "R" ? " · 右页" : ""}`;
function verificationTable(result,books) {
  if (!result?.books?.length) return "";
  return `<div class="re-verified"><table><caption>逐册自动判分验收</caption><thead><tr>
    <th scope="col">书册</th><th scope="col">听力卷</th><th scope="col">阅读卷</th><th scope="col">通过题数</th><th scope="col">通过率</th>
    </tr></thead><tbody>${result.books.map(row => {
      const book = books.get(row.book);
      const rate = row.checked && Number.isFinite(row.passRate) ? (row.passRate * 100).toLocaleString("zh-CN",{maximumFractionDigits:2}) + "%" : "—";
      return `<tr><th scope="row">${esc(book ? "剑" + book.number + " " + book.category : row.book)}</th><td>${esc(row.listening)}</td><td>${esc(row.reading)}</td><td>${esc(row.checked)}</td><td>${rate}</td></tr>`;
    }).join("")}</tbody></table></div>`;
}
function scanList(scans) {
  return `<details class="panel re-panel re-scans"><summary>本地扫描版真题与 9 分达人索引 <small>${scans.length} 份</small></summary>
  ${scans.map(scan => `<details><summary>${esc(scan.title)}</summary><p>${esc(scan.reason)}</p>
    <code>${esc(localPath(scan.sourcePath))}</code>${scan.audioPaths.length ? `<details><summary>配套听力音频（${scan.audioPaths.length}）</summary>
    ${scan.audioPaths.map(path => `<code>${esc(localPath(path))}</code>`).join("")}</details>` : /\bTest \d+/i.test(scan.title) ? "<p>本地未找到本套配套 MP3。</p>" : ""}</details>`).join("")}</details>`;
}
function bindSupplements(section) {
  const body = section.querySelector("[data-supplement-body]");
  let loading;
  section.ontoggle = () => {
    if (!section.open || loading) return;
    body.textContent = "正在读取附卷目录…";
    loading = loadShard("supplements.json").then(({papers}) => {
      body.innerHTML = papers.map(paper => `<details data-supplement-paper="${esc(paper.id)}"><summary>${esc(paper.title)}</summary>
        <code>${esc(localPath(paper.sourcePath))}</code>
        ${["reading","writing"].filter(skill => paper[skill]?.length).map(skill => `<details data-supplement-pages="${skill}">
          <summary>${skills[skill]}原卷（${paper[skill].length} 页）</summary>
          ${paper[skill].map(page => `<div class="re-archive"><h3>${esc(pageLabel(page))}</h3>${page.text ? `<div class="re-copy" lang="en">${nativeText(page.text)}</div>` : ""}${originScan(page)}</div>`).join("")}</details>`).join("")}</details>`).join("");
      section.querySelector("[data-supplement-count]").textContent = papers.length + " 份";
    }).catch(() => { loading = undefined; body.textContent = "附卷目录暂时无法读取，请折叠后重试。"; });
  };
}
function skillState(book, number, skill) {
  const record = getState().attempts[paperKey(book.id, number, skill)];
  if (!record) return "";
  if (Number.isInteger(record.score)) return `最近 ${record.score}/40`;
  return record.completed ? "已完成" : "续练";
}
function testCard(book, test, skill) {
  const available = Object.keys(skills).filter(s => test.counts[s] && (!skill || s === skill));
  if (!available.length) return "";
  const missing = Object.keys(skills).filter(s => !test.counts[s] && !test.readOnly?.[s]);
  return `<article class="panel re-card"><header><h3>Test ${test.number}</h3></header><div class="re-card-actions">
    ${available.map(s => {
      const status = skillState(book, test.number, s);
      return `<a href="#/${paperRoute(book, test.number, s)}" data-paper-open="${s}">
        ${icon(symbols[s], 16)}<span>${skills[s]} <small>${test.counts[s]} ${s === "speaking" ? "部分" : "题"}</small></span>
        <b>${esc(status || "开始")}</b>${icon("right", 14)}</a>`;
    }).join("")}</div>${missing.length ? `<button class="re-quality-link" data-quality-book="${esc(book.id)}" data-quality-test="${test.number}">未开放 · ${missing.map(s => skills[s]).join("、")} ${icon("right",12)}</button>` : ""}</article>`;
}
function mountCatalog(root, library, essayOnly) {
  if (essayOnly) Object.assign(filters, {category:"essays", number:"", skill:"writing", search:""});
  else if (filters.category === "essays") Object.assign(filters, {category:"", number:"", skill:"", search:""});
  const numbers = [...new Set(library.books.map(book => book.number))].sort((a,b) => b - a);
  const gradedCount = library.books.flatMap(b => b.tests).reduce((sum,t) => sum + Number(t.counts.reading === 40) + Number(t.counts.listening === 40),0);
  root.innerHTML = `${titleBlock("剑雅真题库", `剑桥雅思 ${library.books.length} 册 · ${gradedCount} 套听读真题可作答、自动判分 · 历年大作文 ${library.essays.count} 题`)}
    <div class="panel re-filters">
      <label>考试类别<select data-paper-track>${options([["","全部类别"],["A","A 类 Academic"],["G","G 类 General"],["essays","历年大作文"]],filters.category)}</select></label>
      <label>书册<select data-paper-book>${options([["","全部书册"],...numbers.map(n => [n,"剑 " + n])],filters.number)}</select></label>
      <label>科目<select data-paper-skill>${options([["","全部科目"],...Object.entries(skills)],filters.skill)}</select></label>
      <label>关键词<input type="search" data-paper-search value="${esc(filters.search)}" placeholder="书名、Test、日期或话题"></label>
    </div><section data-paper-results aria-label="筛选结果"></section>
    <details class="panel re-panel re-quality" data-paper-quality><summary>导入质检报告与未开放项目</summary><div data-quality-body></div></details>
    <details class="panel re-panel re-scans" data-paper-supplements><summary>早期剑雅 G 类附卷 <small data-supplement-count></small></summary><div data-supplement-body></div></details>
    ${scanList(library.scans)}`;
  bindSupplements(root.querySelector("[data-paper-supplements]"));
  let revision = 0;
  const result = root.querySelector("[data-paper-results]");
  const quality = root.querySelector("[data-paper-quality]"), qualityBody = root.querySelector("[data-quality-body]");
  let requested, qualityLoad;
  function showQuality() {
    qualityLoad ??= loadShard(library.qualityReport).then(report => {
      const byBook = new Map(library.books.map(book => [book.id,book]));
      const issues = new Map();
      for (const issue of report.issues) {
        if (!issues.has(issue.book)) issues.set(issue.book,[]);
        issues.get(issue.book).push(issue);
      }
      const issueList = [...issues].map(([id,list]) => `<details data-quality-section="${esc(id)}"><summary>${esc(byBook.get(id)?.title || id)}（${list.length} 项）</summary>
        ${list.map(i => `<p data-quality-row="${esc(i.test)}"><b>${i.test ? `Test ${esc(i.test)} · ` : ""}${esc(skills[i.skill] || i.skill || "全册")}</b>　${esc(i.reason)}</p>`).join("")}</details>`).join("");
      qualityBody.innerHTML = verificationTable(report.verification,byBook) + (issueList || "<p>本次导入没有待处理的异常记录。</p>");
    }).catch(() => { qualityLoad = undefined; qualityBody.textContent = "暂时无法读取质检报告，请折叠后重试。"; });
    qualityLoad.then(() => {
      if (!requested || !root.isConnected) return;
      const section = [...qualityBody.children].find(d => d.dataset.qualitySection === requested.book);
      if (section) {
        section.open = true;
        const row = [...section.querySelectorAll("[data-quality-row]")].find(p => p.dataset.qualityRow === requested.test);
        (row || section).scrollIntoView({block:"center"});
      }
      requested = null;
    });
  }
  quality.ontoggle = () => { if (quality.open) showQuality(); };
  result.onclick = event => {
    const button = event.target.closest("[data-quality-book]");
    if (button) {
      requested = {book:button.dataset.qualityBook,test:button.dataset.qualityTest};
      quality.open = true; quality.scrollIntoView({block:"center"}); showQuality();
    }
  };
  function apply() {
    const run = ++revision;
    const {category, number, skill, search} = filters;
    const words = search.normalize("NFKC").trim().toLowerCase().split(/\s+/).filter(Boolean);
    const requestedTest = /\btest\s*(\d+)\b/i.exec(search);
    const matches = text => words.every(word => text.normalize("NFKC").toLowerCase().includes(word));
    root.querySelector("[data-paper-book]").disabled = category === "essays";
    const wantsEssays = (!category || category === "essays") && !number && (!skill || skill === "writing");
    const sections = [], earlyPractice = [], reference = [];
    for (const book of library.books) {
      if ((category && category !== book.category) || (number && +number !== book.number)) continue;
      const tests = book.tests.filter(test => {
        const available = Object.keys(skills).filter(s => test.counts[s] || test.readOnly?.[s]);
        return available.length && (!requestedTest || test.number === +requestedTest[1]) && (!skill || available.includes(skill)) && matches(
          [book.title, book.id, `剑${book.number}`, `剑 ${book.number}`, `Test ${test.number}`, book.category,
            book.category === "A" ? "Academic" : "General", ...available.map(s => skills[s]), ...(test.titles || [])].join(" "));
      });
      for (const test of tests) {
        for (const subject of Object.keys(test.readOnly || {})) {
          if (test.counts[subject] || (skill && skill !== subject)) continue;
          reference.push(`<a href="#/${paperRoute(book,test.number,subject)}" data-paper-readonly="${subject}">${icon(symbols[subject],16)} ${esc(paperTitle(book,test.number,subject))} ${icon("right",14)}</a>`);
        }
      }
      const cards = tests.map(test => testCard(book, test, skill)).join("");
      if (cards) (book.number <= 2 ? earlyPractice : sections).push(`<section class="re-book"><h2>${esc(book.title)}</h2>${book.sourceNote ? `<p class="re-caption">${esc(book.sourceNote)}</p>` : ""}
        <div class="re-cards">${cards}</div></section>`);
    }
    const essayCard = wantsEssays && category !== "essays" && !words.length && library.essays.count
      ? `<a class="panel re-essay-link" href="#/pastpapers/essays"><span>${icon("pen",20)} 历年雅思大作文真题</span>
        <b>2015–2020 · ${library.essays.count} 题 ${icon("right",14)}</b></a>` : "";
    const focused = !sections.length && (number || skill || words.length);
    const appendix = essayCard
      + (earlyPractice.length ? `<details class="panel re-panel re-early"${focused && !reference.length ? " open" : ""}><summary>剑 1–2 写作与口语练习</summary>${earlyPractice.join("")}</details>` : "")
      + (reference.length ? `<details class="panel re-panel re-early" data-paper-archive${focused ? " open" : ""}><summary>早期旧制与原书勘误参考卷（仅阅读，不计自动分） <small>${reference.length} 卷</small></summary><div class="re-reference-links">${reference.join("")}</div></details>` : "");
    // Mount the first books with the filters. Spread offscreen cards across frames
    // so parsing hundreds of inline icons never holds up the catalogue's first paint.
    const end = document.createElement("template");
    result.replaceChildren(end);
    function appendBooks(start) {
      if (revision !== run || !root.isConnected) return;
      const next = start + 2;
      end.insertAdjacentHTML("beforebegin", sections.slice(start, next).join(""));
      if (next < sections.length) requestAnimationFrame(() => appendBooks(next));
      else {
        end.insertAdjacentHTML("beforebegin", appendix);
        end.remove();
      }
    }
    appendBooks(0);
    if (wantsEssays && (category === "essays" || words.length) && library.essays.count) {
      result.insertAdjacentHTML("beforeend", '<p class="pageNote" data-essay-loading>正在读取大作文题目…</p>');
      loadShard(library.essays.shard).then(data => {
        if (revision !== run || !root.isConnected) return;
        result.querySelector("[data-essay-loading]")?.remove();
        const rows = data.essays.filter(e => matches([e.date,e.year,e.topic,e.prompt,"历年雅思大作文真题"].join(" ")));
        if (rows.length) result.insertAdjacentHTML("beforeend", `<section class="re-book"><h2>历年大作文 <small>${rows.length} 题</small></h2>
          <div class="re-essay-list">${rows.map(e => `<a class="panel re-essay" href="#/pastpapers/essays/${esc(e.id)}" data-paper-essay>
            <strong>${esc(e.date || e.year)}</strong><span>${esc(e.topic)}</span><p lang="en">${esc(e.prompt)}</p>
            ${icon("right",16)}</a>`).join("")}</div></section>`);
        if (!result.children.length) result.innerHTML = '<p class="pageNote">没有匹配的真题。</p>';
      }).catch(() => {
        if (revision === run && root.isConnected) result.querySelector("[data-essay-loading]").textContent = "大作文题目暂时无法读取，请刷新重试。";
      });
    } else if (!result.children.length) result.innerHTML = '<p class="pageNote">没有匹配的真题。</p>';
  }
  root.onchange = event => {
    const input = event.target;
    if (input.matches("[data-paper-track]")) {
      filters.category = input.value;
      if (filters.category === "essays") {
        root.querySelector("[data-paper-book]").value = filters.number = "";
        root.querySelector("[data-paper-skill]").value = filters.skill = "writing";
      }
    } else if (input.matches("[data-paper-book]")) filters.number = input.value;
    else if (input.matches("[data-paper-skill]")) filters.skill = input.value;
    else return;
    apply();
  };
  root.oninput = event => {
    if (event.target.matches("[data-paper-search]")) { filters.search = event.target.value; apply(); }
  };
  apply();
}

export function mountRealExams(container, [bookId, number, skill, question]) {
  if (!document.querySelector("[data-real-exams-css]")) {
    const css = document.createElement("link");
    Object.assign(css, {rel:"stylesheet",href:"/real-exams.css"});
    css.dataset.realExamsCss = "";
    document.head.append(css);
  }
  const root = document.createElement("div");
  root.className = "real-exams";
  root.innerHTML = '<p class="pageNote" role="status">正在打开剑雅真题库…</p>';
  container.replaceChildren(root);
  let disposed = false, cleanup;
  async function open() {
    const library = await loadRealExamIndex();
    if (disposed) return;
    if (!bookId || (bookId === "essays" && !number)) {
      mountCatalog(root, library, bookId === "essays");
      return;
    }
    if (bookId === "essays") {
      const data = await loadShard(library.essays.shard);
      if (disposed) return;
      const essay = data.essays.find(row => row.id === number);
      if (!essay) throw Error("未找到这道大作文");
      const title = `${essay.date || essay.year} · ${essay.topic}`;
      cleanup = mountWriting(root, {tasks:[{...essay,number:2}], title,
        key:"pastpaper:essay:" + essay.id, route:"pastpapers/essays/" + essay.id, category:"A", sourcePath:essay.sourcePath});
      return;
    }
    const book = library.books.find(row => row.id === bookId);
    const info = book?.tests.find(test => test.number === +number);
    if (!info?.counts[skill] && !info?.readOnly?.[skill]) throw Error("当前目录没有这个科目的试卷");
    const shard = await loadShard(book.shard);
    if (disposed) return;
    const test = shard.tests.find(row => row.number === +number);
    if (test?.readOnly?.[skill] && !info.counts[skill]) {
      const archive = test.readOnly[skill];
      const hasVocab = skill === "reading" || skill === "listening";
      const route = paperRoute(book, number, skill), title = paperTitle(book, number, skill);
      const reading = skill === "reading";
      const context = { page: skill, paperKey: hasVocab ? route : undefined };
      const text = reading && archive.pages.some(page => !page.text) ? await loadShard("archive-reading-text.json").catch(() => ({})) : {};
      if (disposed) return;
      context.text = archive.pages[0]?.text || text[archive.pages[0]?.figure] || Object.values(test.audioscripts || {})[0] || "";
      root.innerHTML = `${back}${titleBlock(title, "查阅原卷")}
        ${hasVocab ? '<div data-vocab-host></div>' : ""}
        ${reading ? vocabLensToggle() : skill === "listening" ? `<a class="miniAction" href="#/transcript/pastpapers/${esc(bookId)}/${number}/part/1">打开本卷 Audioscript 原文复盘页 →</a>` : ""}
        <section class="panel re-panel"><p>${esc(archive.reason)}</p><code>${esc(localPath(archive.sourcePath || book.sourcePath))}</code></section>
        ${archive.pages.map(p => `<section class="panel re-panel re-archive"><h2>${esc(pageLabel(p))}</h2>
          <div class="archive-text re-copy" lang="en">${nativeText(p.text || text[p.figure])}</div>${originScan(p)}</section>`).join("")}
        ${renderStudyLinks(context)}`;
      const stopDrawer = hasVocab && mountExamVocabDrawer(root.querySelector("[data-vocab-host]"), { paperKey: route, title });
      const stopLens = reading && mountVocabLens(root, {selector: ".archive-text", paperKey: route, title});
      cleanup = () => { if (stopDrawer) stopDrawer(); if (stopLens) stopLens(); };
      return;
    }
    const paper = test?.[skill];
    if (!paper) throw Error("缺少试卷内容");
    const meta = {key:paperKey(bookId, number, skill), title:paperTitle(book, number, skill),
      route:paperRoute(book, number, skill), category:book.category, sourcePath:paper.sourcePath || book.sourcePath,
      sourceNote:paper.sourceBook && paper.sourceBook !== book.id ? `本套${skills[skill]}与同册 G 类共用，题面取自 ${library.books.find(b => b.id === paper.sourceBook)?.title || paper.sourceBook}。` : ""};
    if (skill === "writing") cleanup = mountWriting(root, {...meta,tasks:paper.tasks});
    else if (skill === "speaking") cleanup = mountSpeaking(root, {...meta,parts:paper.parts});
    else cleanup = mountObjective(root, {library, book, info, skill, paper, meta, question});
  }
  open().catch(error => {
    if (!disposed) root.innerHTML = `${back}${titleBlock("无法打开真题", error.message)}<button class="btn" data-reload>重新加载</button>`;
    root.querySelector("[data-reload]")?.addEventListener("click", () => location.reload());
  });
  return () => { disposed = true; cleanup?.(); root.remove(); };
}
