export const skills = {reading: "阅读", listening: "听力", writing: "写作", speaking: "口语"};
export const paperKey = (bookId, number, skill) => `pastpaper:${bookId}:${number}:${skill}`;
export const paperRoute = (book, number, skill) => `pastpapers/${book.id}/${number}/${skill}`;
export const paperTitle = (book, number, skill) => `剑${book.number} ${book.category} · Test ${number} · ${skills[skill]}`;
export const assetPath = path => path.startsWith("/real-exams/") ? path : "/real-exams/" + path;

const shards = new Map();
export function loadShard(path) {
  // The previous catalogue schema contains folder paths and different audio metadata.
  if (!shards.has(path)) shards.set(path, fetch(assetPath(path) + "?v=2").then(response => {
    if (!response.ok) throw Error("试卷暂时无法加载，请稍后重试。");
    return response.json();
  }).catch(error => { shards.delete(path); throw error; }));
  return shards.get(path);
}

export function summarizeExamIndex(index) {
  const tests = index.books.flatMap(book => book.tests);
  return {
    books: index.books.length,
    tests: tests.filter(test => Object.values(test.counts).some(Boolean)).length,
    questions: tests.reduce((sum, {counts}) => sum + (counts.listening || 0) + (counts.reading || 0), 0),
    essays: index.essays?.count || 0,
  };
}
