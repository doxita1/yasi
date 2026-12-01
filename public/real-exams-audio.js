const cleanPath = path => path.replaceAll("\\", "/").normalize("NFC").toLowerCase();
let mountedFiles = [];
export function findLocalFile(path, library) {
  if (!path || !mountedFiles.length) return;
  const wanted = cleanPath(path);
  const all = new Set(library.books.flatMap(book => book.tests.flatMap(test => Object.values(test.audio || {}))).map(cleanPath));
  // A mount below the library root is safe only if its relative suffix identifies one source.
  const matches = mountedFiles.filter(file => {
    const name = cleanPath(file.webkitRelativePath);
    if (name === wanted || name.endsWith("/" + wanted)) return true;
    return wanted.endsWith("/" + name) && [...all].filter(p => p === name || p.endsWith("/" + name)).length === 1;
  });
  return matches.length === 1 ? matches[0] : undefined;
}
export function mountLocalAudioFiles(files) {
  mountedFiles = [...files].filter(file => /\.mp3$/i.test(file.name));
}

// Read the script in short chunks so that system voices can finish long parts.
export function scriptNarrator(button, beforePlay, status) {
  let speechRun = 0, speaking = false;
  function stopSpeech() {
    ++speechRun;
    if (speaking) window.speechSynthesis?.cancel();
    speaking = false;
    if (button) button.textContent = "朗读本段原文";
  }
  function readAloud(text) {
    if (speaking) { stopSpeech(); return; }
    beforePlay();
    const pieces = [], run = ++speechRun;
    for (const word of text.trim().split(/\s+/)) {
      if (!pieces.length || pieces.at(-1).length + word.length > 170) pieces.push(word);
      else pieces[pieces.length - 1] += " " + word;
    }
    function speak(i) {
      if (run !== speechRun) return;
      if (i === pieces.length) { stopSpeech(); return; }
      const utterance = new SpeechSynthesisUtterance(pieces[i]);
      utterance.lang = "en-GB";
      utterance.onend = () => speak(i + 1);
      utterance.onerror = () => { if (run === speechRun) { stopSpeech(); status("设备暂时未能播放英语朗读。"); } };
      window.speechSynthesis.speak(utterance);
    }
    speaking = true; button.textContent = "停止朗读"; speak(0);
  }
  return { stop: stopSpeech, read: readAloud };
}
