// A mark keeps its original table address even when time runs across columns.
// The same parsed point supplies its coordinates, value label and accessible name.
const months = "January February March April May June July August September October November December".split(" ");
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

function timeValue(label) {
  if (/^\d{1,4}$/.test(label)) return Number(label);
  const month = months.indexOf(label);
  return month < 0 ? NaN : month + 1;
}

function chronological(labels) {
  const times = labels.map(timeValue);
  return times.length >= 3 && times.every((v, i) => Number.isFinite(v) && (!i || v > times[i - 1]));
}

function unitFor(header) {
  if (header.includes("%")) return "%";
  if (header.includes("£")) return "£";
  return header.match(/\(([^)]*)\)/)?.[1] || "count";
}

function axisUnit(unit, headers) {
  const names = headers.join(" ");
  if (unit === "%") return /completed/i.test(names) ? "Completion rate (%)" : "Share (%)";
  if (unit === "£") return "Cost (£)";
  if (/enrolled/i.test(names)) return "Students enrolled";
  if (/\bvisits\b/i.test(names)) return "Visits";
  if (unit === "count") return names === "Trips" ? "Trips" : "Number";
  return unit[0].toUpperCase() + unit.slice(1);
}

function metricLabel(unit, headers) {
  if (unit === "%") return headers.some(s => /completed/i.test(s)) ? "结业率 (%)" : "占比 (%)";
  if (headers.some(s => /enrolled/i.test(s))) return "招生人数";
  return headers.join(" ") === "Trips" ? "出行次数" : axisUnit(unit, headers);
}

function seriesName(header) {
  const year = header.match(/^(\d{4})(?:\s|$)/);
  return year ? year[1] : header.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

export function parseWritingChart(entry, tableKey = "table") {
  const table = entry?.[tableKey];
  if (!Array.isArray(table) || table.length < 2 || !Array.isArray(table[0]) || table[0].length < 2) return null;
  const [header, ...rows] = table;
  if (!rows.every(row => Array.isArray(row) && row.length === header.length &&
    row.slice(1).every(v => (typeof v === "number" || typeof v === "string") && String(v).trim() && Number.isFinite(Number(v))))) return null;

  const rowLabels = rows.map(row => String(row[0]));
  const title = (tableKey === "table" ? entry.tableTitle : entry.secondTableTitle) || entry.title;
  const groups = new Map();
  header.slice(1).forEach((name, i) => {
    const unit = unitFor(String(name));
    if (!groups.has(unit)) groups.set(unit, []);
    groups.get(unit).push(i + 1);
  });
  const point = (row, col) => ({ row, col, value: Number(table[row][col]), raw: String(table[row][col]) });
  const metrics = Array.from(groups, ([unit, cols]) => {
    const headers = cols.map(col => String(header[col]));
    const colLabels = headers.map(seriesName);
    const timeAcross = chronological(colLabels);
    const timeDown = /^(year|month)$/i.test(header[0]) && chronological(rowLabels);
    const categories = timeAcross ? colLabels : rowLabels;
    const geometry = timeAcross || timeDown ? "line" : "bar";
    const series = timeAcross ? rowLabels.map((label, i) => ({
      label, target: false, points: cols.map(col => point(i + 1, col)),
    })) : cols.map((col, i) => ({
      label: colLabels[i], target: /^target\b/i.test(headers[i]), points: rows.map((_, r) => point(r + 1, col)),
    }));
    const axis = timeAcross ? (/^\d{4}$/.test(colLabels[0]) ? "Year" : "Month") : String(header[0]);
    const override = groups.size === 1 && (tableKey === "table" ? entry.axisUnit : entry.secondAxisUnit);
    return { label: metricLabel(unit, headers), unit: override || axisUnit(unit, headers),
      geometry, categories, axis, series };
  });
  return { title, metrics };
}

function scaleFor(series) {
  const values = series.flatMap(s => s.points.map(p => p.value));
  const min = Math.min(0, ...values), max = Math.max(0, ...values);
  const rough = (max - min || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * power >= rough) || 10) * power;
  const low = Math.floor(min / step), high = Math.max(low + 1, Math.ceil(max / step));
  const ticks = Array.from({ length: high - low + 1 }, (_, i) => Number(((i + low) * step).toPrecision(12)));
  return { ticks, fraction: v => (v - low * step) / ((high - low) * step) };
}

const coordinate = n => Number(n.toFixed(2));
const strokes = ["", "7 3", "2 3", "10 3 2 3"];
function marker(shape, x, y, r) {
  if (shape === 0) return `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  if (shape === 1) return `<rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}"/>`;
  if (shape === 2) return `<path d="M${x} ${y-r-1}l${r+1} ${r+1}l-${r+1} ${r+1}l-${r+1} -${r+1}Z"/>`;
  return `<path d="M${x} ${y-r-1}l${r+1} ${2*r+1}h-${2*r+2}Z"/>`;
}

function patternId(prefix, i) { return `${prefix}-fill-${i}`; }

function patterns(prefix, series) {
  return "<defs>" + series.map((s, i) => {
    if (s.target || i % 4 === 0) return "";
    const hatch = ["", '<path d="M-2 2l4 -4M0 6l6 -6M4 8l4 -4"/>',
      '<circle cx="3" cy="3" r=".9" stroke="none" fill="var(--surface)"/>', '<path d="M0 3h6"/>'][i % 4];
    return `<pattern id="${patternId(prefix, i)}" patternUnits="userSpaceOnUse" width="6" height="6" data-wc-color="${i % 4}"><rect width="6" height="6" fill="var(--wc-series)"/><g stroke="var(--surface)" stroke-width=".85">${hatch}</g></pattern>`;
  }).join("") + "</defs>";
}

function fillFor(prefix, i) {
  return i % 4 === 0 ? "var(--wc-series)" : `url(#${patternId(prefix, i)})`;
}

function legend(metric, prefix) {
  return `<div class="wc-legend" role="group" aria-label="图例">${metric.series.map((s, i) => {
    let swatch;
    if (s.target) swatch = '<path class="wc-reference" d="M1 7h24"/>';
    else if (metric.geometry === "line") swatch = `<path class="wc-stroke" stroke-dasharray="${strokes[i % 4]}" d="M1 7h24"/><g class="wc-marker">${marker(i % 4, 13, 7, 3)}</g>`;
    else swatch = `<rect x="2" y="3" width="22" height="8" rx="1" fill="${fillFor(prefix,i)}"/>`;
    return `<button type="button" data-wc-legend="${i}" data-wc-color="${i % 4}" aria-pressed="true" lang="en"><svg aria-hidden="true" width="26" height="14" viewBox="0 0 26 14">${swatch}</svg>${escape(s.label)}</button>`;
  }).join("")}</div>`;
}

function dataMark(metric, series, i, point, body) {
  const sign = metric.unit.includes("%") ? "%" : "";
  const name = `${series.label} · ${metric.categories[i]} · ${point.raw}${sign}`;
  return `<g class="wc-point" tabindex="0" role="img" data-wc-row="${point.row}" data-wc-col="${point.col}" data-wc-value="${escape(point.raw)}"${series.target ? ' data-wc-target' : ''} aria-label="${escape(name)}"><title>${escape(name)}</title>${body}</g>`;
}

// Closely ranked series can end only a pixel apart. Keep their printed end
// values in rank order, with a short leader to each original coordinate.
function labelPositions(ys, top, bottom) {
  const sorted = ys.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  let edge = top - 15;
  for (const point of sorted) {
    point.position = Math.max(point.y, edge + 15);
    edge = point.position;
  }
  edge = bottom + 15;
  const positions = [];
  for (const point of sorted.reverse()) {
    edge = Math.min(point.position, edge - 15);
    positions[point.index] = edge;
  }
  return positions;
}

function lineChart(metric) {
  const { categories, series } = metric;
  const scale = scaleFor(series), top = 12, bottom = 143, left = 43, right = 361;
  const y = v => coordinate(bottom - (bottom - top) * scale.fraction(v));
  const times = categories.map(timeValue);
  const xs = times.map(t => coordinate(left + (right - left) * (t - times[0]) / (times.at(-1) - times[0])));
  const ends = labelPositions(series.map(s => y(s.points.at(-1).value)), top, bottom);
  const grid = scale.ticks.map(t => `<path class="wc-grid" d="M${left} ${y(t)}H${right}"/><text class="wc-axis" x="${left-9}" y="${y(t)+4}" text-anchor="end">${t}</text>`).join("");
  const axis = categories.map((v, i) => `<text class="wc-axis" x="${xs[i]}" y="${bottom+19}" text-anchor="middle">${escape(v)}</text>`).join("");
  const lines = series.map((s, i) => {
    const coords = s.points.map((p, j) => [xs[j], y(p.value)]);
    const path = coords.map(([x, cy], j) => `${j ? "L" : "M"}${x} ${cy}`).join("");
    const end = coords.at(-1)[1], labelY = ends[i];
    return `<g data-wc-series="${i}" data-wc-color="${i % 4}"><path class="wc-stroke" stroke-dasharray="${strokes[i % 4]}" d="${path}"/>
      <path class="wc-leader" d="M${right+5} ${end}L${right+13} ${coordinate(labelY)}h3"/>
      <text class="wc-value" x="${right+20}" y="${coordinate(labelY+4)}">${escape(s.points.at(-1).raw)}</text>
      ${s.points.map((p,j) => {
        const [x, cy] = coords[j];
        return dataMark(metric,s,j,p,`<circle class="wc-hit" cx="${x}" cy="${cy}" r="9"/><g class="wc-marker">${marker(i % 4, x, cy, 4)}</g>`);
      }).join("")}</g>`;
  }).join("");
  return { height: bottom + 28, drawing: grid + axis + lines };
}

function wrappedLabel(label) {
  if (label.length <= 13) return [label];
  const words = label.split(" "), mid = label.length / 2;
  let split = 1;
  for (let i = 2; i < words.length; i++) {
    if (Math.abs(words.slice(0,i).join(" ").length-mid) < Math.abs(words.slice(0,split).join(" ").length-mid)) split = i;
  }
  return [words.slice(0,split).join(" "), words.slice(split).join(" ")].filter(Boolean);
}

function barChart(metric, prefix) {
  const { categories, series } = metric;
  const values = series.filter(s => !s.target);
  const longestLine = Math.max(...categories.flatMap(c => wrappedLabel(c).map(line => line.length)));
  const left = Math.max(75, Math.min(148, longestLine * 8.5 + 15));
  const right = 375, top = 8, group = values.length * 14 + 16;
  const bottom = top + categories.length * group, scale = scaleFor(series);
  const x = v => coordinate(left + (right-left) * scale.fraction(v));
  const targets = series.filter(s => s.target);
  const grid = scale.ticks.map(t => `<path class="wc-grid" d="M${x(t)} ${top}V${bottom}"/><text class="wc-axis" x="${x(t)}" y="${bottom+17}" text-anchor="middle">${t}</text>`).join("");
  const axis = categories.map((value,j) => {
    const rows = wrappedLabel(value);
    const middle = top + (j + .5) * group + 4;
    return rows.map((line,k) => `<text class="wc-axis" x="${left-9}" y="${middle + (k-(rows.length-1)/2)*13}" text-anchor="end">${escape(line)}</text>`).join("");
  }).join("");
  const bars = series.map((s,i) => `<g data-wc-series="${i}" data-wc-color="${i % 4}">${s.points.map((p,j) => {
    const cy = top + j*group + 8, pos = x(p.value);
    if (s.target) {
      const h = values.length*14;
      return dataMark(metric,s,j,p,`<path class="wc-reference-halo" d="M${pos} ${cy-5}v${h+8}"/><path class="wc-reference" d="M${pos} ${cy-5}v${h+8}"/><rect class="wc-hit" x="${pos-4}" y="${cy-5}" width="8" height="${h+8}"/>`);
    }
    const by = cy + values.indexOf(s)*14;
    let labelX = pos + 5;
    for (const target of targets) {
      const reference = x(target.points[j].value);
      if (reference >= labelX - 3 && reference < labelX + p.raw.length * 8 + 3) labelX = reference + 5;
    }
    return dataMark(metric,s,j,p,`<rect class="wc-hit" x="${Math.min(pos,x(0))-2}" y="${by-1}" width="${Math.abs(pos-x(0))+10}" height="14"/><rect class="wc-bar" x="${Math.min(pos,x(0))}" y="${by}" width="${Math.abs(pos-x(0))}" height="10" rx="1" fill="${fillFor(prefix,i)}"/><text class="wc-bar-value" x="${labelX}" y="${by+9}">${escape(p.raw)}</text>`);
  }).join("")}</g>`).join("");
  return { height: bottom + 25, drawing: patterns(prefix, series) + grid + axis + bars };
}

function panel(metric, title, i, prefix) {
  const { drawing, height } = metric.geometry === "line" ? lineChart(metric) : barChart(metric, prefix);
  return `<div data-wc-panel="${i}"${i ? " hidden" : ""}>
    <div class="wc-axis-head" lang="en"><span>${escape(metric.unit)}</span><span>${escape(metric.axis)}</span></div>
    <div class="wc-plot-wrap"><svg data-wc-plot="${metric.geometry}" role="group" lang="en" aria-label="${escape(title)} · ${escape(metric.unit)}" viewBox="0 0 420 ${height}">${drawing}</svg><output class="wc-tooltip" data-wc-tooltip lang="en" hidden></output></div>
    ${legend(metric, prefix)}</div>`;
}

function rawTable(table, title) {
  const [head, ...rows] = table;
  return `<div class="wc-scroll"><table lang="en"><caption>${escape(title)}</caption><thead><tr>${head.map(v => `<th scope="col">${escape(v)}</th>`).join("")}</tr></thead><tbody>${rows.map(row =>
    `<tr><th scope="row">${escape(row[0])}</th>${row.slice(1).map(v => `<td>${escape(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

export function renderWritingCharts(entry) {
  const figures = [];
  for (const tableKey of ["table","secondTable"]) {
    if (!entry?.[tableKey]) continue;
    const model = parseWritingChart(entry, tableKey);
    if (!model) return rawTable(entry[tableKey], entry.title);
    const { title, metrics } = model;
    const prefix = `wc-${String(entry.id).replace(/[^a-z0-9-]/gi, "-")}-${tableKey}`;
    const pills = metrics.length < 2 ? "" : `<div class="wc-metrics" role="group" aria-label="选择指标">${metrics.map((m,i) =>
      `<button type="button" data-wc-metric="${i}" aria-pressed="${!i}">${escape(m.label)}</button>`).join("")}</div>`;
    figures.push(`<div class="wc-figure" data-wc-table="${tableKey}"><figure class="wc-visual"><figcaption lang="en">${escape(title)}</figcaption>${pills}${metrics.map((m,i) => panel(m,title,i,`${prefix}-${i}`)).join("")}</figure>
      <details data-wc-source><summary>核对原始数据</summary>${rawTable(entry[tableKey], title)}</details></div>`);
  }
  if (!figures.length) return "";
  const views = [["chart","可视化图表"],["table","原始数据表"],["both","图文对照"]];
  return `<section class="wc-studio" data-wc-studio data-wc-mode="chart" aria-label="题目数据"><div class="wc-views" role="group" aria-label="数据视图">${views.map(([id,label]) =>
    `<button type="button" data-wc-view="${id}" aria-pressed="${id === "chart"}">${label}</button>`).join("")}</div>${figures.join("")}</section>`;
}

export function bindWritingCharts(host) {
  const controller = new AbortController();
  const listen = (type, fn) => host.addEventListener(type, fn, { signal: controller.signal });
  const closeTooltips = () => host.querySelectorAll("[data-wc-tooltip]:not([hidden])").forEach(t => { t.hidden = true; });
  function showPoint(point) {
    const wrap = point.closest(".wc-plot-wrap"), tip = wrap.querySelector("[data-wc-tooltip]");
    tip.textContent = point.getAttribute("aria-label");
    tip.hidden = false;
    const area = wrap.getBoundingClientRect(), mark = point.getBoundingClientRect();
    const x = mark.left - area.left + mark.width/2 - tip.offsetWidth/2;
    tip.style.left = Math.max(0, Math.min(x, area.width - tip.offsetWidth)) + "px";
    const above = mark.top - area.top - tip.offsetHeight - 5;
    tip.style.top = (above >= 0 ? above : mark.bottom - area.top + 5) + "px";
  }
  listen("click", e => {
    const button = e.target.closest(".wc-studio button");
    if (!button) return;
    closeTooltips();
    if (button.hasAttribute("data-wc-view")) {
      const studio = button.closest("[data-wc-studio]"), mode = button.dataset.wcView;
      studio.dataset.wcMode = mode;
      studio.querySelectorAll("[data-wc-view]").forEach(b => b.setAttribute("aria-pressed", b === button));
      studio.querySelectorAll("[data-wc-source]").forEach(d => { d.open = mode !== "chart"; });
    } else if (button.hasAttribute("data-wc-metric")) {
      const figure = button.closest(".wc-figure");
      figure.querySelectorAll("[data-wc-metric]").forEach(b => b.setAttribute("aria-pressed", b === button));
      figure.querySelectorAll("[data-wc-panel]").forEach(panel => { panel.hidden = panel.dataset.wcPanel !== button.dataset.wcMetric; });
    } else {
      const panel = button.closest("[data-wc-panel]");
      const shown = button.getAttribute("aria-pressed") === "true";
      button.setAttribute("aria-pressed", !shown);
      panel.querySelector(`[data-wc-series="${button.dataset.wcLegend}"]`).toggleAttribute("hidden", shown);
    }
  });
  for (const type of ["pointerover","focusin"]) listen(type, e => {
    const point = e.target.closest(".wc-point");
    if (point && !point.contains(e.relatedTarget)) showPoint(point);
  });
  for (const type of ["pointerout","focusout"]) listen(type, e => {
    const point = e.target.closest(".wc-point");
    if (point && !point.contains(e.relatedTarget)) closeTooltips();
  });
  listen("keydown", e => { if (e.key === "Escape") closeTooltips(); });
  return () => controller.abort();
}
