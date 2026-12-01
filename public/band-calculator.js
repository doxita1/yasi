import { icon } from "./icons.js";
import { RAW_SCORE_TABLES, rawScoreToBand, roundHalfBand } from "./score-bands.js";
import { getState, subscribe, updateProfile } from "./sync.js";

const subjects = {
  listening: { title: "听力", glyph: "headphones", links: [["listening", "听力精练"], ["dictation", "词汇听写"]] },
  reading: { title: "阅读", glyph: "book", links: [["reading", "限时阅读"], ["synonyms", "同义替换"]] },
  writing: { title: "写作", glyph: "pen", links: [["writing", "写作训练"]] },
  speaking: { title: "口语", glyph: "mic", links: [["speaking", "口语训练"]] },
};
const objective = ["listening", "reading"];
const productive = ["writing", "speaking"];
const presets = [6, 6.5, 7, 7.5, 8, 8.5];
const bandText = n => n.toFixed(1);
const validBand = (n, min = 0) => Number.isInteger(n * 2) && typeof n === "number" && n >= min && n <= 9;

export function nextRawBand(mode, correct) {
  const band = rawScoreToBand(mode, correct);
  const next = RAW_SCORE_TABLES[mode].find(row => row.band > band);
  return next ? { band: next.band, raw: next.min, extra: next.min - correct } : null;
}

function threshold(band, currentSum) {
  const sum = Math.max(0, (band - 0.25) * 4);
  return { band, sum, delta: Math.max(0, sum - currentSum) };
}

function skillLifts(skill, scenario, from) {
  if (objective.includes(skill)) {
    const mode = skill === "reading" ? scenario.readingMode : "listening";
    return RAW_SCORE_TABLES[mode].filter(row => row.band > from).map(({ band: to, min: raw }) =>
      ({ skill, from, to, gain: to - from, raw, extra: raw - scenario[skill] }));
  }
  return Array.from({ length: 2 * (9 - from) }, (_, i) => {
    const gain = (i + 1) / 2;
    return { skill, from, to: from + gain, gain, raw: null, extra: null };
  });
}

// For each attainable sum keep the plan with the fewest unmeasured output
// steps, then the fewest extra correct answers, then the fewest changed skills.
// Visiting each band threshold (including skipped low bands) also handles
// jumps where a greedy next-half-band choice misses a cheaper combination.
function prescriptionFor(scenario, bands, delta) {
  if (!delta) return [];
  let paths = new Map([[0, { lifts: [], output: 0, marks: 0 }]]);
  for (const [skill, band] of Object.entries(bands)) {
    const choices = skillLifts(skill, scenario, band);
    const next = new Map(paths);
    for (const [gain, path] of paths) {
      if (gain >= delta) continue;
      for (const lift of choices) {
        const sum = gain + lift.gain;
        const output = path.output + (lift.extra === null ? lift.gain * 2 : 0);
        const marks = path.marks + (lift.extra ?? 0);
        const best = next.get(sum);
        if (!best || output < best.output || (output === best.output &&
          (marks < best.marks || (marks === best.marks && path.lifts.length + 1 < best.lifts.length)))) {
          next.set(sum, { lifts: [...path.lifts, lift], output, marks });
        }
      }
    }
    paths = next;
  }
  const gain = Math.min(...[...paths.keys()].filter(value => value >= delta));
  return paths.get(gain).lifts.sort((a, b) => (a.extra ?? Infinity) - (b.extra ?? Infinity));
}

export function calculateBandScenario(scenario) {
  const { listening, reading, readingMode, writing, speaking, target } = scenario;
  if (!["reading_a", "reading_g"].includes(readingMode) || !validBand(writing, 4) ||
    !validBand(speaking, 4) || !validBand(target)) throw new RangeError("请检查科目分数与目标分。");
  const bands = {
    listening: rawScoreToBand("listening", listening),
    reading: rawScoreToBand(readingMode, reading),
    writing, speaking,
  };
  const sum = Object.values(bands).reduce((a, b) => a + b, 0);
  const average = sum / 4, overall = roundHalfBand(average);
  const goal = threshold(target, sum);
  return {
    bands, sum, average, overall, next: overall === 9 ? null : threshold(overall + 0.5, sum),
    target: goal, prescription: prescriptionFor(scenario, bands, goal.delta),
  };
}

// A submitted short exercise can inform a scenario, but scaling it to 40 is
// an estimate. Preserve its actual numerator and denominator for the learner.
export function readBandRecords(store, readingMode = "reading_a") {
  const chosen = {}, rank = {};
  const track = readingMode === "reading_g" ? "general" : "academic";
  function offer(skill, correct, total, detail, level, time) {
    if (!Number.isInteger(correct) || !Number.isInteger(total) ||
      total <= 0 || total > 40 || correct < 0 || correct > total) return;
    const source = total === 40 && level !== 0 ? "record" : "estimate";
    const priority = source === "record" ? 2 : level;
    if (rank[skill] && (rank[skill].priority > priority ||
      (rank[skill].priority === priority && rank[skill].time >= time))) return;
    rank[skill] = { priority, time };
    chosen[skill] = { value: Math.round(40 * correct / total), correct, total, source, detail };
  }
  for (const [key, run] of Object.entries(store?.attempts || {})) {
    if (run?.completed !== true || run.planTransfer) continue;
    const stamp = run.completedAt || run.timestamp || run.updatedAt;
    const time = (typeof stamp === "number" ? stamp : Date.parse(stamp)) || 0;
    if (key.startsWith("placement:")) {
      for (const skill of objective) {
        if (skill === "reading" && track !== "academic") continue;
        const section = run.sections?.[skill];
        if (section?.answered > 0 && section.answered <= section.total)
          offer(skill, section.correct, section.answered, "定级小测", 0, time);
      }
      continue;
    }
    const paper = /^pastpaper:cam\d+-([ag]):\d+:(listening|reading)$/.exec(key);
    if (paper) {
      if (paper[2] === "listening" || (paper[1] === "g") === (track === "general"))
        offer(paper[2], run.score, run.total, "真题试卷", 1, time);
      continue;
    }
    const mock = /^mock:\d+:(shared|academic|general):(listening|reading)$/.exec(key);
    if (run.mock || mock) {
      const skill = run.skill ?? mock?.[2];
      if (objective.includes(skill) && (skill !== "reading" || (run.track ?? mock?.[1]) === track) && run.graded === 40)
        offer(skill, run.correct, run.graded, "分科模考", 1, time);
      continue;
    }
    if (run.labArea === "listening" || key.startsWith("input:listening:"))
      offer("listening", run.correct, run.graded, "听力精练", 1, time);
    if ((run.readingSet || run.labArea === "reading") && run.track === track)
      offer("reading", run.correct, run.graded, "限时阅读", 1, time);
  }
  return chosen;
}

function practiceLinks(skill) {
  return subjects[skill].links.map(([route, label]) =>
    `<a href="#/${route}">${label}${icon("right", 12)}</a>`).join("");
}

function skillCard(skill) {
  const { title, glyph } = subjects[skill], raw = objective.includes(skill);
  return `<section class="bcSkill">
    <header><label for="bc-${skill}">${icon(glyph, 17)}${title}</label><small data-bc-source="${skill}"></small></header>
    ${skill === "reading" ? '<div class="bcModes" role="group" aria-label="阅读类别"><button type="button" data-bc-mode="reading_a">A 类 · Academic</button><button type="button" data-bc-mode="reading_g">G 类 · General Training</button></div>' : ""}
    <div class="bcSkillValue">
      <div><strong data-bc-value="${skill}"></strong><span>${raw ? " / 40 题" : " Band"}</span></div>
      ${raw ? `<b data-bc-band="${skill}"></b>` : ""}
    </div>
    <div class="bcSlider"><button type="button" data-bc-step="${skill}" data-direction="-1" aria-label="降低${title}${raw ? "正确题数" : "分数"}">−</button>
      <input type="range" id="bc-${skill}" data-bc-field="${skill}" min="${raw ? 0 : 4}" max="${raw ? 40 : 9}" step="${raw ? 1 : 0.5}" aria-describedby="bc-tip-${skill}">
      <button type="button" data-bc-step="${skill}" data-direction="1" aria-label="提高${title}${raw ? "正确题数" : "分数"}">+</button></div>
    <p class="bcSkillHint" id="bc-tip-${skill}"></p>
    <div class="bcLinks">${practiceLinks(skill)}</div>
  </section>`;
}

function pathHtml(result, scenario) {
  const { target, prescription } = result;
  if (!target.delta) return `<div class="bcMet">${icon("check", 21)}<strong>已达到目标 ${bandText(target.band)}</strong></div>
    <p>当前四科合计 ${bandText(result.sum)} 分。对照申请要求，再逐项核对单科最低分。</p>`;
  const lifts = prescription.map(({ skill, from, to, raw, extra, gain }) => {
    const { title } = subjects[skill];
    const detail = extra === null ? `分 ${gain * 2} 个半分台阶练习` : `多答对 ${extra} 题，达到 ${raw} / 40`;
    return `<li><strong>${title}　${bandText(from)} → ${bandText(to)}</strong><span>${detail}</span>
      <div class="bcLinks">${practiceLinks(skill)}</div></li>`;
  }).join("");
  const output = productive.filter(skill => scenario[skill] < 9);
  const alternative = !output.length ? "" : target.delta <= 0.5
    ? `保持其他科目不变，${output.map(skill => subjects[skill].title).join("或")}提高 0.5 分也可达到 ${bandText(target.band)}。`
    : `也可从${output.map(skill => subjects[skill].title).join("或")}开始，每提高 0.5 分，四科总和的差距就缩小 0.5 分。`;
  return `<ol class="bcLifts">${lifts}</ol>
    ${alternative ? `<p class="bcAlternative">${alternative}</p>` : ""}
    <details class="bcMethod"><summary>路径如何选择？</summary><p>先取够到目标的最小总增分，优先用听读补足。在写说所需增分相同的组合中，选听读额外答对题数最少的方案。这里比较的是分数与题数，实际练习时间因人而异。</p></details>`;
}

export function mountBandCalculator(root) {
  const profile = getState().profile, savedTarget = Number(profile.targetBand);
  const scenario = {
    listening: 28, reading: 30, readingMode: profile.track === "general" ? "reading_g" : "reading_a",
    writing: 6.5, speaking: 6.5, target: validBand(savedTarget) ? savedTarget : 7,
  };
  const targetOptions = target => [...new Set([...presets, target])].sort((a, b) => a - b)
    .map(n => `<option value="${n}">${bandText(n)}</option>`).join("");
  let records = {}, lastActionWasSave = false;
  let previousTarget = scenario.target, previousMinimum = profile.minBand;
  root.innerHTML = `<section class="bc panel" data-band-calculator aria-labelledby="bc-title">
    <header class="bcHeader"><div><h2 id="bc-title" tabindex="-1">四科算分与提分路径</h2>
      <p>调节单科成绩，看看哪几道题能让总分进一档。</p></div>
      <button class="bcButton" type="button" data-bc-load>${icon("review", 15)}从我的记录载入</button></header>
    <div class="bcSummary">
      <div class="bcOverall"><span>折算总分</span><strong data-bc-overall></strong></div>
      <div class="bcArithmetic"><strong>四科均分 <b data-bc-average></b></strong>
        <span data-bc-equation></span><span data-bc-next></span></div>
      <div class="bcTarget"><label for="bc-target">目标总分</label>
        <div><select id="bc-target" data-bc-field="target">${targetOptions(scenario.target)}</select>
          <button class="bcButton" type="button" data-bc-save aria-describedby="bc-minimum-change">保存为目标分</button></div></div>
    </div>
    <p class="bcMinimum" id="bc-minimum-change" data-bc-minimum></p>
    <div class="bcStatus" data-bc-status role="status"></div>
    <div class="bcWorkspace"><div class="bcSkills">${Object.keys(subjects).map(skillCard).join("")}</div>
      <section class="bcPath"><header>${icon("target", 21)}<h3>目标提分路径</h3></header>
        <p class="bcTargetLine" data-bc-target-line></p><div data-bc-path></div></section>
    </div>
    <footer class="bcFoot"><p><strong>总分进位</strong> 均分取最近的整分或半分，尾数 .25 进至 .5，.75 进至下一整数。</p>
      <p><strong>听读估分</strong> 正确题数按参考区间换算，具体分界随试卷难度浮动。</p></footer>
  </section>`;
  const find = selector => root.querySelector(selector);
  const notice = find("[data-bc-status]");
  const control = skill => find(`[data-bc-field="${skill}"]`);
  function render() {
    const result = calculateBandScenario(scenario);
    for (const [skill, band] of Object.entries(result.bands)) {
      const value = scenario[skill], raw = objective.includes(skill);
      const input = control(skill);
      input.value = String(value);
      input.setAttribute("aria-valuetext", raw ? `答对 ${value} 题，参考 Band ${bandText(band)}` : bandText(band));
      find(`[data-bc-value="${skill}"]`).textContent = raw ? value : bandText(value);
      const record = records[skill];
      find(`[data-bc-source="${skill}"]`).textContent = record?.source === "record" ? "真实记录" : "模拟估算";
      let hint;
      if (raw) {
        const mode = skill === "listening" ? skill : scenario.readingMode;
        const next = nextRawBand(mode, value);
        find(`[data-bc-band="${skill}"]`).textContent = "Band " + bandText(band);
        hint = next ? `距 ${bandText(next.band)} 还需多对 ${next.extra} 题（${next.raw}/40）。` : "已达最高参考分 9.0。";
      } else {
        hint = band === 9 ? "已达单科最高分。" : "提高 0.5 分，四科均分增加 0.125。";
      }
      const provenance = record ? ` ${record.detail} ${record.correct}/${record.total}${record.source === "estimate" ? "，按比例折算" : ""}。` : "";
      find(`#bc-tip-${skill}`).textContent = hint + provenance;
      for (const step of root.querySelectorAll(`[data-bc-step="${skill}"]`))
        step.disabled = step.dataset.direction === "1" ? value >= Number(input.max) : value <= Number(input.min);
    }
    for (const toggle of root.querySelectorAll("[data-bc-mode]"))
      toggle.setAttribute("aria-pressed", String(toggle.dataset.bcMode === scenario.readingMode));
    control("target").value = String(scenario.target);
    const minimum = Number(getState().profile.minBand);
    find("[data-bc-minimum]").textContent = minimum > scenario.target
      ? `保存后，单项最低分也将从 ${bandText(minimum)} 调至 ${bandText(scenario.target)}。` : "";
    find("[data-bc-overall]").textContent = bandText(result.overall);
    find("[data-bc-average]").textContent = result.average.toFixed(3);
    find("[data-bc-equation]").textContent =
      `(${Object.values(result.bands).map(bandText).join(" + ")}) ÷ 4`;
    const next = result.next;
    find("[data-bc-next]").textContent = next ?
      `下一档 ${bandText(next.band)} 需四科合计 ${bandText(next.sum)} 分（均分 ${(next.sum / 4).toFixed(2)}）。` : "已达到最高总分 9.0。";
    find("[data-bc-target-line]").textContent =
      `目标 ${bandText(result.target.band)} 需合计 ${bandText(result.target.sum)} 分，当前 ${bandText(result.sum)} 分${result.target.delta ? `，还差 ${bandText(result.target.delta)} 分。` : "。"}`;
    find("[data-bc-path]").innerHTML = pathHtml(result, scenario);
  }
  function input(event) {
    const field = event.target.dataset.bcField;
    if (!field) return;
    // The plan form has its own preview and save status.
    event.stopPropagation();
    lastActionWasSave = false;
    scenario[field] = Number(event.target.value);
    delete records[field];
    notice.textContent = "";
    render();
  }
  function click(event) {
    const button = event.target.closest("button");
    if (!button) return;
    lastActionWasSave = button.hasAttribute("data-bc-save");
    if (button.hasAttribute("data-bc-load")) {
      records = readBandRecords(getState(), scenario.readingMode);
      const skills = Object.keys(records);
      for (const skill of skills) scenario[skill] = records[skill].value;
      notice.textContent = skills.length ? "已载入" + skills.map(s => subjects[s].title).join("、") + "，各科下方可查看成绩来源。"
        : "暂无对应的听读成绩。完成定级、专项练习或分科模考后，可在此载入。";
    } else if (button.hasAttribute("data-bc-save")) {
      const targetBand = scenario.target, minBand = getState().profile.minBand;
      const lowerMinimum = minBand > targetBand;
      updateProfile(lowerMinimum ? { targetBand, minBand: targetBand } : { targetBand });
      notice.textContent = getState().syncStatus === "storage-error" ? "目标分保存失败，请重试。" :
        `目标总分已保存为 ${bandText(targetBand)}。${lowerMinimum ? "单项最低分已一并调至 " + bandText(targetBand) + "。" : ""}`;
    } else if (button.dataset.bcMode) {
      if (scenario.readingMode === button.dataset.bcMode) return;
      scenario.readingMode = button.dataset.bcMode;
      delete records.reading;
      notice.textContent = "";
    } else if (button.dataset.bcStep) {
      const skill = button.dataset.bcStep, field = control(skill);
      scenario[skill] += Number(field.step) * Number(button.dataset.direction);
      delete records[skill];
      notice.textContent = "";
    }
    render();
  }
  root.addEventListener("input", input);
  root.addEventListener("click", click);
  const unsubscribe = subscribe(({ profile, syncStatus }) => {
    if (lastActionWasSave && syncStatus === "storage-error") notice.textContent = "目标分保存失败，请重试。";
    const target = Number(profile.targetBand);
    if (target === previousTarget && profile.minBand === previousMinimum) return;
    // Account sync can settle after the view paints. Keep an in-progress
    // simulation, but let a still-untouched goal follow the saved profile.
    if (validBand(target) && scenario.target === previousTarget) {
      scenario.target = target;
      control("target").innerHTML = targetOptions(target);
    }
    previousTarget = target;
    previousMinimum = profile.minBand;
    render();
  });
  render();
  return () => {
    unsubscribe();
    root.removeEventListener("input", input);
    root.removeEventListener("click", click);
  };
}
