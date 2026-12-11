import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BGroupAggregator, buildBGroupHtml } from '../src/bGroupAggregator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXPORT_DIR = path.resolve(__dirname, '../data/exports');
fs.mkdirSync(EXPORT_DIR, { recursive: true });

const agg = new BGroupAggregator([
  { code: '01', caseId: 'Case_A01', cupId: 'cup01', waterGoalMl: 1200 },
  { code: '02', caseId: 'Case_A02', cupId: 'cup02', waterGoalMl: 1000 }
]);

// 模擬 T7 MQTT 飲水數據與 T8 MQTT 一鍵按鍵事件
agg.ingestT7Drink('cup01', { ml: 950 });
agg.ingestT7Drink('cup02', { ml: 420 });
agg.ingestT8Event({ code: '01', ev: 'toilet', time: '09:40' });
agg.ingestT8Event({ code: '01', ev: 'toilet', time: '13:20' });
agg.ingestT8Event({ code: '01', ev: 'meal', time: '12:00' });
agg.ingestT8Event({ code: '02', ev: 'toilet', time: '10:50' });
agg.ingestT8Event({ code: '02', ev: 'alert', time: '14:15' });

const summary = agg.getSummary();
const html = buildBGroupHtml(summary);

const jsonPath = path.join(EXPORT_DIR, '2026-12-09_B組T7+T8整合紀錄.json');
const htmlPath = path.join(EXPORT_DIR, 'b_group_dashboard.html');
fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2), 'utf8');
fs.writeFileSync(htmlPath, html, 'utf8');

console.log('=== B組 T7+T8 整合輸出 ===');
summary.forEach((s) => {
  console.log(`- ${s.caseId}: 飲水 ${s.drinkMl}/${s.waterGoalMl}ml (${s.hydrationAlert})｜如廁 ${s.toiletCount} 次｜突發事件 ${s.alertDrafts.length} 件`);
});
console.log('\n✅ 已匯出儀表板：', htmlPath);
