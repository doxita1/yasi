import { isLocalPreview } from "./ai-response.js";

const selectedTracks = new Map();
let importedFolder = [];
const trackKey = (bookId, info, part) => `${bookId}/${info.number}/${part}`;

export function findLocalFile(bookId, info, part) {
  const selected = selectedTracks.get(trackKey(bookId, info, part));
  if (selected) return selected;
  const ref = info.audio?.[part];
  if (!ref) return;
  return importedFolder.find(file => file.size === ref.size &&
    file.name.normalize("NFC").toLowerCase() === ref.name.normalize("NFC").toLowerCase());
}

export function importExamAudio(input, bookId, info, part) {
  const files = [...input.files].filter(file => /\.mp3$/i.test(file.name));
  if (input.hasAttribute("webkitdirectory")) {
    importedFolder = files;
    selectedTracks.delete(trackKey(bookId, info, part));
  } else if (files.length === 1) {
    selectedTracks.set(trackKey(bookId, info, part), files[0]);
  }
  return files.length > 0;
}

export function audioPickers(prefix) {
  const input = prefix === "ts" ? "ts" : "paper";
  return `<label class="btn ${prefix}-file">导入原版听力音频<input data-${input}-track type="file" accept=".mp3,audio/mpeg" aria-label="导入本段原版听力 MP3"></label>
    <label class="btn ${prefix}-file">批量导入整册<input data-${input}-directory type="file" webkitdirectory multiple accept=".mp3,audio/mpeg" aria-label="选择整册听力音频文件夹"></label>`;
}

export function examAudioUrl(bookId, info, part, fileUrl) {
  if (fileUrl) return fileUrl;
  return isLocalPreview() && info.audio?.[part] ? `/api/local-exam-audio/${bookId}/${info.number}/${part}` : "";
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
