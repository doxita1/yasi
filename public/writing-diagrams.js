import { esc } from "./icons.js";

function lines(text, limit) {
  const rows = [];
  for (const word of text.split(/\s+/)) {
    const last = rows.length - 1;
    if (last < 0 || rows[last].length + word.length + 1 > limit) rows.push(word);
    else rows[last] += " " + word;
  }
  return rows;
}

function label(text, x, y, limit) {
  const rows = lines(text, limit);
  return `<text x="${x}" y="${y - (rows.length - 1) * 8}" text-anchor="middle" dominant-baseline="central">` +
    rows.map((row, i) => `<tspan x="${x}" dy="${i ? 16 : 0}">${esc(row)}</tspan>`).join("") + "</text>";
}

const directions = ["NW", "N", "NE", "W", "Centre", "E", "SW", "S", "SE"];
function renderMaps(entry) {
  const plans = entry.maps.map(({ year, cells }, index) => {
    const description = cells.map((name, i) => directions[i] + ": " + name).join(". ");
    const tiles = cells.map((name, i) => {
      const x = (i % 3) * 100 + 2, y = Math.floor(i / 3) * 70 + 2;
      const changed = index > 0 && entry.maps[index - 1].cells[i] !== name;
      return `<g class="ol-site${changed ? " ol-site-changed" : ""}" data-map-cell="${i}">
        <rect x="${x}" y="${y}" width="96" height="66" rx="5"/>
        ${label(name, x + 48, y + 33, 12)}</g>`;
    }).join("");
    return `<figure class="ol-site-plan"><figcaption lang="en"><b>${esc(year)}</b><span>↑ North</span></figcaption>
      <svg viewBox="0 0 300 210" role="img" lang="en" aria-label="${esc(year + ". " + description)}">${tiles}</svg></figure>`;
  }).join("");
  return `<div class="ol-map" data-writing-diagram="map"><div class="ol-plans">${plans}</div>
    <div class="ol-map-key"><i aria-hidden="true"></i> 虚线标出用途或设施有变化的位置</div>
    <aside class="ol-proposal"><h4>后续规划</h4><p lang="en">${esc(entry.proposal)}</p></aside></div>`;
}

// Read the spine from the steps and lay out secondary streams from their actual branch.
function processLayout(entry) {
  const count = entry.steps.length;
  const nextRow = i => 32 + 74 * i;
  const right = 330, left = 108;
  if (entry.loopTo !== undefined) {
    const half = Math.ceil(count / 2), remaining = count - half;
    return entry.steps.map((_, i) => i < half ? [left, nextRow(i)] :
      [right, nextRow((half - 1) * (1 - (i - half) / Math.max(1, remaining - 1)))]);
  }
  const depth = [], secondary = [];
  for (let i = 0; i < count; i++) {
    const parent = entry.branchFrom?.[i] ?? i - 1;
    depth[i] = i ? depth[parent] + 1 : 0;
    secondary[i] = entry.branchFrom?.[i] !== undefined || secondary[parent];
  }
  const forks = new Set(Object.values(entry.branchFrom || {}));
  const firstFork = Math.min(...forks);
  return entry.steps.map((_, i) => [i <= firstFork ? (left + right) / 2 : secondary[i] ? right : left, nextRow(depth[i])]);
}

function renderProcess(entry) {
  const positions = processLayout(entry);
  const marker = esc(entry.id) + "-arrow";
  function edge(from, to) {
    const [x, y] = positions[from], [nextX, nextY] = positions[to];
    const down = Math.sign(nextY - y);
    let d;
    if (!down) {
      const dx = Math.sign(nextX - x);
      d = `M ${x + dx * 95} ${y} H ${nextX - dx * 98}`;
    } else {
      const mid = (y + nextY) / 2;
      d = `M ${x} ${y + down * 26} V ${mid} H ${nextX} V ${nextY - down * 29}`;
    }
    return `<path class="ol-flow-link" data-from="${from}" data-to="${to}" d="${d}" marker-end="url(#${marker})"/>`;
  }
  const edges = positions.slice(1).map((_, i) => edge(entry.branchFrom?.[i + 1] ?? i, i + 1));
  if (entry.loopTo !== undefined) edges.push(edge(positions.length - 1, entry.loopTo));
  const nodes = entry.steps.map(([name], i) => {
    const [x, y] = positions[i];
    return `<g class="ol-flow-node"><rect x="${x - 95}" y="${y - 26}" width="190" height="52" rx="6"/>
      <circle cx="${x - 79}" cy="${y}" r="10"/><text class="ol-flow-number" x="${x - 79}" y="${y}" text-anchor="middle" dominant-baseline="central">${i + 1}</text>
      ${label(name, x + 12, y, 20)}</g>`;
  }).join("");
  const steps = entry.steps.map(([name, detail], i) => {
    const branch = entry.branchFrom?.[i];
    return `<li>${branch === undefined ? "" : `<small>从第 ${branch + 1} 步分出</small>`}<strong lang="en">${esc(name)}</strong><span lang="en">${esc(detail)}</span></li>`;
  }).join("");
  const height = Math.max(...positions.map(([, y]) => y)) + 32;
  const connections = positions.slice(1).map((_, i) => `${(entry.branchFrom?.[i + 1] ?? i) + 1} → ${i + 2}`);
  if (entry.loopTo !== undefined) connections.push(`${positions.length} → ${entry.loopTo + 1}`);
  return `<div class="ol-flow" data-writing-diagram="process"><svg role="img" aria-label="${esc(entry.title + " · " + connections.join("，"))}" viewBox="0 0 438 ${height}">
    <defs><marker id="${marker}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path fill="currentColor" d="M0 0 L8 4 L0 8 Z"/></marker></defs>
    ${edges.join("")}<g lang="en">${nodes}</g></svg>
    <details><summary>逐步说明</summary><ol class="ol-process">${steps}</ol></details></div>`;
}

export function renderWritingDiagram(entry) {
  if (entry.kind === "map") return renderMaps(entry);
  if (entry.kind === "process") return renderProcess(entry);
  return "";
}
