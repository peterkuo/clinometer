# webClinometer 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

- 使用者要有實體水平儀的手感，行動裝置依 iPhone → iPad → Android 手機 → Android 平板的順序設計與驗收。維持極簡、安心、穩定。主畫面只有氣泡、一個角度與必要操作，保留無障礙和 18 語系支援。
- 量測只用有效的裝置姿態。未授權、尚無讀數或資料缺漏時不可當成水平。模擬必須有清楚標示，讀數與參考零點只在記憶體中。測試要區分合成事件與真機精度。
- 新增網頁資源時同步檢查 sw.js、tools/preview.mjs、tools/offline.mjs 和 tools/verify.mjs。tools/icons.mjs 會覆寫本專案三個圖示。
