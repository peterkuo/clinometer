# clinometer 接手紀錄

## v014 REVIEW.md Top 3 與「設為零點」跨面防抖修繕（2026-12-26）

- **查核依據**：依 `docs/REVIEW.md` 產品評審團意見完成關鍵 Bug 與 Top 3 高槓桿升級。
- **已實作項目**：
  1. **修正「設為零點」拿離桌面 >68° 靜默清零陷阱**：`app.js` 新增 `referenceKind` 與 `REF_CLEAR_MS = 1200` 連續防抖計時器，短暫拿起手機移動經過 >68° 不再靜默歸零；確認連續切換量測面超過 1.2 秒才清除零點，並於全域頂層 `#toast`（`popover="manual"`）顯示 1.8 秒非抖動提示（18 語系 `zeroCleared`）。同步於 `style.css` 區分鎖定期間 `#zero[aria-pressed=true]:disabled` 與 `#hold[aria-pressed=true]` 的視覺主次，並將 `#update` 硬寫色票統一為 `var(--accent)`／`var(--accent-hover)`。
  2. **重整「？」彈窗資訊層級與頂欄多語系**：將 `#share` 視覺降噪為次級線框膠囊鈕，讓 `.guide-body` 三段說明成為第一焦點；雙平台安裝教學收進 `<details id="installGuide">`（18 語系 `installTitle`）並依 UA 調整平台順序；頂欄 `#appTitle` 隨 18 語系 `homeNames` 同步翻譯並加上 `white-space: nowrap` 防 320px 窄螢幕折行。
  3. **模擬器側邊模式切換與點擊 `#value` 無鈕切換 `° / %` 坡度**：在 `?demo=1`（`phase === 'demo'`）於 `.note` 旁提供輕量 `#demoMode` 切換「平面／側邊」條狀水平儀體驗（18 語系 `simEdge`／`simFlat`，實機模式維持完全隱藏）；點擊或鍵盤操作 `#value` 可在 `°` 與 `%` 坡度間切換（維持 `tabular-nums` 與主畫面 0 新增按鈕，18 語系 `unitToggle`）。
- **編版與驗證**：編版 `v014` 並以 `node tools/offline.mjs` 重建 `offline.html`；`node --test tools/verify.mjs` **28/28 通過**；`stability-lint clinometer` **0 error, 0 warn**；`stability-smoke clinometer` **5/5 gates 通過**。

## v013 R2 規範升級、UI 打磨與 CI（2026-12-25 發布）

- **查核依據**：2026-12-25 對齊 `webapp-kit` 最新規範（含 `d6540e5` 四層知識庫、防禦性前端、Design Tokens、微互動契約、Open Graph 與 GitHub Actions CI）。
- **已實作項目**：
  - **四層 `docs/KNOWLEDGE.md`**：升級為願景／憲法／原話 → 給人看的技術真相 → 核心決策與踩坑 → 近期收件區（< 150 行）。
  - **穩健性底線（防禦性前端）**：`app.js` 語言偏好讀寫改以 `schemaVersion: 1` JSON 包裝（保留 `webClinometer.language` 鍵名，相容舊版純字串並安全降級損毀 JSON／受阻儲存，且保持 `history.mjs` 隔離正則相容）；新增全域 `error`／`unhandledrejection` 低調恢復列 `#crashGuard`（18 語系 `crashTitle`／`crashReset`／`crashReload`，「重設設定／重新載入」）。`site.js` 與 `versions.js` 補齊語系字典 fallback；`changePhase()` 重設 `lastFrame = undefined`。
  - **共用 Design Tokens 與無障礙**：`style.css` 補齊 `--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`、`--focus` 與 `@media (prefers-reduced-motion: reduce)`；全站前景／背景維持 WCAG AA ≥ 4.69:1。
  - **UI 微互動與視覺打磨**：R053 分享鈕（位於「？」頂端）複製回饋改為固定浮動 `.toast`（0px 版面抖動、約 1.8 秒自動淡出、`aria-live="polite"`）；新增 `?` 快捷鍵開說明與點擊遮罩關閉 `<dialog>`；打磨 `<dialog>` 邊框與置頂標題分隔線、`#close` 光學對齊、`#offline` 卡片化下載列與鍵帽樣式、hover/active 過渡回饋。
  - **Open Graph 與 zero-CDN**：`index.html` 於 `<!-- web:head -->` 內補齊 `og:type`、`og:title`、`og:description`、`og:url`、`og:image`（`offline.html` 維持零外部 URL）。
  - **CI 與煙霧測試**：`tools/preview.mjs` 匯出 `isAllowedPreviewFile` 並加上主程式守衛；新增 `tools/smoke.mjs`（Silent-on-Pass）與 `.github/workflows/verify.yml`。
- **封存與驗證**：以 `tools/history.mjs` 封存 `v012`（`938f379`）至 `history/v012.html`，編版 `v013` 並重建 `offline.html`；`node --test tools/verify.mjs` 27/27 通過；無頭 Edge CDP（桌面 `1280x800`、手機 `390x844`、RTL `ar`、`offline.html` `file://`）驗證 0 錯誤、0 溢位、0 版面抖動 Toast、`?`/`Esc`/遮罩關閉、`localStorage` `schemaVersion: 1` 重整還原與 `#crashGuard` 觸發（詳見下方紀錄）。

## v012 補齊 R053 分享鍵、R034 說明分段粗體、R037 清單入口與歷史檔名統一（2026-12-25 發布）

- **查核依據**：2026-12-25 依使用者授權（「依你判斷。開工，git gh，收尾」）一次補齊剩餘未決項目。
- **已實作項目**：
  - **R053 分享按鈕（歸類：純個人即時工具）**：於「？」說明頁頂端顯眼處新增 `#share` 按鈕與 `#shareStatus` 回饋（主畫面維持極簡不增按鈕）。優先呼叫原生 `navigator.share({ title, url })`，取消分享靜默不誤報；桌機或不支援時自動退回剪貼簿複製純淨首頁網址（不夾帶私人參數），18 語系完整翻譯；`offline.html` 自動移除該區塊。
  - **R034 使用說明按主題分段、重點加粗**：將說明分為三段（`usage` 量測與 0.3°、`usageControls` 設為零點與鎖定、`limits` 限制與 HTTPS／模擬），以無 `innerHTML` 之 `renderRich()` 將 `**...**` 轉為 `<strong>` DOM 節點，涵蓋全部 18 語系。
  - **R037 清單入口優先於顯示模式（`from=webApps`）**：`sw.js` 遇到 `?from=webApps` 一律走 `browser` 快取自動查版且不更動 `manual` 安裝快取；`site.js` 辨識 `from=webApps` 顯示瀏覽器更新說明並移除內部參數，不寫入偏好。
  - **`tools/history.mjs` 下載檔名統一**：封存版下載檔名由 `webClinometer-<ver>.html` 統一為 `clinometer-<ver>.html`（`webClinometer.language` 與 `archive:webClinometer:<ver>:` 儲存鍵維持不動）。
- **驗證與發布**：`node tools/offline.mjs` 重建離線檔、`node --test tools/verify.mjs` 26/26 通過、無頭 Edge CDP（`1280x800`、`390x844`、`320x568`、`ar` RTL、`offline.html`）驗證 0 錯誤與 0 溢位。

## v011 規範檢查與修補（2026-12-25 發布）

- **查核依據**：2026-12-25 規範檢查與發行前測試（對齊 `webapp-kit` 最新 `design.md`、`publishing.md`、`legal.md`、`KNOWLEDGE.md`；`audit.mjs changes` 提示無穩定基準快照，改以原文逐項核對）。
- **已修補項目**：
  - **R005 首訪離線下載競態**：`sw.js` 在 `prime-browser`／`prime-installed` 完成後透過可選 `MessagePort` 回覆，`site.js` 派發 `webapp-cache-ready` 事件，`download.js` 改為冪等 `bindOffline()`（在 `ready`、`webapp-cache-ready`、點開「？」、`pointerenter`、`focus` 重試綁定 `blob:` 並核對 `RELEASE`），避免首次未受控分頁在別的分頁升級後誤下載新版。
  - **R042 署名與公開清單連結**：頁首改為 `<span class="release" dir="ltr"><small id="version"></small> <span class="byline">by TaiOne</span></span>`（純文字可選取複製、不可點擊、`#555e57` / `#676f68` 對比 ≥ 4.5:1）；「？」底部新增 18 語系 `#moreApps` 連結（指向 `https://peterkuo.github.io/webApps/`、`target="_blank"`、`rel="noopener noreferrer"`、含「另開分頁」`aria-label`、高度 44px）；`tools/verify.mjs` 與 `tools/history.mjs` 精準白名單該單一連結，其餘 `href`/`src` 仍嚴格阻擋。
  - **文字與標記修正**：`<title>` 由 `Bubble level · Bubble level` 改為 `Bubble level`；`<meta name="description">` 移除舊名 `webClinometer`。
  - **文件補齊**：新增 `docs/KNOWLEDGE.md`（三層結構）並更新本檔；依 `publishing.md` 先編下一版 `v011` 並重建 `offline.html`。
- **驗證結果（本機）**：
  - `node --check` 全部 `.js` 與 `tools/*.mjs` 通過。
  - `node --test tools/verify.mjs`：**25/25 通過**（新增 R042、R005 `download.js` 重試與 SW `prime-browser` 回覆測試）。
  - 無頭 Edge（CDP，`tools/preview.mjs` + `file://`）：0 筆 `console.error`／`pageerror`／失敗請求；桌面 `1280x800`、手機 `390x844`、窄螢幕 `320x568` 與 `ar` RTL 均無水平溢位且頁首無裁切；首次未受控分頁 `offline.html` 成功綁定 `v011` `blob:` URL；核心模擬流程（方向鍵 → 歸零 → 鎖定 → 恢復 → 還原）、說明與歷史版本展開、`localStorage`（`ja`）重整還原、`offline.html` 單檔開啟皆通過。
- **待討論（未更動）**：
  - **R053 分享按鈕位置**：建議歸為「純個人即時工具」，置於「？」說明頁頂端顯眼處、不增主頁按鈕，待確認。
  - **R034 使用說明分段與粗體**：目前 `usage`／`limits` 為純文字單段，18 語系粗體與分段待確認。
  - **`tools/history.mjs` 下載檔名**：歷史版下載仍為 `webClinometer-<ver>.html`（`archive:webClinometer:` 儲存鍵須保留勿動）。
  - **已送共通規範提案**：`R089`（回條 `#2761`），提議將 R005 首訪離線下載快取競態修補納入 `webapp-kit/template`；另已確認 `R045`（`#2717`）已由 `note-paper` 立案，本案採用相同之單一 `#moreApps` 白名單。
  - 既有待辦：實機（iPhone、iPad Safari、Android 手機與平板 Chrome）感測精度、安全區、主畫面與瀏覽器交替升級、R005 雙分頁升級實測、`tools/prepare-preview.mjs` 尚未建立、`preview.mjs` 同版熱重載差異。
  - **本輪目標**：提交並發布 `v011` 至 `origin/main`（由 `tools/publish.mjs` 自動封存 `v010` 並推送），再透過 `publish-app.mjs clinometer --sync` 核對 Pages 部署並同步公開目錄 `webApps` 與本機測試清單。

## v010（HEAD `61ff4fd`）

- 補回 `/webApps/` 公開清單連結。

## v008 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v005 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /clinometer/ 及其 index.html（早期曾用 /webClinometer/，已於 v009 搬遷）。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v004 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 17 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v003，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「水平儀」。Node 測試 23 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v003，沿用 https://peterkuo.github.io/webClinometer/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。新版下次啟動生效。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-18。先讀 [AGENTS.md](../AGENTS.md)、[README](../README.md)、[權利清單](RIGHTS.md) 與共用庫。

## 產品與決策

- 使用者要求以 webapp-kit 做手機與平板水平儀，實體工具感、極簡、安心與穩定。已確認不加入羅盤。未修改共用庫和 webTimer。獨立 main 由 tools/new.mjs 建立，共用規則快照與基準保留在 docs/WEBAPP-RULES.md 和 .webapp-kit。
- 首版設計選擇為米白機身、黃綠液泡、高側指示、角度大小與兩個操作。平放時用雙軸圓形儀面，立起改量最靠近水平的邊。螢幕旋轉會換算方向。鎖定後凍結角度與氣泡。相對零點只用於同方向比較，改換量測面清除。
- 暫定水平門檻 0.3°，數字顯示至 0.1°，精度未校驗。姿態向量低通平滑時間常數 105 ms。傾角 68° 進入邊緣模式，回到 56° 以下退出，兩邊交界採 42° 與 48°。避免臨界點反覆切換，待真機調整。

## 程式、資料與驗證

- level.js 管理角度、方向、阻尼與相對零點。app.js 管理 DeviceOrientationEvent、權限、畫面、模擬與語言。姿態與零點只留記憶體，僅 webClinometer.language 存手動語言。網址優先，其次手動，再取瀏覽器首選，不支援就用英文。18 語系在 locales.js。
- 有 requestPermission 時按鍵觸發，拒絕時可重試。沒有權限 API 時直接接收事件，首次等 1.8 秒仍無讀數會標明模擬。無有效資料時不以 0 當實測。模擬可點中心、拖曳、方向鍵及 Home。問號內可重試。背景回來或解除鎖定等新樣本。
- version.js 是頁面與 sw.js 依作用域快取的共用版號。手動修改後用新連接埠避開同版快取。site.js 註冊快取並依開啟方式查版。download.js 處理快捷鍵。offline.html 由來源產生，連同授權一起提交，無外部相依。
- 本機執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/preview.mjs 47952`。預覽 http://127.0.0.1:47952/?lang=zh-TW ，加上 &demo=1 直接模擬。伺服器只在同一台電腦開放。跨裝置實測需安全來源。
- 13 項 Node 測試通過，涵蓋首幀時間、無效資料、四方向、角度、兩種邊緣、模式防抖、相對零點、語言、單檔、快捷鍵、快取清理範圍與網站語系網址。新專案初始工具測試也通過。
- Windows 無頭 Edge 159.0.4402.55 搭配 Playwright 測試。320×568、360×800、390×844、768×1024、800×1280 和對應橫向，加 375×667、600×540、915×412、430×932、1366×768 共 15 種視窗。18 語系檢查權限、錯誤、模擬與鎖定主畫面及說明溢出。抽看直橫排版，測試觸控模擬、網址語言、手動切換、重載與自動偵測。合成事件驗證拒絕、超時、重試、水平、歸零、鎖定後轉螢幕、恢復、平面和邊緣。已修正首幀時間未定造成的 NaN。
- Edge 的 Ctrl+S、Meta+S 模擬鍵和下載入口檔案與建置結果一致。新目錄斷網 file:// 開啟測試模擬操作、歸零、語言、重載及 MIT。Service Worker 就緒後斷網重載與操作通過。快取升級只做單元測試。

## 待辦與發布

- 待 iPhone、iPad Safari、Android 手機與平板 Chrome，在瀏覽器及主畫面測權限、實際高側方向、水平基準、相機凸起、旋轉鎖、安全區、觸控、背景返回與離線冷啟動、重連升級。待 macOS 實際 ⌘S 與多語校對。離線檔能否取得感測器由瀏覽器決定。
- 使用者已確認建立公開的 [peterkuo/webClinometer](https://github.com/peterkuo/webClinometer)，以 main 根目錄發布至 [正式站](https://peterkuo.github.io/webClinometer/)。首次版本 v001。GitHub 英文 About 和 Website 分開設定，已核對。首發權利檢查見 RIGHTS.md。
- README、canonical、hreflang 與 sitemap.xml 使用正式網址。自動入口和 18 個有效語言網址各自有對應 canonical。GoatCounter 與 Search Console 未設定，未提交網站地圖或確認收錄。
- 只在明確「存檔並發布」後於乾淨 main 執行 `node tools/publish.mjs`（建議改走共用庫 `node tools/publish-app.mjs clinometer --publish` 以自動同步兩份清單）。比對 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main`，再查 Pages 部署、正式 version.js、畫面與單檔。

## v009 · 直接更名

- webClinometer 移至 [clinometer](https://peterkuo.github.io/clinometer/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
