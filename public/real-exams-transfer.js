import { gradeExam } from "./real-exams-grader.js";
import { normalizeHighlights, putHighlight } from "./exam-tools.js";

const version = 1;
const format = "ielts-studio-pastpaper";
const maxBytes = 512 * 1024;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const invalid = message => { throw Error(message); };

// Cambridge v1 progress uses offsets into the entire part, including its
// paragraph separators. Keep these anchors when opening an older attempt.
export function paperHighlights(record, parts) {
  if (Array.isArray(record.highlights)) return normalizeHighlights(record.highlights);
  return parts.flatMap(part => {
    const ranges = record.marks?.[part.number];
    if (!Array.isArray(ranges)) return [];
    return ranges.flatMap(range => {
      if (!Array.isArray(range)) return [];
      const [start, end] = range;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          start < 0 || end <= start || end > (part.text?.length || 0)) return [];
      return [{scope:String(part.number), start, text:part.text.slice(start,end), color:"yellow"}];
    });
  });
}

// Retain the original range payload so older clients can still import it.
// A parallel, optional color array only appears on exports that use color.
function transferMarks(highlights) {
  const marks = {}, colors = {};
  for (const {scope,start,text,color} of highlights) {
    (marks[scope] ??= []).push([start,start + text.length]);
    (colors[scope] ??= []).push(color);
  }
  return Object.values(colors).some(list => list.some(color => color !== "yellow")) ? {marks,colors} : {marks};
}
async function passageDigest(parts) {
  const text = JSON.stringify(parts.map(p => [p.number,p.text || ""]));
  const hash = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash),n => n.toString(16).padStart(2,"0")).join("");
}
export async function paperProgressSnapshot(bookId,testNo,skill,paper,record) {
  return {format,version,bookId,testNo,skill,passages:await passageDigest(paper.parts),
    submitted:!!record.completed,responses:record.responses || {},...transferMarks(paperHighlights(record,paper.parts))};
}
export async function downloadPaperProgress(bookId,testNo,skill,paper,record) {
  const payload = await paperProgressSnapshot(bookId,testNo,skill,paper,record);
  const href = URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:"application/json"}));
  const link = document.createElement("a");
  link.href = href; link.download = `${bookId}-test${testNo}-${skill}-progress.json`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(href),1000);
}
export async function readPaperProgress(file,bookId,testNo,skill,paper) {
  if (!file || file.size > maxBytes) invalid("进度文件超过 512 KB。");
  let data;
  try { data = JSON.parse(await file.text()); } catch { invalid("无法读取这份进度文件，请选择从本卷导出的文件。"); }
  if (!object(data) || data.format !== format || data.version !== version) invalid("进度文件格式或版本不受支持。");
  if (data.bookId !== bookId || data.testNo !== testNo || data.skill !== skill) invalid("文件所属书册、Test 或科目与当前试卷不一致。");
  if (!object(data.responses) || !object(data.marks) || typeof data.submitted !== "boolean") invalid("进度缺少有效的作答或划线。");
  if (data.colors !== undefined && (!object(data.colors) ||
      Object.keys(data.colors).some(key => !Object.hasOwn(data.marks,key)))) invalid("文件包含无效高亮颜色。");
  if (data.passages !== await passageDigest(paper.parts)) invalid("原文版本发生变化，请使用相同版本的试卷迁移进度。");
  const questions = new Map(paper.questions.map(q => [String(q.number),q]));
  for (const [number,value] of Object.entries(data.responses)) {
    const q = questions.get(number);
    if (!q || typeof value !== "string" || value.length > 500 || /[\u0000-\u001f\u007f]/.test(value)) invalid("文件包含无效题号或作答内容。");
    if (q.options?.length && !(q.selectionCount > 1) && value && !q.options.includes(value)) invalid(`Q${number} 的作答不在原题选项内。`);
  }
  const highlights = [];
  for (const [key,marks] of Object.entries(data.marks)) {
    const p = paper.parts.find(part => String(part.number) === key);
    if (!p || !Array.isArray(marks) || marks.length > (p.text?.length || 0)) invalid("文件包含无效原文分段。");
    if (!marks.every(r => Array.isArray(r) && r.length === 2 && r.every(Number.isSafeInteger) &&
        r[0] >= 0 && r[1] > r[0] && r[1] <= (p.text?.length || 0))) invalid("文件中的划线超出原文范围。");
    const colors = data.colors?.[key];
    if (colors !== undefined && (!Array.isArray(colors) || colors.length !== marks.length ||
        colors.some(color => !["yellow","mint","pink"].includes(color)))) invalid("文件包含无效高亮颜色。");
    marks.forEach(([start,end],i) => highlights.push({
      scope:key, start, text:p.text.slice(start,end), color:colors?.[i] ?? "yellow",
    }));
  }
  return {responses:data.responses,highlights,submitted:data.submitted};
}
export function mergePaperProgress(record,data,paper) {
  const existing = {...record.responses};
  const hadAnswers = Object.values(existing).some(v => v.trim());
  let added = 0;
  if (!record.completed) for (const [n,v] of Object.entries(data.responses)) {
    if (!existing[n]?.trim() && v.trim()) { existing[n] = v; added++; }
  }
  const highlights = [...data.highlights,...paperHighlights(record,paper.parts)].reduce(putHighlight,[]);
  const patch = {responses:existing,highlights,marks:{}};
  const regrade = data.submitted && !hadAnswers && !record.completed;
  if (regrade) {
    const result = gradeExam(paper.questions,existing);
    Object.assign(patch,{completed:true,completedAt:new Date().toISOString(),score:result.score,total:result.total});
  }
  return {patch,added,regrade};
}
