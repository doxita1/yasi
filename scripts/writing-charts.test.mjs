import test from "node:test";
import assert from "node:assert/strict";
import { parseFragment } from "parse5";
import { writingBank } from "../public/output-content.js";
import { parseWritingChart, renderWritingCharts } from "../public/writing-charts.js";
import { renderWritingDiagram } from "../public/writing-diagrams.js";
import { phraseBank } from "../public/writing-phrases.js";

const bank = writingBank("all");
const charts = bank.filter(entry => entry.kind === "chart");
const weekly = Array.from({ length: 26 }, (_, i) => writingBank("academic", i + 1)[0]);
const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
const hasClass = (node, name) => attr(node, "class")?.split(/\s+/).includes(name);
const textOf = node => node.value ?? (node.childNodes || []).map(textOf).join("");

function nodes(root, match) {
  return (root.childNodes || []).flatMap(node => [
    ...(match(node) ? [node] : []), ...nodes(node, match),
  ]);
}

const pathNumbers = path => attr(path, "d").match(/-?\d+(?:\.\d+)?/g).map(Number);

// Recover the scale from the printed ticks and their gridlines, independently
// of the model. A correct tooltip alone cannot catch a misplaced point or bar.
function checkPlottedPositions(svg, table) {
  const line = attr(svg, "data-wc-plot") === "line";
  const grid = nodes(svg, n => hasClass(n, "wc-grid"));
  const tick = gridline => {
    const siblings = gridline.parentNode.childNodes;
    const label = siblings.slice(siblings.indexOf(gridline) + 1).find(n => n.tagName === "text");
    return { coord: pathNumbers(gridline)[line ? 1 : 0], value: Number(textOf(label)) };
  };
  const first = tick(grid[0]), last = tick(grid.at(-1));
  const project = value => first.coord + (value - first.value) / (last.value - first.value) * (last.coord - first.coord);
  for (const series of nodes(svg, n => attr(n, "data-wc-series") !== undefined)) {
    const path = line && pathNumbers(nodes(series, n => hasClass(n, "wc-stroke"))[0]);
    const marks = nodes(series, n => attr(n, "data-wc-row") !== undefined);
    for (const [i, mark] of marks.entries()) {
      const value = Number(table[attr(mark, "data-wc-row")][attr(mark, "data-wc-col")]);
      let actual;
      if (line) actual = path[2 * i + 1];
      else if (attr(mark, "data-wc-target") !== undefined) actual = pathNumbers(nodes(mark, n => hasClass(n, "wc-reference"))[0])[0];
      else {
        const bar = nodes(mark, n => hasClass(n, "wc-bar"))[0];
        actual = Number(attr(bar, "x")) + (value >= 0 ? Number(attr(bar, "width")) : 0);
      }
      assert.ok(Math.abs(actual - project(value)) < .025, "Drawn position for " + attr(mark, "aria-label"));
    }
    if (line) {
      const endpoint = nodes(series, n => hasClass(n, "wc-value"))[0];
      assert.equal(textOf(endpoint), attr(marks.at(-1), "data-wc-value"));
    }
  }
}

function auditTable(entry, key, figure) {
  const table = entry[key], { metrics } = parseWritingChart(entry, key);
  const expected = new Map(table.slice(1).flatMap((row, r) =>
    row.slice(1).map((raw, col) => [`${r + 1},${col + 1}`, String(raw)])));
  const model = new Map();
  for (const metric of metrics) {
    assert.ok(["line", "bar"].includes(metric.geometry));
    assert.ok(metric.unit && metric.categories.length && metric.series.length);
    for (const series of metric.series) for (const point of series.points) {
      const cell = `${point.row},${point.col}`;
      assert.ok(Number.isFinite(point.value));
      assert.equal(point.value, Number(expected.get(cell)), cell);
      assert.ok(!model.has(cell), cell + " appears twice in the model");
      model.set(cell, String(point.raw));
    }
  }
  assert.deepEqual(model, expected, entry.id + " parsed series");

  const rendered = new Map();
  const svgs = nodes(figure, node => node.tagName === "svg" && attr(node, "data-wc-plot") !== undefined);
  assert.equal(svgs.length, metrics.length);
  for (const svg of svgs) {
    checkPlottedPositions(svg, table);
    for (const mark of nodes(svg, node => attr(node, "data-wc-value") !== undefined)) {
      const cell = [attr(mark, "data-wc-row"), attr(mark, "data-wc-col")].join(",");
      const [row, col] = cell.split(",").map(Number);
      const raw = expected.get(cell);
      assert.ok(raw !== undefined, "Unexpected SVG point " + cell);
      assert.ok(!rendered.has(cell), "Duplicate SVG point " + cell);
      rendered.set(cell, attr(mark, "data-wc-value"));
      assert.equal(attr(mark, "tabindex"), "0", "Every plotted value accepts keyboard focus");
      assert.ok(attr(mark, "aria-label")?.includes(String(table[row][0])), cell + " lost its row label");
      const number = new RegExp("(?<![\\d.])" + raw.replaceAll(".", "\\.") + "(?![\\d.])");
      assert.match(attr(mark, "aria-label"), number, "Exact value in accessible label");
      const title = nodes(mark, node => node.tagName === "title")[0];
      assert.equal(textOf(title), attr(mark, "aria-label"));
      for (const printed of nodes(mark, node => node.tagName === "text")) {
        assert.equal(textOf(printed), raw, "Printed SVG value must preserve the source cell");
      }
    }
  }
  assert.deepEqual(rendered, expected, entry.id + " rendered cells");
}

for (const entry of [...charts, ...weekly]) {
  test(entry.id + " plots every cell of every source table exactly once", () => {
    const html = renderWritingCharts(entry);
    assert.equal(html, renderWritingCharts(entry), "Identical data should produce identical SVG");
    assert.doesNotMatch(html, /\b(?:NaN|Infinity|undefined)\b/);
    const figures = nodes(parseFragment(html), node => hasClass(node, "wc-figure"));
    const keys = ["table", "secondTable"].filter(key => entry[key]);
    assert.equal(figures.length, keys.length);
    keys.forEach((key, i) => auditTable(entry, key, figures[i]));
  });
}

test("enrolment and completion use independent units and scales", () => {
  const entry = charts.find(entry => entry.id === "a-learning-access");
  const { metrics } = parseWritingChart(entry);
  assert.equal(metrics.length, 2);
  assert.notEqual(metrics[0].unit, metrics[1].unit);
  assert.match(metrics[1].unit, /%/);
  for (const [i, metric] of metrics.entries()) {
    const points = metric.series.flatMap(series => series.points);
    assert.deepEqual(new Set(points.map(point => point.col)), new Set(i ? [2, 4] : [1, 3]));
  }
  assert.equal(parseWritingChart(weekly[21]).metrics.length, 2, "Weekly trip counts and percentages also split");
});

test("clinic targets are references scoped to each service", () => {
  const entry = charts.find(entry => entry.id === "a-clinic-waits");
  const [metric] = parseWritingChart(entry).metrics;
  assert.equal(metric.geometry, "bar");
  const target = metric.series.filter(series => series.target);
  assert.equal(target.length, 1);
  assert.deepEqual(target[0].points.map(p => p.value), entry.table.slice(1).map(row => Number(row[3])));
  const marks = nodes(parseFragment(renderWritingCharts(entry)), node => attr(node, "data-wc-target") !== undefined && attr(node, "data-wc-value") !== undefined);
  assert.equal(marks.length, entry.table.length - 1);
  assert.ok(marks.every(mark => attr(mark, "data-wc-col") === "3"));
});

test("trend lines preserve unequal intervals whether time runs across columns or down rows", () => {
  for (const [entry, interval] of [[charts.find(e => e.id === "a-library-visits"), 8 / 15], [weekly[25], 2 / 5]]) {
    const root = parseFragment(renderWritingCharts(entry));
    const [plot] = nodes(root, n => attr(n, "data-wc-plot") === "line");
    assert.ok(plot, entry.id);
    const path = nodes(plot, n => hasClass(n, "wc-stroke"))[0];
    const [start, , middle, , end] = pathNumbers(path);
    assert.ok(Math.abs((middle - start) / (end - start) - interval) < .0001);
  }
});

test("editing a source cell changes the model and its accessible SVG value", () => {
  const entry = structuredClone(charts[0]);
  entry.table[1][1] = "35.75";
  const figure = nodes(parseFragment(renderWritingCharts(entry)), node => hasClass(node, "wc-figure"))[0];
  auditTable(entry, "table", figure);
});

test("map cells follow reading order and process arrows preserve branches and return loops", () => {
  for (const entry of bank.filter(e => e.kind === "map")) {
    const root = parseFragment(renderWritingDiagram(entry));
    const plans = nodes(root, node => node.tagName === "svg");
    assert.equal(plans.length, entry.maps.length);
    plans.forEach((svg, i) => {
      const cells = nodes(svg, node => attr(node, "data-map-cell") !== undefined);
      assert.equal(cells.length, entry.maps[i].cells.length);
      cells.forEach((cell, j) => {
        const words = nodes(cell, n => n.tagName === "tspan").map(textOf).join(" ");
        assert.equal(words, entry.maps[i].cells[j]);
      });
    });
    assert.ok(textOf(root).includes(entry.proposal));
  }
  for (const entry of bank.filter(e => e.kind === "process")) {
    const root = parseFragment(renderWritingDiagram(entry));
    const edges = nodes(root, node => attr(node, "data-from") !== undefined)
      .map(node => [Number(attr(node, "data-from")), Number(attr(node, "data-to"))]);
    const expected = entry.steps.slice(1).map((_, i) => [entry.branchFrom?.[i + 1] ?? i, i + 1]);
    if (entry.loopTo !== undefined) expected.push([entry.steps.length - 1, entry.loopTo]);
    assert.deepEqual(edges, expected);
    for (const [stage, detail] of entry.steps) {
      assert.ok(textOf(root).includes(stage) && textOf(root).includes(detail));
    }
  }
});

test("all five genres offer distinct expressions, usage notes and the requested rhetorical functions", () => {
  const tabs = {
    chart: ["趋势上升", "趋势下降", "稳定与对比", "极值与占比"],
    process: ["起始与顺序", "被动与转化", "循环与终点"],
    map: ["方位表达", "改造与新建", "保留与拆除"],
    letter: ["开篇目的", "礼貌请求与说明", "规范收尾"],
    essay: ["破题立论", "让步与反驳", "举例与因果", "总结升华"],
  };
  const anchors = {
    chart: ["percentage points", "remained broadly stable", "accounted for the largest share"],
    process: ["Initially", "is filtered to remove", "is fed back into"],
    map: ["to the north-west of", "was converted into", "remained intact"],
    letter: ["I am writing to enquire about", "I would be grateful if you could", "I look forward to your reply"],
    essay: ["A more compelling consideration is", "This is particularly evident in", "On balance, I contend that"],
  };
  const expressions = new Set();
  assert.deepEqual(new Set(Object.keys(phraseBank)), new Set(Object.keys(tabs)));
  for (const [kind, groups] of Object.entries(phraseBank)) {
    assert.deepEqual(groups.map(g => g.label), tabs[kind]);
    for (const { phrases } of groups) {
      assert.ok(phrases.length > 0);
      for (const { en, note } of phrases) {
        assert.match(en, /^[A-Za-z][A-Za-z ,.’'-]*$/);
        assert.match(note, /\p{Script=Han}/u);
        assert.doesNotMatch(note, /[<>\uFFFD]|TODO|TBD/);
        assert.equal(note, note.trim());
        const normalized = en.toLowerCase().replace(/[^a-z]+/g, " ").trim();
        assert.ok(!expressions.has(normalized), en + " appears more than once");
        expressions.add(normalized);
      }
    }
    const options = groups.flatMap(g => g.phrases.map(phrase => phrase.en));
    for (const anchor of anchors[kind]) assert.ok(options.some(en => en.includes(anchor)), anchor);
  }
});
