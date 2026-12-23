# B組 T7+T8 飲水與如廁一鍵紀錄

Capstone B 組整合專案：T7 智慧秤重杯墊（飲水量）＋ T8 一鍵事件紀錄器（如廁／進食／突發事件）的整合接收端與儀表板。本專案負責接收兩組裝置經 MQTT 送出的訊息，彙整為每位長輩的飲水達成率、如廁與進食次數，並在觸發突發事件鍵時自動產生連動 T1 事件的 AI 草擬稿，供照服員／護理師補充經過並審閱後入檔。

對應痛點：痛點 13（飲水量紀錄失真）、痛點 14（如廁次數卡關）、痛點 4（突發事件時間戳）。倫理規範：每日飲水目標由護理師設定；系統僅作達成率提醒與次數統計，不做醫療診斷。

## 檔案說明

| 檔案 | 說明 |
| --- | --- |
| `src/bGroupAggregator.js` | 核心邏輯：`BGroupAggregator` 類別（接收 T7 飲水量、T8 事件並彙整摘要）與 `buildBGroupHtml()`（由摘要產生儀表板 HTML） |
| `scripts/runDemo.js` | 示範腳本：以兩位長輩的模擬 MQTT 訊息餵入彙整器，輸出 JSON 摘要與儀表板 HTML 到 `data/exports/` |
| `package.json` | 專案資訊與 `demo` 指令（ES Module，無外部依賴） |
| `index.html` | 瀏覽器版：不需安裝 Node，直接用瀏覽器開啟即可互動操作（輸入 T7／T8 訊息、查看即時儀表板） |
| `data/exports/2026-12-09_B組T7+T8整合紀錄.json` | 2026-12-09 示範執行產生的摘要 JSON |
| `data/exports/b_group_dashboard.html` | 2026-12-09 示範執行產生的靜態儀表板 HTML |
| `docs/程式及步驟.md` | 程式說明與操作步驟文件 |

## 使用方式 / 安裝步驟

本專案無外部依賴，只需 Node.js 18 以上（建議搭配 `package.json` 的 ES Module 設定）。

```bash
# 1. 進入專案目錄
cd group-b-drinking-toileting-tracker

# 2. 執行示範（模擬 T7 飲水量與 T8 按鍵事件，重新產生 data/exports/ 內的輸出）
node scripts/runDemo.js
# 或
npm run demo
```

執行後會在終端機印出每位長輩的飲水量／目標、如廁次數與突發事件件數，並輸出：

- `data/exports/2026-12-09_B組T7+T8整合紀錄.json` — 彙整摘要 JSON
- `data/exports/b_group_dashboard.html` — 儀表板 HTML（用瀏覽器開啟即可查看）

### 瀏覽器版（不需 Node）

直接用瀏覽器開啟專案根目錄的 `index.html`：

1. 頁面預設載入 2026-12-09 的整合紀錄（兩位長輩：Case_A01、Case_A02）。
2. 在「輸入訊息」區選擇裝置（T7 飲水／T8 事件）、填入杯墊代號或長輩代號與數值，按「送出訊息」即時更新儀表板。
3. 「載入示範訊息」會重播 `scripts/runDemo.js` 的同一組模擬訊息；「重設」回到初始狀態。

### 搭配裝置

本專案僅為整合接收端與儀表板（JavaScript），**不包含 T7／T8 裝置韌體**。韌體位於 T7／T8 單一主題資料夾：

- **T7 智慧杯墊**：秤重感測飲水量，經 MQTT 發布至主題 `t7/drink/<cupId>`，訊息格式 `{"ml": 350}`。
- **T8 一鍵事件紀錄器**：實體按鍵觸發事件，經 MQTT 發布至主題 `t8/event`，訊息格式 `{"code": "01", "ev": "toilet", "time": "10:15"}`；`ev` 可為 `toilet`（如廁）、`meal`（進食）、`alert`（突發事件）、`clear`（歸零）。

## 技術棧

- JavaScript（ES Module，Node.js 18+）
- Node.js 內建模組（`node:fs`、`node:path`、`node:url`，僅示範腳本使用）
- 無外部依賴；瀏覽器版為純 HTML + CSS + JavaScript，不需建置步驟

## 展示與下載

- 線上展示（GitHub Pages）：https://tsengmo.github.io/group-b-drinking-toileting-tracker/
- 下載最新版（APK／EXE）：https://github.com/tsengmo/group-b-drinking-toileting-tracker/releases/latest
