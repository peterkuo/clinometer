# clinometer 專案知識庫

> 最後壓縮日期：2026-12-25（R2 升級為四層結構）
> 本檔為 `clinometer` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 提供像口袋實體水平儀一樣極簡、安心、穩定的離線工具，在手機與平板上快速確認平面與側邊傾角，不加入多餘功能。

### 🏛️ 不可動憲法原則
- 維持實體水平儀手感、極簡安心穩定：主畫面只留氣泡、一個角度與必要操作，**不加入羅盤**。
- 裝置設計與驗收順序固定為 `iPhone → iPad → Android 手機 → Android 平板`。
- 只使用有效的裝置姿態：未授權、尚無讀數或資料缺漏時**不可當成水平**；模擬模式必須明確標示，姿態讀數與參考零點只留記憶體中。
- 保留無障礙與 18 語系完整支援（含 RTL `ar`）。
- 沿用既有儲存鍵 `webClinometer.language` 與封存隔離鍵前綴 `archive:webClinometer:<ver>:`，改名不遷移舊鍵。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-18`（依交接摘錄）：「實體工具感、極簡、安心與穩定。已確認不加入羅盤。」
- `2026-12-25`（依交接摘錄）：「依你判斷。開工，git gh，收尾」（授權完成 R053、R034、R037 與歷史檔名統一）。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-18`｜感測器權限與精度限制｜iOS Safari 需使用者點擊按鈕呼叫 `requestPermission()`；區網 HTTP 或 `file://` 離線檔常被瀏覽器封鎖感測器；手機保護殼與凸起鏡頭會造成偏差，顯示 0.1°／水平門檻 0.3° **僅供日常參考，非校正儀器**｜如需實測高精度，必在 HTTPS 或主畫面版於真實裝置對照已知平面驗證。
- `2026-12-20`｜雙快取模式取捨｜一般瀏覽器分頁（`browser`）自動查版，主畫面安裝版（`manual`）僅手動更新；從公開清單 `?from=webApps` 開啟一律走 `browser`｜代價是同一台手機可能同時有新舊兩份快取，但能確保安裝版不被背景靜默改壞。
- `2026-12-21`｜舊儲存鍵保留代價｜更名為 `/clinometer/` 後仍沿用 `webClinometer.language` 與 `archive:webClinometer:<ver>:`，避免已存語言偏好與歷史封存隔離失效｜新功能以 `schemaVersion: 1` JSON 包裝並相容舊純字串讀值。
- `2026-12-25`｜離線單檔與歷史封存隔離｜`offline.html` 不含 SW、統計、R053 分享鈕與歷史選單，確保單檔 100% 自足；封存版加嚴格 CSP `default-src 'none'` 且拒絕未隔離儲存或外連｜歷史封存檔無法再自動更新。
- `2026-12-25`｜本機預覽快取陷阱｜`tools/preview.mjs` 搭配 `sw.js` 同版號重開可能吃到舊快取；本機測新版建議換新 port 或清站點資料。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜量測演算法與防抖（`level.js`）｜先將 `beta`/`gamma` 轉為單位法向量再低通平滑（時間常數 105 ms），避免歐拉角 wrap 造成氣泡瞬跳；水平門檻 0.3°、顯示 0.1°；邊緣模式進入 68°／退出 56°，兩邊交界採 42°／48° 防抖。
- `2026-12-18`｜感測逾時與模擬回退｜無 `requestPermission` API 且 1.8 秒內無讀數時自動標明模擬模式（可用拖曳、方向鍵、`Home` 操作）；背景回來或解除鎖定須重等新樣本。
- `2026-12-20`｜統計隱私（`site.js`）｜僅於 `https://peterkuo.github.io/clinometer/` 頂層線上可見時送一次固定路徑 GoatCounter 計數，排除參數、預覽與離線版。
- `2026-12-21`｜路徑更名（`v009` → `v010`）｜移至 `/clinometer/`，保留 Git 歷史與封存並補回 `/webApps/` 目錄連結。
- `2026-12-25`｜`v012` 規範對齊｜(1) R053 歸類純個人即時工具，分享鍵置於「？」頂端、`offline.html` 移除；(2) R034 拆三段並以無 `innerHTML` `renderRich()` 呈現 18 語系粗體重點；(3) R037 `from=webApps` 優先走 `browser` 快取；(4) `tools/history.mjs` 下載檔名統一為 `clinometer-<ver>.html`。

### 踩坑與解法（防重踩）
- `2026-12-18`｜首幀 `dt` 為 `NaN`｜`lastFrame` 初始未定義導致首幀 `NaN`；`Level.smooth()` 於 `!Number.isFinite(dt)` 直接回傳 `next`，並於 `changePhase()` 重設 `lastFrame = undefined`。
- `2026-12-20`｜舊版 SW 缺 `versions.js`｜`sw.js` 在 `activate` 與 `refresh` 執行 `completeHistoryMenu()`，僅補缺少的 `./versions.js` 不升版。
- `2026-12-25`｜R005 首訪 `download.js` 競態｜`ready` 在 `prime-browser` 完成前即觸發；`sw.js` 完成後透過 `MessagePort` 回覆，`site.js` 派發 `webapp-cache-ready`，`download.js` 以 `bindOffline()` 冪等重試。
- `2026-12-25`｜R042 單一清單連結白名單｜在 `tools/verify.mjs` 與 `tools/history.mjs` 僅精準白名單單一 `id="moreApps"`（指向 `/webApps/`），其餘外連維持阻擋。
- `2026-12-25`｜`history.mjs` 儲存隔離正則會掃描註解｜`fixedHTML()` 以正則檢查移除 `localStorage.(getItem|setItem|removeItem)(` 後是否殘留字面 `localStorage`（含註解！）；只可直接呼叫該三方法且註解勿寫該識別字。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-25`｜`v013` R2 規範升級、UI 打磨與 CI｜升級四層 `docs/KNOWLEDGE.md`；補齊 Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`）、`prefers-reduced-motion`、Open Graph 五標籤（置於 `web:head` 內保持離線單檔無 URL）；`localStorage` 包裝 `schemaVersion: 1` 相容舊純字串與損毀 JSON 降級；新增全域 `error`/`unhandledrejection` 逃生出口（18 語系）；微互動打磨：分享成功改為不擠動版面 1.8 秒自動淡出浮動 Toast、補 `?` 開說明與點彈窗外關閉、更新 `<dialog>` 分隔線與 `#offline` 按鈕卡片視覺、重設 `lastFrame`；新增 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`；封存 `v012` 並發布 `v013`。
- `2026-12-26`｜`v014` REVIEW Top 3 修繕｜修正設為零點拿離桌面 >68° 靜默清零（改為連續換面 1.2 秒防抖並以頂層 `#toast[popover="manual"]` 提示 18 語系 `zeroCleared`）；統一 `#update` 色票為 `var(--accent)`、降低 `#share` 視覺權重並將雙平台安裝教學收進 `<details id="installGuide">`；頂欄 `#appTitle` 隨 18 語系同步並防 320px 折行；`?demo=1` 新增「平面／側邊」條狀模式切換，點擊 `#value` 無鈕切換 `° / %` 坡度。
