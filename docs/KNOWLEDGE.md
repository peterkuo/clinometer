# clinometer 專案知識庫

> 最後壓縮日期：2026-12-25（初次整理）
> 本檔只記錄 `clinometer` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無；R053、R034、R037 與 `tools/history.mjs` 下載檔名已於 `v012` 定案實作）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 維持實體水平儀手感、極簡安心穩定：主畫面只留氣泡、一個角度與必要操作，**不加入羅盤**。
- 裝置設計與驗收順序固定為 `iPhone → iPad → Android 手機 → Android 平板`。
- 只使用有效的裝置姿態：未授權、尚無讀數或資料缺漏時**不可當成水平**；模擬模式必須明確標示，姿態讀數與參考零點只留記憶體中。
- 保留無障礙與 18 語系完整支援（含 RTL `ar`）。
- 沿用既有儲存鍵 `webClinometer.language` 與封存隔離鍵前綴 `archive:webClinometer:<ver>:`，改名不遷移舊鍵。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜量測演算法與防抖（`level.js`）｜先將 `beta`/`gamma` 轉為單位法向量再低通平滑（時間常數 105 ms），避免歐拉角 wrap 造成氣泡瞬跳；水平門檻 0.3°、顯示 0.1°；邊緣模式進入 68°／退出 56°，兩邊交界採 42°／48° 防抖。
- `2026-12-18`｜感測逾時與模擬回退｜無 `requestPermission` API 且 1.8 秒內無讀數時自動標明模擬模式（可用拖曳、方向鍵、`Home` 操作）；背景回來或解除鎖定須重等新樣本。
- `2026-12-20`｜雙快取模式（`sw.js`）｜`browser` 與 `manual`（主畫面／standalone）分開快取；一般分頁自動查版，主畫面僅手動點「檢查更新並安裝」升級。
- `2026-12-20`｜歷史版本隔離（`history/`）｜`history/index.json` 僅按需讀取，封存 HTML 加 CSP `default-src 'none'` 且獨立 `localStorage` 前綴。
- `2026-12-20`｜統計隱私（`site.js`）｜僅於 `https://peterkuo.github.io/clinometer/` 頂層線上可見時送一次固定路徑 GoatCounter 計數，排除參數、預覽與離線版。
- `2026-12-21`｜路徑更名（`v009` → `v010`）｜從 `webClinometer` 移至 `/clinometer/`，保留 Git 歷史、舊版封存與原偏好儲存鍵，並補回 `/webApps/` 目錄連結。

### 踩坑與解法（防重踩）
- `2026-12-18`｜首幀 `dt` 為 `NaN`｜`lastFrame` 初始未定義導致首幀 `now - lastFrame` 為 `NaN`；`Level.smooth()` 在 `!Number.isFinite(dt)` 時直接回傳 `next`。
- `2026-12-20`｜舊版 SW 缺 `versions.js`｜`sw.js` 在 `activate` 與 `refresh` 補檔檢查 `completeHistoryMenu()`，僅補缺少的 `./versions.js` 不升版。
- `2026-12-25`｜R005 首訪 `download.js` 競態｜首次未受控分頁的 `navigator.serviceWorker.ready` 在 `prime-browser` 快取完成前即觸發，`caches.match` 一次失敗就放棄綁定 `blob:`，後續別的分頁升版後會下載到新版。解法：`sw.js` 在 `prime-*` 結束後透過可選 `port` 回覆，`site.js` 派發 `webapp-cache-ready`，`download.js` 以 `bindOffline()` 冪等重試（同時於開說明、`pointerenter`、`focus` 補綁）。
- `2026-12-25`｜R042 單一清單連結與離線白名單｜`offline.html` 與 `history.mjs` 原本嚴禁任何 `href`/`src`；在 `tools/verify.mjs` 與 `tools/history.mjs` 僅精準白名單單一 `id="moreApps"`（指向 `https://peterkuo.github.io/webApps/`、`target="_blank"`、`rel="noopener noreferrer"`），其餘外部連結維持阻擋。

## 📥 第三層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-25`｜`v012` 補齊 R053／R034／R037 與檔名統一｜依使用者授權自主定案：(1) R053 歸類純個人即時工具，分享鍵置於「？」頂端、原生分享＋剪貼簿備援、`offline.html` 隱藏；(2) R034 拆三段並以無 `innerHTML` `renderRich()` 呈現 18 語系粗體重點；(3) R037 `sw.js`／`site.js` 支援 `from=webApps` 優先走 `browser` 快取並清參數；(4) `tools/history.mjs` 下載檔名統一為 `clinometer-<ver>.html`（保留 `archive:webClinometer:` 儲存鍵）。
- `2026-12-25`｜`v011` 規範檢查與修補收尾｜補齊 `docs/KNOWLEDGE.md`、R042 `v011 by TaiOne` 純文字署名（`#555e57` / `#676f68`，皆 ≥ 4.5:1 對比）與 18 語系 `moreApps` 底部連結、修正 `<title>` 重複與 `<meta name="description">` 舊名、修補 R005 `download.js` 首訪競態並補單元測試；已向共通規範立案 `R089`（`#2761`）。
