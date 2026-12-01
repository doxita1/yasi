import { icon } from "./icons.js";
import {
  THEME_LABELS, MIKU_THEMES, WALLPAPERS, WALLPAPER_MODES, getAppearance, setAppearance,
  getCustomWallpaper, saveCustomWallpaper, clearCustomWallpaper, compressWallpaper,
} from "./theme.js";

const descriptions = {
  paper: "暖米纸面 · 英伦墨绿", mint: "青绿纸面 · 柔和低眩光", night: "深林墨黑 · 温和夜读",
  oxford: "蓝灰浅纸 · 学术靛蓝", blossom: "柔雾暖杏 · 绯樱酒红", midnight: "午夜靛蓝 · 暖金星光",
  miku: "二次元清透青绿 · 樱粉光点", "miku-night": "暗夜电音舞台 · 苍翠霓虹",
};

function themeCards(compact) {
  return Object.entries(THEME_LABELS).map(([key, label]) => `<button type="button" class="themeChoice" data-value="${key}" aria-pressed="false">
    <i class="themeSwatch" aria-hidden="true"></i><strong>${label}</strong>${compact ? "" : `<small>${descriptions[key]}</small>`}
  </button>`).join("");
}

function wallpaperCards() {
  return Object.entries(WALLPAPERS).map(([key, item]) => `<button type="button" class="wallChoice" data-wallpaper-choice="${key}" aria-pressed="false">
    <span class="wallThumb" aria-hidden="true">${item.url
      ? `<img src="/assets/wallpapers/thumbnails/${key}.webp" alt="" loading="lazy" decoding="async" style="object-position:${item.objectPosition}">`
      : key === "custom" ? `<span class="wallUploadGlyph">＋</span>` : ""}</span>
    <strong>${item.label}</strong>
  </button>`).join("");
}

export function renderAppearancePicker({ compact = false } = {}) {
  return `<div class="appearancePicker${compact ? " compactPicker" : ""}">
    <div class="appearanceThemes">
      <h3 class="appearanceSubhead">阅读主题</h3>
      <div class="themeChoices" role="group" aria-label="护眼主题">${themeCards(compact)}</div>
    </div>
    ${compact ? "" : `<div class="appearancePreview">
      <div class="appearanceMiniHero" aria-hidden="true"><img alt="" decoding="async" hidden></div>
      <div><small>版面预览 · <span data-preview-theme></span></small><p lang="en">Each time we return to a familiar passage, we notice something new.</p></div>
    </div>`}
    <section class="appearanceWalls" aria-label="壁纸与全站氛围">
      <div class="appearanceWallHeading">
        <h3 class="appearanceSubhead">壁纸与氛围</h3>
        <button type="button" class="wallPair" data-wallpaper-pair="miku-stage" hidden>${icon("spark", 14)} <span></span></button>
      </div>
      <div class="wallChoices" role="group" aria-label="壁纸">${wallpaperCards()}</div>
      <div class="wallCustomActions">
        <label class="wallUpload">${icon("layers", 15)} 上传自定义壁纸<input type="file" data-wallpaper-upload accept="image/jpeg,image/png,image/webp"></label>
        <button type="button" data-wallpaper-clear hidden>清除自定义壁纸</button>
        <span role="status" data-wallpaper-status></span>
      </div>
      <div class="wallMode" role="group" aria-label="壁纸显示范围">
        ${Object.entries(WALLPAPER_MODES).map(([key,label]) => `<button type="button" data-wallpaper-mode-choice="${key}" aria-pressed="false">${compact && key === "banner" ? "仅主页头图" : label}</button>`).join("")}
      </div>
      <p class="pageNote">切换到初音苍翠或霓虹歌姬时，会自动搭配苍翠电音天台，开启全站柔和氛围背景。已选的自定义壁纸会保留，壁纸和显示范围都可随时调整。</p>
    </section>
  </div>`;
}

export function bindAppearancePicker(container) {
  const picker = container.querySelector(".appearancePicker");
  const file = picker.querySelector("[data-wallpaper-upload]");
  const pair = picker.querySelector("[data-wallpaper-pair]");
  const status = picker.querySelector("[data-wallpaper-status]");
  let revision = 0;
  function refresh() {
    const { theme, wallpaper, wallpaperMode } = getAppearance();
    const custom = getCustomWallpaper();
    const paired = wallpaper === pair.dataset.wallpaperPair;
    pair.hidden = !MIKU_THEMES.has(theme);
    pair.setAttribute("aria-disabled", String(paired));
    pair.lastElementChild.textContent = (paired ? "已搭配" : "搭配") + WALLPAPERS[pair.dataset.wallpaperPair].label;
    picker.querySelectorAll("[data-value]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.value === theme)));
    picker.querySelectorAll("[data-wallpaper-choice]").forEach(b => b.setAttribute("aria-pressed",
      String(b.dataset.wallpaperChoice === (wallpaper === "custom" && !custom ? "london" : wallpaper))));
    picker.querySelectorAll("[data-wallpaper-mode-choice]").forEach(b => b.setAttribute("aria-pressed",
      String(b.dataset.wallpaperModeChoice === wallpaperMode)));
    const preview = picker.querySelector("[data-preview-theme]");
    if (preview) {
      preview.textContent = THEME_LABELS[theme];
      const image = picker.querySelector(".appearanceMiniHero img");
      const selected = wallpaper === "custom" && !custom ? "london" : wallpaper;
      const url = selected === "custom" ? custom : WALLPAPERS[selected].url && "/assets/wallpapers/thumbnails/" + selected + ".webp";
      image.hidden = !url;
      if (url && image.getAttribute("src") !== url) image.src = url;
      if (!url) image.removeAttribute("src");
      image.style.objectPosition = WALLPAPERS[selected].objectPosition;
    }
    const thumb = picker.querySelector('[data-wallpaper-choice="custom"] .wallThumb');
    thumb.style.backgroundImage = custom ? `url("${custom}")` : "";
    thumb.firstElementChild.hidden = Boolean(custom);
    picker.querySelector("[data-wallpaper-clear]").hidden = !custom;
  }
  function click(event) {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    status.textContent = "";
    if (button.dataset.value) setAppearance({ theme: button.dataset.value });
    if (button.dataset.wallpaperModeChoice) setAppearance({ wallpaperMode: button.dataset.wallpaperModeChoice });
    const wallpaper = button.dataset.wallpaperChoice || button.dataset.wallpaperPair;
    if (wallpaper) {
      revision++;
      if (wallpaper === "custom" && !getCustomWallpaper()) file.click();
      else setAppearance({ wallpaper });
      if (button === pair) status.textContent = "已搭配" + WALLPAPERS[wallpaper].label + "。";
    }
    if (button.hasAttribute("data-wallpaper-clear")) {
      revision++;
      try {
        clearCustomWallpaper();
        status.textContent = getAppearance().wallpaper === "london" ? "已恢复默认壁纸。" : "已清除自定义壁纸。";
        file.focus();
      } catch (error) { status.textContent = error.message; }
    }
  }
  async function upload() {
    const image = file.files?.[0];
    if (!image) return;
    const request = ++revision;
    file.value = "";
    status.textContent = "正在处理图片…";
    try {
      const data = await compressWallpaper(image);
      if (revision !== request) return;
      saveCustomWallpaper(data);
      status.textContent = "自定义壁纸已暂存于浏览器。";
    } catch (error) {
      if (revision === request) status.textContent = error.message;
    }
  }
  refresh();
  picker.addEventListener("click", click);
  file.addEventListener("change", upload);
  window.addEventListener("appearancechange", refresh);
  return () => {
    revision++;
    window.removeEventListener("appearancechange", refresh);
    picker.removeEventListener("click", click);
    file.removeEventListener("change", upload);
  };
}
