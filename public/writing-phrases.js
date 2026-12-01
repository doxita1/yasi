import { esc, icon } from "./icons.js";

function group(label, pairs) {
  return { label, phrases: pairs.map(([en, note]) => ({ en, note })) };
}

export const phraseBank = {
  chart: [
    group("趋势上升", [
      ["rose steadily", "数值持续上升、增速较平稳时使用。"],
      ["more than doubled", "期末值超过期初值的两倍时使用。"],
      ["grew at a faster rate than", "比较增长速度，后接另一组数据。"],
      ["the increase was most pronounced in", "后接增幅最明显的类别或时期。"],
    ]),
    group("趋势下降", [
      ["fell by several percentage points", "比较两个百分比，按图中差值替换 several。"],
      ["declined to", "后接下降后的数值，保留原单位。"],
      ["ended the period below its initial level", "比较首尾，期间可以有波动。"],
      ["the decline was particularly marked in", "后接降幅尤其明显的组别或时期。"],
    ]),
    group("稳定与对比", [
      ["remained broadly stable", "整体持平，容许小幅波动。"],
      ["narrowly exceeded", "后接略低的一方，突出差距很小。"],
      ["had overtaken", "回看已发生的反超，可用 by 引出观察年份。"],
      ["followed a similar pattern", "两组走势相近时使用，数值可以不同。"],
    ]),
    group("极值与占比", [
      ["accounted for the largest share", "说明某类别在整体中的占比最高。"],
      ["represented just under half of", "接总体，表示占比略低于一半。"],
      ["peaked at", "后接峰值，可再注明出现的时间。"],
      ["the lowest figure was recorded for", "后接数值最低的类别。"],
    ]),
  ],
  process: [
    group("起始与顺序", [
      ["Initially,", "放在句首，引出图示的第一步。"],
      ["Subsequently,", "引出后续步骤，适合另起一句。"],
      ["once this stage is complete,", "前一步完成后，接主句说明下一步。"],
      ["at the same time,", "图中两条支线同时进行时使用。"],
    ]),
    group("被动与转化", [
      ["passes through", "以材料为主语，后接经过的设备或部位。"],
      ["is filtered to remove", "后接滤掉的杂质，交代过滤目的。"],
      ["is converted into", "以原料为主语，后接转化得到的产物。"],
      ["is separated from", "后接被分离的另一种物质。"],
    ]),
    group("循环与终点", [
      ["is fed back into", "后接回流的设备或生产环节。"],
      ["the cycle begins again", "用在物料或生物回到起点时。"],
      ["is ready for distribution", "说明产品已完成加工，即将分发。"],
      ["the process ends with", "后接名词或动名词，点明最后一步。"],
    ]),
  ],
  map: [
    group("方位表达", [
      ["to the north-west of", "后接参照物，定位其西北方向的另一处设施。"],
      ["along the eastern boundary", "描述沿场地东侧边界延伸的布局。"],
      ["at the junction of", "后接两条相交的道路。"],
      ["on the opposite side of", "后接道路或河流，说明设施位于另一侧。"],
    ]),
    group("改造与新建", [
      ["was converted into", "建筑主体保留，但其用途发生变化。"],
      ["was built on the site of", "从新建筑写起，后接原址上的旧设施。"],
      ["was extended towards", "后接扩建方向或作为参照的地点。"],
      ["was added alongside", "写新增设施，后接与之并排的原有设施。"],
    ]),
    group("保留与拆除", [
      ["remained intact", "原有设施保留完整时使用。"],
      ["made way for", "从被取代的旧设施写起，后接新设施。"],
      ["was relocated to", "设施仍存在，后接搬迁后的地点。"],
      ["was demolished", "用于建筑被拆除，可以接时间或地点。"],
    ]),
  ],
  letter: [
    group("开篇目的", [
      ["I am writing to enquire about", "正式询问，后接希望了解的事项。"],
      ["I am writing to express my concern about", "正式反映问题，后接具体情形。"],
      ["I am writing in response to", "答复已有来信、通知或广告。"],
      ["I was wondering if you would like to", "邀请熟人时语气温和，后接活动。"],
    ]),
    group("礼貌请求与说明", [
      ["I would be grateful if you could", "正式提出请求，后接动词原形。"],
      ["Would it be possible to", "询问安排是否可行，整句用问号收尾。"],
      ["The reason I ask is that", "接完整分句，说明提出请求的缘由。"],
      ["Would you mind letting me know", "礼貌请对方告知，后接想确认的细节。"],
    ]),
    group("规范收尾", [
      ["I look forward to your reply.", "正式书信中表示期待回音。"],
      ["Please let me know what you think.", "写给熟人时邀请对方回应建议。"],
      ["Yours faithfully,", "正式信中以 Dear Sir or Madam 开头时使用，署名另起一行。"],
      ["Yours sincerely,", "正式信中已用姓名称呼对方时使用，署名另起一行。"],
    ]),
  ],
  essay: [
    group("破题立论", [
      ["Much depends on whether", "引出判断成立的条件，后接完整分句。"],
      ["I would argue that", "提出可以用论据支持的立场。"],
      ["A useful distinction is between", "后接两个并列概念，界定讨论范围。"],
      ["The central question is whether", "把争议聚焦到一个可以论证的问题。"],
    ]),
    group("让步与反驳", [
      ["While it is understandable that", "先交代对方的理由，再用主句回应。"],
      ["A more compelling consideration is", "引入权衡后更重要的因素。"],
      ["This argument assumes that", "指出对方论证赖以成立的前提。"],
      ["This does not necessarily mean that", "承认前面的事实，质疑由此推出的结论。"],
    ]),
    group("举例与因果", [
      ["This is particularly evident in", "后接能具体体现上一观点的情境。"],
      ["One reason for this is that", "接完整分句，解释前述现象的一个原因。"],
      ["This can in turn lead to", "说明因果链的下一环，后接结果。"],
      ["A case in point is", "补入一个能直接支撑上文的实例。"],
    ]),
    group("总结升华", [
      ["On balance, I contend that", "权衡多个理由后重申自己的判断。"],
      ["Taken together, these considerations suggest that", "综合前文论据，给出与之相称的结论。"],
      ["For these reasons, I would favour", "后接所支持的选项或做法。"],
      ["The priority, therefore, should be to", "在建议类题目中指出应优先采取的行动。"],
    ]),
  ],
};

const genres = { chart: "图表题", process: "流程图", map: "地图题", letter: "G 类书信", essay: "Task 2 议论文" };
let toolboxNumber = 0;

function phraseButton({ en, note }) {
  return `<button type="button" class="wp-chip" data-phrase-insert="${esc(en)}">
    <span lang="en" data-phrase-en>${esc(en)}</span>
    <span data-phrase-note>${esc(note)}</span><span class="wp-add" aria-hidden="true">+</span>
  </button>`;
}

export function mountPhraseToolbox(host, kind, onInsert) {
  const groups = phraseBank[kind];
  if (!groups) return;
  const id = `writing-phrases-${++toolboxNumber}`;
  const tabMarkup = groups.map(({ label }, index) =>
    `<button type="button" role="tab" id="${id}-tab-${index}" aria-selected="${index === 0}"
      aria-controls="${id}-panel-${index}" tabindex="${index === 0 ? 0 : -1}">${esc(label)}</button>`
  ).join("");
  const panels = groups.map(({ phrases }, index) =>
    `<div role="tabpanel" id="${id}-panel-${index}" aria-labelledby="${id}-tab-${index}" ${index ? "hidden" : ""}>
      ${phrases.map(phraseButton).join("")}</div>`
  ).join("");
  host.innerHTML = `<details class="wp-toolbox" open data-phrase-kind="${esc(kind)}">
    <summary><span class="wp-icon">${icon("words", 18)}</span><strong>学术表达工具箱</strong>
      <span class="wp-genre">${esc(genres[kind])}</span>${icon("down", 16)}</summary>
    <div class="wp-body"><p class="wp-hint">点击表达插入光标处，选中文字可直接替换。</p>
      <div role="tablist" aria-label="${esc(genres[kind])}表达分类">${tabMarkup}</div>
      ${panels}<span class="wd-sr-only" role="status"></span></div>
  </details>`;
  const box = host.firstElementChild;
  const tabs = Array.from(box.querySelectorAll('[role="tab"]'));
  const panelNodes = box.querySelectorAll('[role="tabpanel"]');
  function selectTab(current) {
    tabs.forEach((tab, index) => {
      const selected = tab === current;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panelNodes[index].hidden = !selected;
    });
  }
  box.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-phrase-insert")) {
      const phrase = button.dataset.phraseInsert;
      onInsert(phrase);
      box.querySelector('[role="status"]').textContent = `已插入 ${phrase}`;
    } else if (tabs.includes(button)) {
      selectTab(button);
    }
  });
  box.addEventListener("keydown", event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    let next;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
}
