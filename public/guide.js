import { esc, icon } from "./icons.js";
import { getState, saveGuideChecklist, subscribe } from "./sync.js";
import {
  GUIDE_CHAPTERS, GUIDE_CHECKLIST, GUIDE_ROADMAPS, GUIDE_PITFALLS, GUIDE_FAQS,
  RAW_SCORE_TABLES, calculateOverallBand, rawScoreToBand,
} from "./guide-data.js";

const skills = [
  ["listening", "听力"], ["reading", "阅读"], ["writing", "写作"], ["speaking", "口语"],
];
const rawModes = [["listening", "听力"], ["reading_a", "A 类阅读"], ["reading_g", "G 类阅读"]];
const profileLabels = { zero: "零基础", cet4: "四级通过", cet6: "六级水平", sprint: "30 天冲刺" };
const bands = Array.from({ length: 19 }, (_, index) => index / 2);
const routeFor = (chapter) => "#/guide/" + chapter.id;

function guideLinks(links = []) {
  if (!links.length) return "";
  return '<div class="guideLinks">' + links.map(({ label, route }) =>
    `<a href="${esc(route)}">${esc(label)}${icon("arrow", 15)}</a>`
  ).join("") + "</div>";
}

function hero() {
  return `<header class="guideCover">
    <div class="guideCoverArt" aria-hidden="true"></div>
    <div class="guideCoverCopy">
      <p class="guideKicker" lang="en">IELTS Starter Handbook</p>
      <h1>雅思新手指南</h1>
      <p class="guideCoverIntro">从选对考试到走进考场，按自己的起点安排第一轮备考。</p>
      <div class="guideCoverActions">
        <a href="#/plan">${icon("calendar", 16)}制定备考计划</a>
        <a href="#/guide/scoring">${icon("chart", 16)}估算雅思分数</a>
      </div>
      <a class="guideCoverProgress" href="#/guide/examday">
        <progress data-guide-meter max="${GUIDE_CHECKLIST.length}" value="0" aria-label="新手准备完成进度"></progress>
        <span data-guide-progress></span>${icon("right", 14)}
      </a>
    </div>
  </header>`;
}

function chapterNav(chapter) {
  return `<nav data-guide-nav class="guideNav" aria-label="手册章节">${GUIDE_CHAPTERS.map(entry =>
    `<a href="${routeFor(entry)}"${entry === chapter ? ' aria-current="page"' : ""}>${esc(entry.label)}</a>`
  ).join("")}</nav>`;
}

function chapterFooter(index) {
  const before = GUIDE_CHAPTERS[index - 1], after = GUIDE_CHAPTERS[index + 1];
  return `<nav class="guideFooter" aria-label="章节翻页">
    ${before ? `<a href="${routeFor(before)}">${icon("left", 17)}<span>上一章<strong>${esc(before.label)}</strong></span></a>` : ""}
    ${after ? `<a class="guideNext" href="${routeFor(after)}"><span>下一章<strong>${esc(after.label)}</strong></span>${icon("right", 17)}</a>` : ""}
  </nav>`;
}

function contentTable({ headers, rows }) {
  return `<table class="guideTable guideCompare"><thead><tr>${headers.map(name => `<th scope="col">${esc(name)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([name, ...cells]) => `<tr><th scope="row">${esc(name)}</th>${cells.map((value, index) =>
      `<td><span class="guideCellName" aria-hidden="true">${esc(headers[index + 1])}</span>${esc(value)}</td>`
    ).join("")}</tr>`).join("")}</tbody></table>`;
}

function sectionCard(section, index) {
  const timeline = section.kind === "timeline";
  const subjectIcon = ["headphones", "book", "pen", "mic"][index];
  const listTag = timeline ? "ol" : "ul";
  return `<section class="guideCard guideLong">
    <h3>${section.kind === "subject" ? icon(subjectIcon, 22) : ""}${esc(section.title)}</h3>
    ${(section.body || []).map(paragraph => `<p>${esc(paragraph)}</p>`).join("")}
    ${section.table ? contentTable(section.table) : ""}
    ${section.items?.length ? `<${listTag} class="${timeline ? "guideTimeline" : "guideList"}">${section.items.map(({ title, detail }) =>
      `<li><strong>${esc(title)}</strong><p>${esc(detail)}</p></li>`
    ).join("")}</${listTag}>` : ""}
    ${guideLinks(section.links)}
  </section>`;
}

function sourceLinks(sources) {
  if (!sources?.length) return "";
  return `<aside class="guideSources" aria-label="本章官方参考"><strong>官方参考</strong>
    ${sources.map(({ label, url }) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span aria-hidden="true"> ↗</span></a>`).join("")}
  </aside>`;
}

function rawReference() {
  const lookup = (mode, band) => {
    const row = RAW_SCORE_TABLES[mode].find(entry => entry.band === band);
    if (!row) return "—";
    return row.min === row.max ? row.min : `${row.min}–${row.max}`;
  };
  return `<details class="guideReference"><summary>查看完整正确题数对照表</summary>
    <table class="guideTable"><thead><tr><th scope="col">Band</th>${rawModes.map(([, label]) => `<th scope="col">${label}</th>`).join("")}</tr></thead>
    <tbody>${bands.filter(band => rawModes.some(([mode]) => lookup(mode, band) !== "—")).reverse().map(band =>
      `<tr><th scope="row">${band.toFixed(1)}</th>${rawModes.map(([mode]) => `<td>${lookup(mode, band)}</td>`).join("")}</tr>`
    ).join("")}</tbody></table>
  </details>`;
}

function calculators() {
  return `<div data-band-mount></div><div class="guideCalculators" data-guide-calculators>
    <section class="guideCard guideCalculator"><h3>雅思四科总分计算器</h3>
      <div class="guideBands">${skills.map(([id, label]) => `<label>${label}
        <select data-band="${id}">${bands.map(band => `<option value="${band}"${band === 6 ? " selected" : ""}>${band.toFixed(1)}</option>`).join("")}</select>
      </label>`).join("")}</div>
      <div class="guideResult" aria-live="polite" aria-atomic="true">
        <div><span>预估总分</span><strong data-overall></strong></div>
        <p data-overall-rule></p>
      </div>
      <p class="guideCalcNote" data-band-tip></p>
    </section>
    <section class="guideCard guideCalculator"><h3>听读正确题数估分器</h3>
      <div class="guideSwitch" role="group" aria-label="估分科目">${rawModes.map(([id, label], index) =>
        `<button type="button" data-raw-mode="${id}" aria-pressed="${index === 0}">${label}</button>`
      ).join("")}</div>
      <div class="guideRawInputs"><label>正确题数 <input type="number" data-raw-number min="0" max="40" step="1" value="30"> / 40</label>
        <input type="range" data-raw-range min="0" max="40" step="1" value="30" aria-label="调整正确题数"></div>
      <div class="guideRawResult" aria-live="polite" aria-atomic="true">参考分数 <strong data-raw-band></strong></div>
      <p class="guideCalcNote">官方参考线随试题难度浮动，临界处相差约 1 题就可能跨档。4.0 以下仅作练习估算，答对 0 题按练习分 0 计算。</p>
      ${rawReference()}
    </section>
  </div>`;
}

function bindCalculators(root, events) {
  const selects = [...root.querySelectorAll("[data-band]")];
  const calculate = () => {
    const { average, overall, nextBand, neededHalfPoints, ruleText } = calculateOverallBand(...selects.map(select => Number(select.value)));
    root.querySelector("[data-overall]").textContent = overall.toFixed(1);
    root.querySelector("[data-overall-rule]").textContent = `四科平均 ${average}。 ${ruleText}`;
    root.querySelector("[data-band-tip]").textContent = nextBand === null
      ? "已达到最高总分 9.0。"
      : `要达到 ${nextBand.toFixed(1)}，四科分数合计还需提高 ${(neededHalfPoints / 2).toFixed(1)} 分。可分配到一科或多科。`;
  };
  selects.forEach(select => select.addEventListener("change", calculate, events));
  calculate();

  let mode = rawModes[0][0];
  const number = root.querySelector("[data-raw-number]"), range = root.querySelector("[data-raw-range]");
  const result = root.querySelector("[data-raw-band]");
  const updateRaw = correct => {
    range.value = number.value = String(correct);
    result.textContent = rawScoreToBand(mode, correct).toFixed(1);
  };
  const toggles = root.querySelectorAll("[data-raw-mode]");
  toggles.forEach(button => button.addEventListener("click", () => {
    mode = button.dataset.rawMode;
    toggles.forEach(toggle => toggle.setAttribute("aria-pressed", String(toggle === button)));
    updateRaw(Number(range.value));
  }, events));
  range.addEventListener("input", () => updateRaw(Number(range.value)), events);
  number.addEventListener("input", () => {
    if (number.value === "") result.textContent = "—";
    else updateRaw(Math.max(0, Math.min(40, Math.round(number.valueAsNumber))));
  }, events);
  number.addEventListener("blur", () => {
    if (number.value === "") updateRaw(Number(range.value));
  }, events);
  updateRaw(Number(range.value));
}

function checklist() {
  const groups = [...new Set(GUIDE_CHECKLIST.map(item => item.group))];
  return `<section class="guideCard" data-guide-checklist>
    <div class="guideSectionTools"><h3>12 项新手准备与考前必查清单</h3><button type="button" class="guideTextBtn" data-guide-reset>重置清单</button></div>
    <p class="guideCheckProgress" data-guide-check-progress role="status"></p>
    <div class="guideCheckGroups">${groups.map(group => `<fieldset><legend>${esc(group)}</legend>
      ${GUIDE_CHECKLIST.filter(item => item.group === group).map(({ id, title, detail, route }) =>
        `<div class="guideCheckRow"><label><input type="checkbox" data-guide-check="${esc(id)}"><span><strong>${esc(title)}</strong><small>${esc(detail)}</small></span></label>
        ${route ? `<a class="guideCheckLink" href="${esc(route)}" aria-label="前往：${esc(title)}">${icon("arrow", 17)}</a>` : ""}</div>`
      ).join("")}</fieldset>`).join("")}</div>
  </section>`;
}

function bindChecklist(root, events) {
  const boxes = [...root.querySelectorAll("[data-guide-check]")];
  const reset = root.querySelector("[data-guide-reset]");
  const progress = root.querySelector("[data-guide-progress]");
  const meter = root.querySelector("[data-guide-meter]");
  const localProgress = root.querySelector("[data-guide-check-progress]");
  const reflect = ({ guideChecklist: checked = {} }) => {
    const count = GUIDE_CHECKLIST.filter(({ id }) => checked[id] === true).length;
    const text = `已完成 ${count} / ${GUIDE_CHECKLIST.length} 项新手准备`;
    if (progress.textContent !== text) {
      progress.textContent = text;
      meter.value = count;
      if (localProgress) localProgress.textContent = text;
    }
    if (reset) reset.disabled = count === 0;
    boxes.forEach(box => { box.checked = checked[box.dataset.guideCheck] === true; });
  };
  boxes.forEach(box => box.addEventListener("change", () => {
    const checked = { ...getState().guideChecklist };
    if (box.checked) checked[box.dataset.guideCheck] = true;
    else delete checked[box.dataset.guideCheck];
    saveGuideChecklist(checked);
  }, events));
  reset?.addEventListener("click", () => saveGuideChecklist({}), events);
  reflect(getState());
  return subscribe(reflect);
}

function profilePanel(profile) {
  return `<div class="guideProfileHeading"><h4>${esc(profile.label)}</h4><p>${esc(profile.target)} · ${esc(profile.duration)}</p></div>
    <div class="guideProfilePlan"><section><h5>${icon("clock", 17)}每日时间分配</h5>
      <dl class="guideDaily">${profile.daily.map(({ title, detail }) =>
        `<div><dt>${esc(title)}</dt><dd>${esc(detail)}</dd></div>`
      ).join("")}</dl></section>
      <section><h5>${icon("flag", 17)}三个阶段目标</h5><ol class="guideTimeline">${profile.phases.map(({ title, detail }) =>
        `<li><strong>${esc(title)}</strong><p>${esc(detail)}</p></li>`
      ).join("")}</ol></section></div>
    <p class="guideRhythm"><strong>练习节奏</strong>${esc(profile.rhythm)}</p>
    ${guideLinks(profile.links)}`;
}

function roadmap() {
  return `<div data-guide-roadmaps><section class="guideCard">
    <h3>按起点选择备考方案</h3>
    <div class="guideSwitch guideProfiles" role="tablist" aria-label="选择备考起点">${GUIDE_ROADMAPS.map((profile, index) =>
      `<button type="button" role="tab" id="guide-profile-${esc(profile.id)}" aria-controls="guide-profile-panel" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-profile="${esc(profile.id)}">${esc(profileLabels[profile.id])}</button>`
    ).join("")}</div>
    <div data-profile-panel id="guide-profile-panel" role="tabpanel" aria-labelledby="guide-profile-${esc(GUIDE_ROADMAPS[0].id)}" tabindex="0">${profilePanel(GUIDE_ROADMAPS[0])}</div></section>
    <section class="guidePitfalls"><h3>8 大新手避坑</h3>
      <div>${GUIDE_PITFALLS.map(({ wrong, right, label, route }) =>
        `<article class="guideTrap guideLong"><div><span>${icon("close", 14)}误区</span><h4>${esc(wrong)}</h4></div>
          <div><span>${icon("check", 14)}正确做法</span><p>${esc(right)}</p>${guideLinks([{ label, route }])}</div></article>`
      ).join("")}</div></section></div>`;
}

function bindRoadmap(root, events) {
  const buttons = [...root.querySelectorAll("[data-profile]")];
  const panel = root.querySelector("[data-profile-panel]");
  function select(index) {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-selected", String(i === index));
      button.tabIndex = i === index ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", buttons[index].id);
    panel.innerHTML = profilePanel(GUIDE_ROADMAPS[index]);
  }
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => select(index), events);
    button.addEventListener("keydown", event => {
      const last = buttons.length - 1;
      const next = { ArrowRight: index === last ? 0 : index + 1,
        ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      buttons[next].focus();
    }, events);
  });
}

function faq() {
  return `<section class="guideCard guideFaq">
    <div class="guideFaqTools"><label>${icon("search", 18)}<input type="search" data-faq-search aria-label="搜索常见问题" placeholder="搜索问题或关键词"></label>
      <span data-faq-count role="status"></span></div>
    ${GUIDE_FAQS.map(({ id, question, answer }) =>
      `<details data-faq-id="${esc(id)}"><summary>${esc(question)}${icon("down", 18)}</summary><p>${esc(answer)}</p></details>`
    ).join("")}
    <p class="guideFaqEmpty" data-faq-empty hidden>换个关键词试试，例如“拼写”或“备考”。</p>
  </section>`;
}

function bindFaq(root, item, events) {
  const entries = [...root.querySelectorAll("[data-faq-id]")];
  const input = root.querySelector("[data-faq-search]");
  const filter = () => {
    const terms = input.value.trim().toLocaleLowerCase().split(/\s+/u);
    let matched = 0;
    GUIDE_FAQS.forEach(({ question, answer, keywords }, index) => {
      const searchable = `${question} ${answer} ${keywords}`.toLocaleLowerCase();
      entries[index].hidden = !terms.every(term => searchable.includes(term));
      if (!entries[index].hidden) matched++;
    });
    root.querySelector("[data-faq-count]").textContent = `匹配 ${matched} / ${entries.length} 问`;
    root.querySelector("[data-faq-empty]").hidden = matched > 0;
  };
  input.addEventListener("input", filter, events);
  filter();
  const target = entries.find(entry => entry.dataset.faqId === item);
  if (target) {
    target.open = true;
    target.querySelector("summary").focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  }
}

export function mountGuide(container, { section, item, mountBandCalculator } = {}) {
  const chapter = GUIDE_CHAPTERS.find(entry => entry.id === section) || GUIDE_CHAPTERS[0];
  const index = GUIDE_CHAPTERS.indexOf(chapter);
  const widget = { scoring: calculators, examday: checklist, roadmap, faq }[chapter.id];
  container.innerHTML = `<div class="guide" data-guide-section="${chapter.id}">${hero()}${chapterNav(chapter)}
    <header class="guideChapterHead"><div class="guideFolio">第 ${index + 1} 章 <span>/ ${GUIDE_CHAPTERS.length}</span></div>
      <h2>${esc(chapter.title)}</h2><p>${esc(chapter.intro)}</p></header>
    ${widget ? widget() : ""}
    ${chapter.sections.map(sectionCard).join("")}
    ${sourceLinks(chapter.sources)}${chapterFooter(index)}
  </div>`;
  const root = container.firstElementChild;
  const controller = new AbortController();
  const events = { signal: controller.signal };
  const unmountCalculator = chapter.id === "scoring" ? mountBandCalculator?.(root.querySelector("[data-band-mount]")) : null;
  if (chapter.id === "scoring") bindCalculators(root, events);
  if (chapter.id === "roadmap") bindRoadmap(root, events);
  if (chapter.id === "faq") bindFaq(root, item, events);
  const unsubscribe = bindChecklist(root, events);
  return () => {
    unmountCalculator?.();
    unsubscribe();
    controller.abort();
  };
}
