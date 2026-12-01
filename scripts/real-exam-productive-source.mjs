import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const editions = JSON.parse(readFileSync(new URL("./real-exam-productive-source.json",import.meta.url),"utf8"));

export function verifyProductiveSource(book) {
  for (const test of book.tests) {
    for (const [skill,name] of [["writing","tasks"],["speaking","parts"]]) {
      const paper = test[skill];
      if (!paper) continue;
      const edition = editions[paper.sourceBook || book.id];
      for (const q of paper[name]) {
        const id = [test.number,skill,q.number].join("/");
        const fields = [q.sourcePages,q.prompt,q.samplePages,q.sample,q.comment];
        const hash = createHash("sha256").update(JSON.stringify(fields)).digest("hex");
        assert.equal(hash,edition?.items[id],`${book.id} ${id}: text or page differs from the source transcription`);
      }
    }
  }
}
