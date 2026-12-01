import { esc, icon } from "./icons.js";

export const grammarCategories = [
  { id: "emphasis", label: "强调与倒装" },
  { id: "clauses", label: "从句与精简" },
  { id: "contrast", label: "让步与对比" },
  { id: "objective", label: "学术客观表达" },
];

export const grammarPatterns = [
  {
    id: "negative-inversion", category: "emphasis", title: "否定副词前置倒装", cue: "Not only … but also",
    formula: "Not only did [measure] reduce [cost], but it also improved [outcome].",
    basic: "The new bus lane cut journey times and made buses more reliable.",
    upgraded: "Not only did the new bus lane cut journey times, but it also made the service more reliable.",
    highlights: ["Not only did", "but it also"],
    scene: "Task 2 论证", note: "把 Not only 提到句首，助动词放在主语前，第二分句用正常语序。Seldom 和 Rarely 开头也用部分倒装。",
  },
  {
    id: "not-until", category: "emphasis", title: "时间倒装", cue: "Not until …",
    formula: "Not until [event] did [group] notice [change].",
    basic: "The researchers noticed the pattern only after they compared the winter records.",
    upgraded: "Not until the researchers compared the winter records did they notice the pattern.",
    highlights: ["Not until", "did they notice"],
    scene: "阅读长难句", note: "先读完时间从句，再找主句。主句里的 did 移到主语前，时间从句保留正常语序。",
  },
  {
    id: "participle-clause", category: "clauses", title: "分词作状语", cue: "Sealed in …",
    formula: "Sealed in [container], the samples remained [condition] throughout [period].",
    basic: "The samples were sealed in glass tubes, so they stayed dry during transport.",
    upgraded: "Sealed in glass tubes, the samples remained dry throughout the journey.",
    highlights: ["Sealed in glass tubes"],
    scene: "Task 1 流程", note: "分词短语和主句共用主语。样本被密封，用过去分词；若主语主动执行动作用现在分词。",
  },
  {
    id: "relative-clause", category: "clauses", title: "非限制性定语从句", cue: "Neither of which …",
    formula: "The survey covered two [areas], neither of which had [facility].",
    basic: "The survey covered two districts. There was no public library in either district.",
    upgraded: "The survey covered two districts, neither of which had a public library.",
    highlights: ["neither of which"],
    scene: "阅读长难句", note: "neither of which 回指前面的两项。若要补充整件事的后果，可在逗号后接 which accounts for 和结果。",
  },
  {
    id: "it-cleft", category: "emphasis", title: "强调句", cue: "It is … that …",
    formula: "It is [factor] that accounts for [difference].",
    basic: "Access to childcare explains the difference in working hours between the two groups.",
    upgraded: "It is access to childcare that accounts for the difference in working hours between the two groups.",
    highlights: ["It is", "that accounts for"],
    scene: "Task 2 论证", note: "把需要突出的因素放在 It is 与 that 之间。去掉强调框架后，剩余成分仍能组成完整句子。",
  },
  {
    id: "what-clause", category: "clauses", title: "名词性主语从句", cue: "What … is …",
    formula: "What [group] need most is [resource].",
    basic: "A reliable evening bus service is the thing these workers need most.",
    upgraded: "What these workers need most is a reliable evening bus service.",
    highlights: ["What these workers need most", "is"],
    scene: "Task 2 论证", note: "What 从句整体作主语，is 后放需要强调的资源或结论。先读到从句末尾，再找主句的系动词。",
  },
  {
    id: "whereas-contrast", category: "contrast", title: "并列对比", cue: "Whereas / While",
    formula: "Whereas [group] preferred [option], [other group] tended to choose [alternative].",
    basic: "Most urban households preferred smaller homes, but most rural households chose larger ones.",
    upgraded: "Whereas most urban households preferred smaller homes, most rural households opted for larger ones.",
    highlights: ["Whereas", "most rural households"],
    scene: "阅读长难句", note: "用 Whereas 或 While 并列比较两组对象。把同一个比较维度放在两个分句中对应的位置。",
  },
  {
    id: "compact-concession", category: "contrast", title: "紧凑让步结构", cue: "Albeit / Notwithstanding",
    formula: "[Measure] improved [outcome], albeit at [cost].",
    basic: "The service reached more villages, but it cost a great deal to run.",
    upgraded: "The service reached more villages, albeit at considerable operating cost.",
    highlights: ["albeit at considerable operating cost"],
    scene: "Task 2 论证", note: "albeit 后接简短限定语，交代代价或程度。把让步放在开头时，可用 Notwithstanding 加名词短语。",
  },
  {
    id: "conditional-inversion", category: "emphasis", title: "虚拟条件倒装", cue: "Were … to / Had …",
    formula: "Were [authority] to introduce [measure], [group] could [benefit].",
    basic: "If the council added an evening bus, more shift workers could get home safely.",
    upgraded: "Were the council to introduce an evening bus, more shift workers could get home safely.",
    highlights: ["Were the council to introduce", "could"],
    scene: "Task 2 论证", note: "Were 加主语和不定式，设想将来的情形。回看过去，用 Had 加主语和过去分词，结果分句用 could have 或 would have 加过去分词。",
  },
  {
    id: "impersonal-evaluation", category: "objective", title: "形式主语客观评价", cue: "It is widely contended that …",
    formula: "It is widely contended that [measure] alone cannot [achieve the goal].",
    basic: "Many people argue that lower fares alone cannot persuade drivers to leave their cars at home.",
    upgraded: "It is widely contended that lower fares alone cannot persuade drivers to leave their cars at home.",
    highlights: ["It is widely contended that"],
    scene: "Task 2 论证", note: "It 先占主语位置，that 从句再展开观点。widely 涉及观点的流行程度，使用时要有相应依据。",
  },
  {
    id: "passive-process", category: "objective", title: "被动语态描述流程", cue: "Once filtered …",
    formula: "Once filtered, the solution is transferred to [vessel] for [next step].",
    basic: "Workers filter the solution and then move it to a second tank for cooling.",
    upgraded: "Once filtered, the solution is transferred to a second tank for cooling.",
    highlights: ["Once filtered", "is transferred"],
    scene: "Task 1 流程", note: "两步操作都围绕溶液展开。Once 提示先后顺序，主句的被动语态让读者继续跟踪同一种物质。",
  },
  {
    id: "dash-appositive", category: "objective", title: "同位语与破折号", cue: "A trend that …",
    formula: "The shift towards [change]—a trend that has reshaped [sector]—is especially clear in [place].",
    basic: "Households are getting smaller, especially in cities. This trend has changed the kinds of homes people need.",
    upgraded: "The shift towards smaller households—a trend that has reshaped housing demand—is especially clear in cities.",
    highlights: ["—a trend that has reshaped housing demand—"],
    scene: "阅读长难句", note: "破折号内的同位语解释前面的变化。阅读时先跳过这段插入语，找到主语 The shift 与主句谓语 is。",
  },
];

let stylesheet;
function loadStylesheet() {
  stylesheet ??= new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/grammar-cheatsheet.css";
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      stylesheet = undefined;
      reject(new Error("Grammar stylesheet unavailable"));
    };
    document.head.append(link);
  });
  return stylesheet;
}

function highlightStructure(pattern) {
  let start = 0;
  const fragments = [];
  for (const phrase of pattern.highlights) {
    const offset = pattern.upgraded.indexOf(phrase, start);
    if (offset < 0) continue;
    fragments.push(esc(pattern.upgraded.slice(start, offset)), "<mark>" + esc(phrase) + "</mark>");
    start = offset + phrase.length;
  }
  return fragments.join("") + esc(pattern.upgraded.slice(start));
}

async function copyTemplate(field) {
  try {
    await navigator.clipboard.writeText(field.textContent);
  } catch {
    // Some browsers only support copying the current selection. Keep the
    // template selected if copying is blocked so it can still be copied by hand.
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(field);
    selection.removeAllRanges();
    selection.addRange(range);
    if (!document.execCommand("copy")) throw new Error("Clipboard unavailable");
    selection.removeAllRanges();
  }
}

function patternHtml(pattern) {
  const index = grammarPatterns.indexOf(pattern) + 1;
  return `<article class="gc-card" data-grammar-pattern="${pattern.id}" aria-labelledby="gc-current-title">
    <header class="gc-card-head">
      <div class="gc-card-title"><span class="gc-position" aria-label="句型 ${index}，共 12 个">${String(index).padStart(2, "0")} / 12</span>
        <h3 id="gc-current-title">${esc(pattern.title)}</h3></div>
      <span class="gc-scene" aria-label="适用场景">${icon("pen", 13)}${esc(pattern.scene)}</span>
    </header>
    <div class="gc-basic"><p class="gc-label"><b lang="en">Band 6.0</b><span>原句</span></p>
      <p lang="en" class="gc-source-text">${esc(pattern.basic)}</p></div>
    <div class="gc-upgrade"><p class="gc-label"><b lang="en">Band 7.5+</b><span>升格改写</span></p>
      <p lang="en" class="gc-upgrade-text">${highlightStructure(pattern)}</p></div>
    <div class="gc-formula-box"><div class="gc-formula-head"><h4>结构公式</h4>
      <button type="button" data-grammar-copy>${icon("stack", 15)}复制模板句</button></div>
      <p lang="en" data-grammar-formula>${esc(pattern.formula).replace(/\[[^\]]+\]/g, slot => "<i>" + slot + "</i>")}</p>
      <p class="gc-note">${esc(pattern.note)}</p>
      <p role="status" class="gc-feedback" data-grammar-copy-status></p>
    </div>
  </article>`;
}

export async function mountGrammarCheatsheet(panel, trigger) {
  await loadStylesheet();
  if (!panel.isConnected) return;
  panel.className = "gc-sheet";
  panel.innerHTML = `<header class="gc-mast">
      <div><p class="gc-kicker">雅思写作 / 阅读</p><h2>12 大高分句型速查卡</h2></div>
      <div class="gc-tabs" role="tablist" aria-label="句型分类">${grammarCategories.map(({ id, label }) =>
        `<button type="button" role="tab" id="gc-tab-${id}" aria-controls="gc-tabpanel" data-grammar-filter="${id}">${label}</button>`
      ).join("")}</div>
    </header>
    <div class="gc-body" role="tabpanel" id="gc-tabpanel">
      <div class="gc-index"><h3>本类句型</h3><div data-grammar-index role="group" aria-label="本类句型"></div></div>
      <div id="gc-detail" data-grammar-detail></div>
    </div>`;
  const tabs = [...panel.querySelectorAll("[data-grammar-filter]")];
  const tabpanel = panel.querySelector("[role=tabpanel]");
  const index = panel.querySelector("[data-grammar-index]");
  const detail = panel.querySelector("[data-grammar-detail]");

  function showPattern(pattern) {
    for (const button of index.children) {
      button.setAttribute("aria-pressed", String(button.dataset.grammarPick === pattern.id));
    }
    detail.innerHTML = patternHtml(pattern);
  }
  function showCategory(tab) {
    for (const other of tabs) {
      other.setAttribute("aria-selected", String(other === tab));
      other.tabIndex = other === tab ? 0 : -1;
    }
    tabpanel.setAttribute("aria-labelledby", tab.id);
    const patterns = grammarPatterns.filter(pattern => pattern.category === tab.dataset.grammarFilter);
    index.innerHTML = patterns.map(pattern => `<button type="button" data-grammar-pick="${pattern.id}" aria-controls="gc-detail">
        <strong>${esc(pattern.title)}</strong><span lang="en">${esc(pattern.cue)}</span></button>`).join("");
    showPattern(patterns[0]);
  }
  showCategory(tabs[0]);

  panel.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-grammar-filter")) showCategory(button);
    if (button.hasAttribute("data-grammar-pick")) {
      showPattern(grammarPatterns.find(pattern => pattern.id === button.dataset.grammarPick));
    }
    if (button.hasAttribute("data-grammar-copy")) {
      const status = detail.querySelector("[data-grammar-copy-status]");
      try {
        await copyTemplate(detail.querySelector("[data-grammar-formula]"));
        status.textContent = "模板句已复制。";
      } catch {
        status.textContent = "请选中模板句并使用系统复制功能。";
      }
    }
  });
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      trigger.click();
      trigger.focus();
      return;
    }
    const current = tabs.indexOf(event.target);
    if (current < 0) return;
    let next;
    if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    showCategory(tabs[next]);
    tabs[next].focus();
  });
}
