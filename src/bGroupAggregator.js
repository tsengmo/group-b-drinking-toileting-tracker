/**
 * Capstone B組：T7（智慧秤重杯墊）＋ T8（一鍵事件紀錄器）整合接收與儀表板
 * 對應痛點：痛點 13（飲水量紀錄失真）、痛點 14（如廁次數卡關）、痛點 4（突發事件時間戳）
 * 倫理規範：每日飲水目標由護理師設定；系統僅作達成率提醒與次數統計，不做醫療診斷。
 */

export class BGroupAggregator {
  constructor(elderProfiles = []) {
    // elderProfiles: [{ code: '01', caseId: 'Case_A01', cupId: 'cup01', waterGoalMl: 1200 }]
    this.byCup = new Map();
    this.byCode = new Map();
    this.records = new Map();

    for (const p of elderProfiles) {
      const state = {
        ...p,
        drinkMl: 0,
        toiletCount: 0,
        mealCount: 0,
        alerts: []
      };
      this.byCup.set(p.cupId, state);
      this.byCode.set(p.code, state);
      this.records.set(p.caseId, state);
    }
  }

  /**
   * 處理 T7 MQTT 訊息：topic = t7/drink/<cupId>, payload = {"ml": 350}
   */
  ingestT7Drink(cupId, payload) {
    const state = this.byCup.get(cupId);
    if (!state) return null;
    state.drinkMl = Number(payload.ml || 0);
    return state;
  }

  /**
   * 處理 T8 MQTT 訊息：topic = t8/event, payload = {"code":"01","ev":"toilet","time":"10:15"}
   */
  ingestT8Event(payload) {
    const state = this.byCode.get(payload.code);
    if (!state) return null;
    if (payload.ev === 'toilet') state.toiletCount += 1;
    else if (payload.ev === 'meal') state.mealCount += 1;
    else if (payload.ev === 'alert') {
      state.alerts.push({
        time: payload.time,
        t1Draft: `${payload.time} ${state.caseId} 觸發 T8 實體突發事件鍵，請照服員／護理師補充經過並審閱入檔（本內容為 AI 草擬稿）。`
      });
    } else if (payload.ev === 'clear') {
      state.toiletCount = 0;
      state.mealCount = 0;
    }
    return state;
  }

  getSummary() {
    return Array.from(this.records.values()).map((s) => {
      const pct = Math.round((s.drinkMl / Math.max(1, s.waterGoalMl)) * 100);
      return {
        caseId: s.caseId,
        cupId: s.cupId,
        drinkMl: s.drinkMl,
        waterGoalMl: s.waterGoalMl,
        hydrationPct: pct,
        hydrationAlert: pct < 70 ? '飲水未達目標（建議提醒補水）' : '達標／正常',
        toiletCount: s.toiletCount,
        mealCount: s.mealCount,
        alertDrafts: s.alerts
      };
    });
  }
}

export function buildBGroupHtml(summary) {
  const rows = summary
    .map(
      (s) => `<tr>
      <td><strong>${s.caseId}</strong> (${s.cupId})</td>
      <td>${s.drinkMl} / ${s.waterGoalMl} ml (${s.hydrationPct}%)</td>
      <td style="color:${s.hydrationPct < 70 ? '#b91c1c' : '#166534'};font-weight:600;">${s.hydrationAlert}</td>
      <td>${s.toiletCount} 次</td>
      <td>${s.mealCount} 次</td>
      <td>${s.alertDrafts.length > 0 ? s.alertDrafts.map((a) => a.t1Draft).join('<br>') : '無'}</td>
    </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <title>B組 T7+T8 飲水與如廁一鍵紀錄儀表板</title>
  <style>
    body { font-family: "Microsoft JhengHei", sans-serif; padding: 24px; background: #f8fafc; }
    h1 { color: #1f4e78; }
    table { width: 100%; border-collapse: collapse; background: #fff; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 14px; }
    th { background: #1f4e78; color: #fff; }
    .note { background: #fff7ed; border-left: 4px solid #ea580c; padding: 10px 12px; margin-bottom: 14px; font-size: 13px; }
  </style>
</head>
<body>
  <h1>Capstone B組：T7 智慧杯墊 ＋ T8 一鍵事件紀錄儀表板</h1>
  <div class="note">每日飲水目標由護理師設定；突發事件草稿須由現場人員補充經過並審閱確認後方可入檔。</div>
  <table>
    <thead><tr><th>長輩代號 (杯墊)</th><th>飲水累積 / 目標</th><th>飲水提醒</th><th>如廁次數</th><th>進食次數</th><th>T8 突發事件連動 T1 草稿</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}
