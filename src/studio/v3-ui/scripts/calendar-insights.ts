// Calendar, Timeline, BYOA Insights charts & responsive topbar controls
export const V3_SCRIPT_CALENDAR_INSIGHTS = `async function refreshCalendarAndTimeline() {
  const seq = ++calTlRefreshSeq;
  const gf = state.byoaInsightsFilters || { platform: "all", source: "all", window: "all" };
  const gqs = new URLSearchParams();
  if (gf.platform && gf.platform !== "all") gqs.set("platform", gf.platform);
  if (gf.source && gf.source !== "all") gqs.set("source", gf.source);
  if (gf.window && gf.window !== "all") gqs.set("window", gf.window);
  const gUrl = "/api/v3/byoa/insights" + (gqs.toString() ? ("?" + gqs.toString()) : "");
  const [calRes, tlRes, insRes, gRes] = await Promise.all([
    api("/api/v3/calendar").catch(() => null),
    api("/api/v3/timeline").catch(() => null),
    api("/api/v3/insights").catch(() => null),
    api(gUrl).catch(() => null),
  ]);
  if (seq !== calTlRefreshSeq) return;
  if (calRes && calRes.ok) state.calendarPlan = calRes;
  if (tlRes && tlRes.ok) state.timelineData = tlRes;
  state.insightsReport = insRes?.report || null; state.snapshots = insRes?.snapshots || [];
  if (gRes && gRes.ok) state.byoaInsights = gRes.dashboard || null;
}

function openScreenshotModal(absPath, title) {
  const modal = $("#shot-modal");
  const img = $("#shot-modal-img");
  const t = $("#shot-modal-title");
  if (!modal || !img) return;
  if (t) t.textContent = title || "发布留证截图";
  img.src = "/api/v3/receipts/screenshot?path=" + encodeURIComponent(absPath);
  modal.classList.add("open");
}

function parseByoaSlotMeta(slot) {
  if (!slot || !slot.notes || typeof slot.notes !== "string") return null;
  if (!slot.notes.startsWith("BYOA_F:")) return null;
  try {
    return JSON.parse(slot.notes.slice("BYOA_F:".length));
  } catch {
    return null;
  }
}

function formatTimelineNotes(notes) {
  if (!notes || typeof notes !== "string") return "";
  if (!notes.startsWith("BYOA_F:")) return notes;
  const meta = parseByoaSlotMeta({ notes });
  if (!meta) return "本机模拟草稿";
  const extra = meta.note && meta.note !== "local_sandbox_draft" ? " · " + meta.note : "";
  return "本机模拟草稿" + extra;
}

function isSimulatedCalendarSlot(slot) {
  if (!slot) return false;
  const meta = parseByoaSlotMeta(slot);
  if (meta && meta.simulated) return true;
  if (typeof slot.postUrl === "string" && /^https?:\\/\\/(?:localhost|127\\.0\\.0\\.1)\\/sandbox\\//i.test(slot.postUrl)) return true;
  if (typeof slot.account === "string" && /^sandbox_/i.test(slot.account.trim())) return true;
  if (typeof slot.postId === "string" && /^sandbox_/i.test(slot.postId.trim())) return true;
  if (typeof slot.workId === "string" && /^sandbox_/i.test(slot.workId.trim())) return true;
  return false;
}

function calSlotStatusZh(slot) {
  const sim = isSimulatedCalendarSlot(slot);
  const st = slot && slot.status;
  if (st === "archived") return "已撤销";
  if (st === "failed") return "结果未知（禁重发）";
  if (st === "draft") return sim ? "模拟草稿已保存" : "草稿";
  if (st === "published") return sim ? "模拟完成（非线上）" : "已发布";
  if (st === "scheduled") return sim ? "已排期（本机模拟）" : "已排期";
  return st || "未知";
}

function renderSlotActionHtml(slot, safePostFn) {
  const meta = parseByoaSlotMeta(slot);
  const sim = isSimulatedCalendarSlot(slot);
  const parts = [];
  if (meta && meta.editionId) {
    parts.push('<button type="button" class="v3-btn v3-btn-ghost" data-jump-channel-edition="' + esc(meta.editionId) + '" style="height:22px;padding:0 6px;font-size:11px;">打开对应渠道版本</button>');
  } else {
    parts.push('<button type="button" class="v3-btn v3-btn-ghost" data-jump-work="' + esc(slot.workId) + '" style="height:22px;padding:0 6px;font-size:11px;">查看作品</button>');
  }
  if (sim) {
    parts.push('<span class="v3-meta-inline">模拟回执（非线上）</span>');
  } else if (safePostFn(slot.postUrl)) {
    if (safeExternalUrl(slot.postUrl)) parts.push('<a class="v3-tl-link" href="' + esc(safeExternalUrl(slot.postUrl)) + '" target="_blank" rel="noopener noreferrer">查看原文 ↗</a>');
  }
  return '<span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">' + parts.join('') + '</span>';
}

function renderChannelBadgeHtml(slot) {
  if (isSimulatedCalendarSlot(slot)) {
    return '<span class="v3-ch-badge v3-ch-cua">[本机模拟]</span>';
  }
  const cls = slot.channelType === "postiz_api" ? "v3-ch-postiz" : "v3-ch-cua";
  const lockHtml = slot.singleSessionLock ? ' <span class="v3-ch-badge v3-ch-lock">' + uiIcon('lock', 11) + ' 单会话锁</span>' : "";
  return '<span class="v3-ch-badge ' + cls + '">[' + esc(slot.channelBadge || "BYO-CUA") + ']</span>' + lockHtml;
}

function formatMetricsText(m) {
  if (!m) return "";
  const parts = [];
  if (typeof m.views === "number") parts.push(m.views + " 阅读");
  if (typeof m.likes === "number") parts.push(m.likes + " 赞");
  if (typeof m.saves === "number") parts.push(m.saves + " 藏");
  if (typeof m.comments === "number") parts.push(m.comments + " 评");
  return parts.join(" · ");
}

function renderCalendar() {
  const c = $("#content");
  const plan = state.calendarPlan || { slots: [], byDate: {}, unscheduledWorks: [], postizConfigured: false, xhsSingleSessionLockWarning: "" };
  const activeByDate = {};
  const archivedSlots = [];
  const simulatedSlots = [];
  for (const [dk, list] of Object.entries(plan.byDate || {})) {
    const active = [];
    for (const s of (list || [])) {
      if (s && s.status === "archived") archivedSlots.push(s);
      else if (isSimulatedCalendarSlot(s)) simulatedSlots.push(s);
      else active.push(s);
    }
    if (active.length > 0) activeByDate[dk] = active;
  }
  const dates = Object.keys(activeByDate).sort((a, b) => b.localeCompare(a));
  const workOptions = (state.works || []).map((w) => '<option value="' + esc(w.workId) + '">' + esc(cleanTitle(w.title || w.workId, 36)) + '</option>').join("");
  const _now = new Date();
  const todayStr = _now.getFullYear() + "-" + String(_now.getMonth() + 1).padStart(2, "0") + "-" + String(_now.getDate()).padStart(2, "0");

  let html = '<div class="v3-p2-wrap">';
  html += '<div class="v3-lock-banner">' +
    '<span>小红书通道启用单会话锁：同一时间仅允许 1 个浏览器会话操作后台，避免并发多开标签页。</span>' +
    '<span class="v3-ch-badge ' + (plan.postizConfigured ? "v3-ch-postiz" : "v3-ch-cua") + '">' +
      (plan.postizConfigured ? "外部 API 已连接" : "离线计划模式（未配置 API 密钥）") +
    '</span>' +
  '</div>';

  html += '<div class="v3-p2-bar">' +
    '<strong style="font-size:12.5px;">快速排期：</strong>' +
    '<select class="v3-p2-select" id="cal-work-select">' + (workOptions || '<option value="">无作品包</option>') + '</select>' +
    '<select class="v3-p2-select" id="cal-platform-select">' +
      '<option value="xhs">小红书（人工交接 · 单会话锁）</option>' +
      '<option value="wechat">微信公众号（人工交接）</option>' +
      '<option value="jike">即刻（人工交接）</option>' +
      '<option value="zhihu">知乎（人工交接）</option>' +
      '<option value="juejin">稀土掘金（人工交接）</option>' +
      '<option value="douyin">抖音（人工交接）</option>' +
      '<option value="bilibili">B 站（人工交接）</option>' +
      '<option value="x">X (Twitter)（自动接口）</option>' +
      '<option value="devto">Dev.to（自动接口）</option>' +
      '<option value="bluesky">Bluesky（自动接口）</option>' +
      '<option value="linkedin">LinkedIn（自动接口）</option>' +
      '<option value="youtube">YouTube（自动接口）</option>' +
    '</select>' +
    '<input type="date" class="v3-p2-input" id="cal-date-input" value="' + todayStr + '" />' +
    '<input type="text" class="v3-p2-input" id="cal-wave-input" placeholder="波次如 W2" style="width:96px;" />' +
    '<button class="v3-btn v3-btn-primary" id="btn-add-schedule">排入日历</button>' +
  '</div>';

  if (state.calendarMode === "month") {
    const anchor = state.calendarMonth || todayStr.slice(0, 7);
    const yr = Number(anchor.slice(0, 4)) || new Date().getFullYear();
    const mo = (Number(anchor.slice(5, 7)) || (new Date().getMonth() + 1)) - 1;
    const firstDay = new Date(Date.UTC(yr, mo, 1));
    const startOffset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(Date.UTC(yr, mo + 1, 0)).getUTCDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const monthLabel = yr + ' 年 ' + String(mo + 1).padStart(2, '0') + ' 月（点击任意日期可直接填入排期）';
    html += '<div class="v3-month-wrap">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
        '<div style="font-size:13px;font-weight:700;color:var(--text-1);">' + esc(monthLabel) + '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-cal-prev-month">‹ 上月</button>' +
          '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-cal-this-month">本月</button>' +
          '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-cal-next-month">下月 ›</button>' +
        '</div>' +
      '</div>' +
      '<div class="v3-month-hd"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>' +
      '<div class="v3-month-grid">';
    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startOffset + 1;
      const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
      const cellDate = inMonth ? (yr + '-' + String(mo + 1).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0')) : '';
      const cellSlots = cellDate ? (activeByDate[cellDate] || []) : [];
      const isToday = cellDate === todayStr;
      html += '<div class="v3-month-cell ' + (inMonth ? '' : 'muted') + (isToday ? ' today' : '') + '"' + (cellDate ? ' data-pick-cal-date="' + esc(cellDate) + '"' : '') + '>' +
        '<div class="v3-month-num"><span>' + (inMonth ? dayNum : '') + '</span>' + (cellSlots.length ? '<span class="v3-meta-inline tabular">' + cellSlots.length + '条</span>' : '') + '</div>' +
        cellSlots.slice(0, 3).map((s) =>
          '<div class="v3-month-pill ' + (s.channelType === 'postiz_api' ? 'postiz' : 'cua') + '" title="' + esc(s.platformLabel + ' · ' + s.workTitle) + '">' + esc(s.platformLabel) + ' · ' + esc(s.workTitle.slice(0, 10)) + '</div>'
        ).join('') +
        (cellSlots.length > 3 ? '<div class="v3-meta-inline">+' + (cellSlots.length - 3) + ' 更多</div>' : '') +
      '</div>';
    }
    html += '</div>';
    const monthPrefix = yr + '-' + String(mo + 1).padStart(2, '0') + '-';
    const defaultFocusDate = (todayStr.startsWith(monthPrefix) && activeByDate[todayStr])
      ? todayStr
      : (dates.find((d) => d.startsWith(monthPrefix)) || (todayStr.startsWith(monthPrefix) ? todayStr : (dates[0] || todayStr)));
    const focusDate = state.selectedMonthDate || defaultFocusDate;
    const focusSlots = activeByDate[focusDate] || [];
    html += '<div class="v3-tl-card" style="margin-top:4px;">' +
      '<div class="v3-tl-head">' +
        '<strong style="font-size:13px;">当日排期明细（' + esc(focusDate) + ' · ' + focusSlots.length + ' 项）</strong>' +
        (focusSlots.length > 0 ? '<button type="button" class="v3-btn v3-btn-sm" id="btn-copy-day-cua" data-day-cua="' + esc(focusDate) + '">复制当日 CUA 任务清单</button>' : '') +
      '</div>';
    if (focusSlots.length === 0) {
      html += '<div style="font-size:12px;color:var(--text-3);">当天暂无排期，已将日期填入上方快速排期栏，可直接排入作品。</div>';
    } else {
      html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:6px;">' +
        focusSlots.map((s) =>
          '<div class="v3-cal-slot">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
              '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + '</strong>' +
              '<span>' + renderChannelBadgeHtml(s) + '</span>' +
            '</div>' +
            '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
              '<span>' + esc(calSlotStatusZh(s)) + (s.wave ? ' · ' + esc(s.wave) : '') + '</span>' +
              renderSlotActionHtml(s, safePost) +
            '</div>' +
          '</div>'
        ).join('') +
      '</div>';
    }
    html += '</div></div>';
  } else if (dates.length === 0) {
    html += '<div class="v3-tl-card"><div style="color:var(--text-2);font-size:13px;">' +
      (archivedSlots.length > 0
        ? '当前没有待发布的排期，可在下方展开查看历史与已撤销记录。'
        : '当前没有待发布的排期。你可以使用上方表单快速排期，或先在「渠道适配」中安排稿件。') +
      '</div></div>';
  } else {
    html += '<div class="v3-cal-grid">';
    for (const d of dates) {
      const slots = activeByDate[d] || [];
      html += '<div class="v3-cal-day">';
      html += '<div class="v3-cal-day-hd"><span>' + esc(d) + '</span><span class="v3-meta-inline tabular">' + slots.length + ' 项</span></div>';
      for (const s of slots) {
        html += '<div class="v3-cal-slot">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + '</strong>' +
            '<span>' + renderChannelBadgeHtml(s) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
            '<span>' + esc(calSlotStatusZh(s)) + (s.wave ? ' · ' + esc(s.wave) : '') + '</span>' +
            renderSlotActionHtml(s, safePost) +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    }
    html += '</div>';
  }

  if (archivedSlots.length > 0) {
    html += '<details class="v3-tl-card" style="margin-top:8px;">' +
      '<summary style="font-size:13px;font-weight:600;cursor:pointer;">历史与已撤销排期（' + archivedSlots.length + ' 项 · 不计入活跃排期）</summary>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:8px;">' +
      archivedSlots.map((s) =>
        '<div class="v3-cal-slot" style="opacity:0.8;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + ' · ' + esc(s.date) + '</strong>' +
            '<span>' + renderChannelBadgeHtml(s) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
            '<span>' + esc(calSlotStatusZh(s)) + '</span>' +
            renderSlotActionHtml(s, safePost) +
          '</div>' +
        '</div>'
      ).join('') +
      '</div></details>';
  }
  if (simulatedSlots.length > 0) {
    html += '<details class="v3-tl-card" style="margin-top:8px;">' +
      '<summary style="font-size:13px;font-weight:600;cursor:pointer;">本机模拟与测试排期（' + simulatedSlots.length + ' 项 · 默认隐藏，不计入正式排期）</summary>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:8px;">' +
      simulatedSlots.map((s) =>
        '<div class="v3-cal-slot" style="opacity:0.78;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + ' · ' + esc(s.date) + '</strong>' +
            '<span>' + renderChannelBadgeHtml(s) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
            '<span>' + esc(calSlotStatusZh(s)) + '</span>' +
            renderSlotActionHtml(s, safePost) +
          '</div>' +
        '</div>'
      ).join('') +
      '</div></details>';
  }
  if (plan.unscheduledWorks && plan.unscheduledWorks.length > 0) {
    html += '<div class="v3-tl-card">' +
      '<div style="font-weight:700;font-size:13px;margin-bottom:6px;">待排期作品包（' + plan.unscheduledWorks.length + ' · 点击任意卡片快速填入上方排期栏）</div>' +
      '<div class="v3-story-chips">' +
        plan.unscheduledWorks.map((w) => {
          const wEntry = findWorkEntry(w.workId);
          const label = cleanTitle(w.title || (wEntry && wEntry.title) || w.workId, 28);
          return '<button type="button" class="v3-ch-badge v3-unsched-chip ' + (w.preflightOk ? "v3-ch-postiz" : "v3-ch-lock") + '" data-pick-unsched="' + esc(w.workId) + '" title="' + esc(w.workId) + '">' +
            esc(label) + '（' + (w.preflightOk ? "可排期" : "待修红线") + '）' +
          '</button>';
        }).join("") +
      '</div>' +
    '</div>';
  }
  html += '</div>';
  c.innerHTML = html;

  const btnAdd = $("#btn-add-schedule");
  if (btnAdd) {
    btnAdd.onclick = async () => {
      const workId = $("#cal-work-select").value;
      const platform = $("#cal-platform-select").value;
      const scheduledAt = $("#cal-date-input").value;
      const wave = $("#cal-wave-input").value.trim();
      if (!workId || !scheduledAt) return toast("请选择作品包与日期");
      try {
        await api("/api/v3/calendar/schedule", {
          method: "POST",
          body: JSON.stringify({ workId, workTitle: findWorkEntry(workId)?.title, platform, scheduledAt, wave }),
        });
        await refreshCalendarAndTimeline();
        render();
        toast("已排入发布日历");
      } catch (e) { toast("排期失败：" + e.message); }
    };
  }
  c.querySelectorAll("[data-pick-cal-date]").forEach((el) => {
    el.onclick = () => {
      state.selectedMonthDate = el.dataset.pickCalDate;
      renderCalendar();
      const inp = $("#cal-date-input");
      if (inp) inp.value = state.selectedMonthDate;
      toast("已选中排期日期：" + state.selectedMonthDate);
    };
  });
  const shiftCalMonth = (delta) => {
    const cur = state.calendarMonth || todayStr.slice(0, 7);
    const y = Number(cur.slice(0, 4)) || new Date().getFullYear();
    const m = (Number(cur.slice(5, 7)) || (new Date().getMonth() + 1)) - 1;
    const dt = new Date(Date.UTC(y, m + delta, 1));
    state.calendarMonth = dt.getUTCFullYear() + "-" + String(dt.getUTCMonth() + 1).padStart(2, "0");
    renderCalendar();
  };
  const btnPrevM = $("#btn-cal-prev-month");
  if (btnPrevM) btnPrevM.onclick = () => shiftCalMonth(-1);
  const btnThisM = $("#btn-cal-this-month");
  if (btnThisM) btnThisM.onclick = () => { state.calendarMonth = todayStr.slice(0, 7); state.selectedMonthDate = todayStr; renderCalendar(); };
  const btnNextM = $("#btn-cal-next-month");
  if (btnNextM) btnNextM.onclick = () => shiftCalMonth(1);
  const btnDayCua = $("#btn-copy-day-cua");
  if (btnDayCua) {
    btnDayCua.onclick = async () => {
      const d = btnDayCua.dataset.dayCua || "";
      const slots = (plan.byDate && plan.byDate[d]) || [];
      const lines = [
        "【Aimake Studio 当日发布/巡检任务清单 · " + d + "】",
        "安全边界：小红书通道严格单会话锁（禁止并发多开），所有中文平台默认 Draft-First 发布前截图确认。",
        "",
        ...slots.map((s, idx) =>
          (idx + 1) + ". [" + (s.channelBadge || "BYO-CUA") + "] " + s.platformLabel + " — " + s.workTitle + " (" + s.workId + ") | 状态: " + s.status + (safePost(s.postUrl) ? " | 原文: " + s.postUrl : "")
        ),
      ];
      await navigator.clipboard?.writeText(lines.join("\\n")).catch(() => {});
      toast("已复制 " + d + " 当日 CUA 任务清单（" + slots.length + " 项）");
    };
  }
  c.querySelectorAll("[data-jump-work]").forEach((btn) => {
    btn.onclick = () => openWork(btn.dataset.jumpWork, "works");
  });
  c.querySelectorAll("[data-jump-channel-edition]").forEach((btn) => {
    btn.onclick = async () => {
      state.channelSelectedEditionId = btn.dataset.jumpChannelEdition;
      state.view = "channels";
      await refreshByoaChannels();
      render();
    };
  });
  if (state.selectedWorkId && $("#cal-work-select")) {
    const sel = $("#cal-work-select");
    if (Array.from(sel.options).some((o) => o.value === state.selectedWorkId)) {
      sel.value = state.selectedWorkId;
    }
  }
  c.querySelectorAll("[data-pick-unsched]").forEach((el) => {
    el.onclick = () => {
      const sel = $("#cal-work-select");
      if (sel) { sel.value = el.dataset.pickUnsched; toast("已选中待排期作品：" + el.dataset.pickUnsched); }
    };
  });
}

function renderTimeline() {
  const c = $("#content");
  const tl = state.timelineData || { chronological: [], workStories: [], totalPublished: 0, totalReceipts: 0 };
  const workOptions = (state.works || []).map(w => '<option value="' + esc(w.workId) + '"' + (w.workId === state.selectedWorkId ? ' selected' : '') + '>' + esc(w.title) + '</option>').join("");

  let html = '<div class="v3-p2-wrap">';
  html += '<div class="v3-p2-bar">' +
    '<strong style="font-size:12.5px;">录入发布回执：</strong>' +
    '<select class="v3-p2-select" id="rcpt-work-select">' + (workOptions || '<option value="">请选择作品</option>') + '</select>' +
    '<select class="v3-p2-select" id="rcpt-platform-select">' +
      '<option value="xhs">小红书</option><option value="wechat">微信公众号</option><option value="zhihu">知乎</option>' +
      '<option value="juejin">稀土掘金</option><option value="jike">即刻</option><option value="douyin">抖音</option><option value="bilibili">B 站</option>' +
      '<option value="x">X (Twitter)</option><option value="youtube">YouTube</option><option value="devto">Dev.to</option><option value="bluesky">Bluesky</option>' +
    '</select>' +
    '<input type="url" class="v3-p2-input" id="rcpt-url-input" placeholder="线上原文 URL" style="min-width:240px;flex:1;" />' +
    '<input type="text" class="v3-p2-input" id="rcpt-shot-input" placeholder="可选：本地留证截图绝对路径" style="width:200px;" />' +
    '<button class="v3-btn v3-btn-primary" id="btn-record-receipt">写入台账</button>' +
  '</div>';

  if (state.timelineMode === "story") {
    const stories = tl.workStories || [];
    if (stories.length === 0) {
      html += '<div class="v3-tl-card">暂无已发布作品记录。</div>';
    } else {
      html += '<div class="v3-story-grid">';
      for (const st of stories) {
        html += '<div class="v3-story-card">' +
          '<div class="v3-tl-head">' +
            '<strong style="font-size:14px;">' + esc(st.workTitle) + '</strong>' +
            '<span style="display:inline-flex;align-items:center;gap:6px;">' +
              '<button type="button" class="v3-btn v3-btn-ghost" data-jump-work="' + esc(st.workId) + '" style="height:22px;padding:0 6px;font-size:11px;">查看作品</button>' +
              '<span class="v3-meta-inline tabular">' + st.publishedCount + '/' + st.totalChannels + ' 已上线</span>' +
            '</span>' +
          '</div>' +
          '<div style="font-size:11.5px;color:var(--text-3);font-family:var(--font-mono);">' + esc(st.workId) + ' · 首发 ' + esc((st.firstPublishedAt || "").slice(0, 10)) + '</div>' +
          '<div class="v3-story-chips">' +
            st.channels.map((ch) => {
              const mTxt = formatMetricsText(ch.metrics);
              const badge = safePost(ch.postUrl)
                ? '<a class="v3-tl-link" href="' + esc(safeExternalUrl(ch.postUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(ch.platformLabel) + (mTxt ? ' · ' + esc(mTxt) : '') + ' ↗</a>'
                : safePost(ch.draftEditUrl)
                  ? '<a class="v3-tl-link" href="' + esc(safeExternalUrl(ch.draftEditUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(ch.platformLabel) + ' 草稿 ↗</a>'
                  : '<span class="v3-ch-badge v3-ch-cua">' + esc(ch.platformLabel) + ' (' + esc(ch.status) + ')' + (mTxt ? ' · ' + esc(mTxt) : '') + '</span>';
              const shotBtn = ch.screenshotPath
                ? ' <button class="v3-btn" data-shot-path="' + esc(ch.screenshotPath) + '" data-shot-title="' + esc(ch.workTitle + ' · ' + ch.platformLabel) + '" style="height:22px;padding:0 6px;font-size:11px;">留证图</button>'
                : '';
              return '<span style="display:inline-flex;align-items:center;gap:4px;">' + badge + shotBtn + '</span>';
            }).join("") +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    }
  } else {
    const allEntries = tl.chronological || [];
    const fu = tl.followups || { overdueT24hCount: 0, overdueT7dCount: 0, totalOverdueMetricsCount: 0, pendingUrlCount: 0 };
    const activeFilter = state.timelineFilter || "all";
    const filterDef = [
      { key: "all", label: "全部 (" + allEntries.length + ")" },
      { key: "overdue-metrics", label: "待补指标 (" + fu.totalOverdueMetricsCount + ")" },
      { key: "overdue-24h", label: "T+24h 到期 (" + fu.overdueT24hCount + ")" },
      { key: "overdue-7d", label: "T+7d 到期 (" + fu.overdueT7dCount + ")" },
      { key: "pending-url", label: "待补外链 (" + fu.pendingUrlCount + ")" },
    ];
    html += '<div class="v3-p2-bar" data-tl-followup-filters="1" style="flex-wrap:wrap;gap:6px;">' +
      '<strong style="font-size:12px;">复盘筛选：</strong>' +
      filterDef.map((f) =>
        '<button type="button" class="v3-btn ' + (activeFilter === f.key ? 'v3-btn-primary' : 'v3-btn-ghost') + '" data-tl-filter="' + f.key + '" style="height:26px;padding:0 10px;font-size:11.5px;">' + esc(f.label) + '</button>'
      ).join("") +
    '</div>';

    const entries = allEntries.filter((e) => {
      if (activeFilter === "overdue-metrics") return Boolean(e.metricsDue);
      if (activeFilter === "overdue-24h") return e.metricsDue === "T+24h";
      if (activeFilter === "overdue-7d") return e.metricsDue === "T+7d";
      if (activeFilter === "pending-url") return Boolean(e.needsPublicUrl);
      return true;
    });
    if (entries.length === 0) {
      html += '<div class="v3-tl-card">' + (activeFilter === "all" ? '暂无已发布回执。可使用上方表单录入真实上线链接与留证截图。' : '当前筛选条件下暂无待处理条目。') + '</div>';
    } else {
      html += '<div class="v3-tl-list">';
      for (let idx = 0; idx < entries.length; idx++) {
        const e = entries[idx];
        const mTxt = formatMetricsText(e.metrics);
        const cardKey = "tlc_" + idx;
        const defaultWin = e.metricsDue === "T+7d" ? "T+7d" : "T+24h";
        html += '<div class="v3-tl-card" data-tl-card="' + cardKey + '">' +
          '<div class="v3-tl-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="v3-meta-inline tabular">' + esc((e.publishedAt || "").slice(0, 10)) + '</span>' +
              '<strong>' + esc(e.workTitle) + '</strong>' +
              renderChannelBadgeHtml(e) +
              (e.metricsDue ? '<span class="v3-ch-badge v3-ch-lock">待补 ' + esc(e.metricsDue) + '</span>' : '') +
              (e.needsPublicUrl ? '<span class="v3-ch-badge v3-ch-lock">待补公开外链</span>' : '') +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="v3-btn v3-btn-ghost" data-jump-work="' + esc(e.workId) + '" style="height:24px;padding:0 8px;font-size:11px;">查看作品</button>' +
              (e.status === "published"
                ? '<button type="button" class="v3-btn" data-toggle-inline-metrics="' + cardKey + '" style="height:26px;padding:0 9px;font-size:11.5px;">录指标</button>' +
                  '<button type="button" class="v3-btn ' + (e.needsPublicUrl ? 'v3-btn-primary' : 'v3-btn-ghost') + '" data-toggle-inline-url="' + cardKey + '" style="height:26px;padding:0 9px;font-size:11.5px;">' + (e.needsPublicUrl ? '补外链' : '改外链') + '</button>'
                : '') +
              (safePost(e.postUrl) && !e.needsPublicUrl
                ? '<a class="v3-tl-link" href="' + esc(safeExternalUrl(e.postUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(e.platformLabel) + ' 原文 ↗</a>' +
                  '<button type="button" class="v3-btn" data-inspect-work="' + esc(e.workId) + '" data-inspect-title="' + esc(e.workTitle) + '" data-inspect-plat="' + esc(e.platform) + '" data-inspect-label="' + esc(e.platformLabel) + '" data-inspect-url="' + esc(e.postUrl) + '" style="height:26px;padding:0 9px;font-size:11.5px;">复制巡检指令</button>'
                : safePost(e.draftEditUrl)
                  ? '<a class="v3-tl-link" href="' + esc(safeExternalUrl(e.draftEditUrl)) + '" target="_blank" rel="noopener noreferrer">' + esc(e.platformLabel === "douyin" ? "抖音" : e.platformLabel) + ' 草稿编辑 ↗</a>'
                  : '<span class="v3-ch-badge v3-ch-cua">' + esc(e.platformLabel === "douyin" ? "抖音" : e.platformLabel) + ' · ' + esc(e.status === "published" ? "已发布" : e.status === "draft" ? "草稿" : e.status === "scheduled" ? "已排期" : e.status) + '</span>') +
              (e.screenshotPath
                ? '<button class="v3-btn" data-shot-path="' + esc(e.screenshotPath) + '" data-shot-title="' + esc(e.workTitle + ' · ' + e.platformLabel) + '" style="height:26px;padding:0 9px;font-size:11.5px;">查看留证截图</button>'
                : '') +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--text-2);">' +
            '<span style="font-family:var(--font-mono);color:var(--text-3);">' + esc(e.workId) + '</span>' +
            (mTxt ? '<span style="color:var(--text);font-weight:600;">' + uiIcon('chart', 12) + ' ' + esc(mTxt) + '</span>' : '') +
            (formatTimelineNotes(e.notes) ? '<span>' + esc(formatTimelineNotes(e.notes)) + '</span>' : '') +
          '</div>' +
          '<div class="v3-inline-metrics-box" data-inline-metrics-box="' + cardKey + '" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border,#e2e8f0);flex-wrap:wrap;gap:6px;align-items:center;">' +
            '<select class="v3-p2-select" data-im-window style="height:28px;">' +
              '<option value="T+24h"' + (defaultWin === "T+24h" ? ' selected' : '') + '>T+24h</option>' +
              '<option value="T+7d"' + (defaultWin === "T+7d" ? ' selected' : '') + '>T+7d</option>' +
              '<option value="T+30d">T+30d</option>' +
            '</select>' +
            '<input type="number" min="0" class="v3-p2-input" data-im-views placeholder="阅读" style="width:74px;height:28px;" value="' + esc(e.metrics && e.metrics.views != null ? String(e.metrics.views) : "") + '" />' +
            '<input type="number" min="0" class="v3-p2-input" data-im-likes placeholder="赞" style="width:62px;height:28px;" value="' + esc(e.metrics && e.metrics.likes != null ? String(e.metrics.likes) : "") + '" />' +
            '<input type="number" min="0" class="v3-p2-input" data-im-saves placeholder="藏" style="width:62px;height:28px;" value="' + esc(e.metrics && e.metrics.saves != null ? String(e.metrics.saves) : "") + '" />' +
            '<input type="number" min="0" class="v3-p2-input" data-im-comments placeholder="评" style="width:62px;height:28px;" value="' + esc(e.metrics && e.metrics.comments != null ? String(e.metrics.comments) : "") + '" />' +
            '<input type="number" min="0" class="v3-p2-input" data-im-clicks placeholder="点击" style="width:66px;height:28px;" value="' + esc(e.metrics && e.metrics.clicks != null ? String(e.metrics.clicks) : "") + '" />' +
            '<button type="button" class="v3-btn v3-btn-primary" data-save-inline-metrics="' + cardKey + '" data-im-work="' + esc(e.workId) + '" data-im-title="' + esc(e.workTitle) + '" data-im-plat="' + esc(e.platform) + '" data-im-account="' + esc(e.account || "") + '" data-im-postid="' + esc(e.postId || "") + '" style="height:28px;padding:0 10px;font-size:11.5px;">保存指标</button>' +
          '</div>' +
          '<div class="v3-inline-url-box" data-inline-url-box="' + cardKey + '" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dashed var(--border,#e2e8f0);flex-wrap:wrap;gap:6px;align-items:center;">' +
            '<input type="url" class="v3-p2-input" data-iu-url placeholder="粘贴审核通过后的公开原文 URL (https://...)" style="min-width:260px;flex:1;height:28px;" value="' + esc(e.needsPublicUrl ? "" : (e.postUrl || "")) + '" />' +
            '<button type="button" class="v3-btn v3-btn-primary" data-save-inline-url="' + cardKey + '" data-iu-work="' + esc(e.workId) + '" data-iu-title="' + esc(e.workTitle) + '" data-iu-plat="' + esc(e.platform) + '" data-iu-account="' + esc(e.account || "") + '" data-iu-pubat="' + esc(e.publishedAt || "") + '" style="height:28px;padding:0 10px;font-size:11.5px;">回填外链</button>' +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    }
  }
  html += '</div>';
  c.innerHTML = html;

  c.querySelectorAll("[data-jump-work]").forEach((btn) => {
    btn.onclick = () => openWork(btn.dataset.jumpWork, "works");
  });
  c.querySelectorAll("[data-shot-path]").forEach((btn) => {
    btn.onclick = () => openScreenshotModal(btn.dataset.shotPath, btn.dataset.shotTitle);
  });
  c.querySelectorAll("[data-inspect-url]").forEach((btn) => {
    btn.onclick = async () => {
      try {
        const res = await api("/api/v3/works/cua-prompt", {
          method: "POST",
          body: JSON.stringify({
            workId: btn.dataset.inspectWork,
            workTitle: btn.dataset.inspectTitle,
            platform: btn.dataset.inspectPlat,
            platformLabel: btn.dataset.inspectLabel,
            inspectUrl: btn.dataset.inspectUrl,
            window: "T+24h",
          }),
        });
        await navigator.clipboard?.writeText(res.prompt || "").catch(() => {});
        toast("已复制 " + (btn.dataset.inspectLabel || "") + " BYO-CUA 巡检指令，发给 CUA 即可自动读数回填");
      } catch (e) { toast("生成巡检指令失败：" + e.message); }
    };
  });

  const btnRec = $("#btn-record-receipt");
  if (btnRec) {
    btnRec.onclick = async () => {
      const workId = $("#rcpt-work-select").value;
      const platform = $("#rcpt-platform-select").value;
      const postUrl = $("#rcpt-url-input").value.trim();
      const screenshotPath = $("#rcpt-shot-input").value.trim();
      if (!workId || !platform) return toast("请选择作品和平台");
      try {
        await api("/api/v3/receipts", {
          method: "POST",
          body: JSON.stringify({ workId, workTitle: findWorkEntry(workId)?.title, platform, status: "published", postUrl: postUrl || undefined, screenshotPath: screenshotPath || undefined }),
        });
        await refreshCalendarAndTimeline();
        render();
        toast("已保存发布回执");
      } catch (e) { toast("写入失败：" + e.message); }
    };
  }

  // 时间线筛选与行内补录控件只在 renderTimeline() 生成，绑定也必须在这里完成
  c.querySelectorAll("[data-tl-filter]").forEach((btn) => {
    btn.onclick = () => {
      state.timelineFilter = btn.dataset.tlFilter || "all";
      renderTimeline();
    };
  });
  c.querySelectorAll("[data-toggle-inline-metrics]").forEach((btn) => {
    btn.onclick = () => {
      const box = c.querySelector('[data-inline-metrics-box="' + btn.dataset.toggleInlineMetrics + '"]');
      if (box) box.style.display = box.style.display === "none" ? "flex" : "none";
    };
  });
  c.querySelectorAll("[data-toggle-inline-url]").forEach((btn) => {
    btn.onclick = () => {
      const box = c.querySelector('[data-inline-url-box="' + btn.dataset.toggleInlineUrl + '"]');
      if (box) box.style.display = box.style.display === "none" ? "flex" : "none";
    };
  });
  c.querySelectorAll("[data-save-inline-metrics]").forEach((btn) => {
    btn.onclick = async () => {
      if (btn.disabled) return;
      const box = c.querySelector('[data-inline-metrics-box="' + btn.dataset.saveInlineMetrics + '"]');
      if (!box) return;
      const val = (sel) => {
        const el = box.querySelector(sel);
        return el && el.value.trim() !== "" ? el.value.trim() : undefined;
      };
      const views = val("[data-im-views]");
      const likes = val("[data-im-likes]");
      const saves = val("[data-im-saves]");
      const comments = val("[data-im-comments]");
      const clicks = val("[data-im-clicks]");
      const filled = [views, likes, saves, comments, clicks].filter((v) => v !== undefined);
      if (filled.length === 0) {
        return toast("请至少填写一项指标数值后再保存", true);
      }
      if (filled.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)) {
        return toast("指标数值必须为非负数字，不能填写负数", true);
      }
      btn.disabled = true;
      try {
        await api("/api/v3/metrics", {
          method: "POST",
          body: JSON.stringify({
            workId: btn.dataset.imWork,
            workTitle: btn.dataset.imTitle || undefined,
            platform: btn.dataset.imPlat,
            account: btn.dataset.imAccount || undefined,
            postId: btn.dataset.imPostid || undefined,
            window: val("[data-im-window]") || "T+24h",
            views,
            likes,
            saves,
            comments,
            clicks,
          }),
        });
        await refreshCalendarAndTimeline();
        render();
        toast("已写入指标快照到 ledger.jsonl");
      } catch (e) { toast("保存指标失败：" + e.message, true); }
      finally { btn.disabled = false; }
    };
  });
  c.querySelectorAll("[data-save-inline-url]").forEach((btn) => {
    btn.onclick = async () => {
      if (btn.disabled) return;
      const box = c.querySelector('[data-inline-url-box="' + btn.dataset.saveInlineUrl + '"]');
      const urlEl = box ? box.querySelector("[data-iu-url]") : null;
      const postUrl = urlEl ? urlEl.value.trim() : "";
      if (!postUrl) return toast("请输入公开原文 URL", true);
      if (!safePost(postUrl)) return toast("请输入不含凭据的有效 HTTP(S) 公开原文 URL", true);
      if (isAdminOrPendingPostUrlClient(postUrl)) {
        return toast("请填写公开原文链接，不要填写创作者后台、编辑页或本地沙箱链接", true);
      }
      btn.disabled = true;
      try {
        await api("/api/v3/receipts", {
          method: "POST",
          body: JSON.stringify({
            workId: btn.dataset.iuWork,
            workTitle: btn.dataset.iuTitle || undefined,
            platform: btn.dataset.iuPlat,
            account: btn.dataset.iuAccount || undefined,
            publishedAt: btn.dataset.iuPubat || undefined,
            status: "published",
            postUrl,
            requirePublicUrl: true,
          }),
        });
        await refreshCalendarAndTimeline();
        render();
        toast("已回填公开外链并更新台账");
      } catch (e) { toast("回填外链失败：" + e.message, true); }
      finally { btn.disabled = false; }
    };
  });
}


function safePost(value) {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}
function isAdminOrPendingPostUrlClient(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed || !/^https?:\\/\\//i.test(trimmed)) return true;
  return [
    /^https?:\\/\\/(?:localhost|127\\.0\\.0\\.1)(?::\\d+)?\\/sandbox(?:\\/|$|\\?|#)/i,
    /^https?:\\/\\/creator\\.douyin\\.com(?:\\/|$|\\?|#)/i,
    /^https?:\\/\\/creator\\.xiaohongshu\\.com(?:\\/|$|\\?|#)/i,
    /^https?:\\/\\/member\\.bilibili\\.com(?:\\/|$|\\?|#)/i,
    /^https?:\\/\\/mp\\.weixin\\.qq\\.com\\/cgi-bin(?:\\/|$|\\?|#)/i,
    /^https?:\\/\\/juejin\\.cn\\/creator(?:\\/|$|\\?|#)/i,
    /^https?:\\/\\/studio\\.youtube\\.com(?:\\/|$|\\?|#)/i,
  ].some((re) => re.test(trimmed));
}
function renderWindowComparison() {
  const rows = new Map();
  const windows = ["T+24h", "T+7d", "T+30d"];
  for (const e of (state.snapshots || [])) {
    if (!windows.includes(e.window)) continue;
    const k = JSON.stringify([e.workId,e.platform,e.account||"",e.postId||e.postUrl||""]);
    if (!rows.has(k)) rows.set(k, {});
    const row = rows.get(k);
    if (!row[e.window] || Date.parse(e.ts) >= Date.parse(row[e.window].ts)) row[e.window] = e;
  }
  let out = '<div class="v3-tl-card"><div class="v3-tl-head"><strong>单篇表现</strong><span class="v3-meta-inline">各窗口取最后一条累计快照 · — 表示缺测</span></div>';
  if (!rows.size) return out + '<p>在下方录入阅读和收藏数据，比较发布后 24 小时、7 天与 30 天的表现。</p></div>';
  for (const row of rows.values()) {
    const e = Object.values(row)[0], work = findWorkEntry(e.workId);
    const title = work?.title || e.workTitle || e.workId;
    const peak = Math.max(1,...Object.values(row).map(s=>s.metrics.views || 0));
    out += '<div class="v3-tl-head"><button class="v3-btn" data-analyze-work="'+esc(e.workId)+'">'+esc(title)+'</button><span>'+esc(e.platform)+' · '+esc(e.account || "账号未标注")+'</span></div>';
    out += '<div class="v3-windows">'+windows.map((w,i)=>{
      const snap = row[w], views = snap?.metrics.views, saves = snap?.metrics.saves;
      const rate = views > 0 && Number.isFinite(saves) ? (saves*100/views).toFixed(1)+"%" : "—";
      return '<div><small>'+["24 小时","7 天","30 天"][i]+'</small><div class="v3-heat-bar"><div class="v3-heat-fill" style="width:'+Math.min(100,Math.max(0,Number(views)||0)/peak*100)+'%"></div></div><b>阅读 '+esc(String(views??"—"))+'</b><div>收藏 '+esc(String(saves??"—"))+' · 收藏率 '+rate+'</div><small>'+ (snap ? esc(new Date(snap.ts).toLocaleString()) : '待补录')+'</small></div>';
    }).join("")+'</div>';
  }
  return out+'</div>';
}
function renderByoaInsightsSvg(post) {
  const pts = (post && post.orderedPoints) || [];
  if (!pts.length) return '<div style="font-size:12px;color:var(--text-2);">暂无曲线数据</div>';
  const w = 360, h = 110, pad = 22;
  const maxViews = Math.max(1, ...pts.map((p) => (p.snapshot && typeof p.snapshot.views === "number" ? p.snapshot.views : 0)));
  const stepX = pts.length === 1 ? 0 : (w - pad * 2) / (pts.length - 1);
  const coords = pts.map((p, idx) => {
    const v = p.snapshot && typeof p.snapshot.views === "number" ? p.snapshot.views : 0;
    const x = pts.length === 1 ? w / 2 : pad + idx * stepX;
    const y = h - pad - (v / maxViews) * (h - pad * 2);
    return { x: Math.round(x), y: Math.round(y), p, v };
  });
  const segments = [];
  let curSeg = [];
  let breakMarkers = "";
  for (let i = 0; i < coords.length; i++) {
    const c = coords[i];
    if (i > 0 && c.p.seriesBreakFromPrev) {
      if (curSeg.length > 1) segments.push(curSeg);
      const midX = Math.round((coords[i - 1].x + c.x) / 2);
      breakMarkers += '<line x1="' + midX + '" y1="10" x2="' + midX + '" y2="' + (h - 20) + '" stroke="#b45309" stroke-width="1" stroke-dasharray="3,3" />' +
        '<text x="' + midX + '" y="10" text-anchor="middle" font-size="9" fill="#b45309">口径断开</text>';
      curSeg = [c];
    } else {
      curSeg.push(c);
    }
  }
  if (curSeg.length > 1) segments.push(curSeg);
  const polylines = segments
    .map((seg) => '<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="' + seg.map((c) => c.x + "," + c.y).join(" ") + '" />')
    .join("");
  const singleBaseline = coords.length === 1
    ? '<line x1="' + pad + '" y1="' + coords[0].y + '" x2="' + (w - pad) + '" y2="' + coords[0].y + '" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="4,4" />' +
      '<text x="' + (w - pad) + '" y="' + Math.max(12, coords[0].y - 6) + '" text-anchor="end" font-size="10" fill="currentColor" opacity="0.55">单时间窗样本</text>'
    : "";
  const dots = coords.map((c) => {
    const sr = c.p.saveRateDisplay || "不可算";
    const lbl = c.p.window + ": " + c.v + " 阅读 / 收藏率 " + sr + (c.p.deltaBlockedReason ? (" / " + c.p.deltaBlockedReason) : "");
    return '<circle cx="' + c.x + '" cy="' + c.y + '" r="5" fill="' + (c.p.seriesBreakFromPrev ? "#b45309" : "var(--ink)") + '" style="cursor:pointer;" data-g-drill-post="' + esc(post.postKey) + '" data-g-drill-win="' + esc(c.p.window) + '"><title>' + esc(lbl) + '</title></circle>' +
      '<text x="' + c.x + '" y="' + (h - 6) + '" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">' + esc(c.p.window) + '</text>' +
      '<text x="' + c.x + '" y="' + Math.max(12, c.y - 8) + '" text-anchor="middle" font-size="10" fill="currentColor">' + esc(String(c.v)) + '</text>';
  }).join("");
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;max-width:440px;height:110px;display:block;overflow:visible;">' +
    singleBaseline +
    polylines +
    breakMarkers +
    dots +
  '</svg>';
}

function renderByoaPostListItemsHtml(visiblePosts, activePost) {
  let out = "";
  for (const post of visiblePosts) {
    const isSel = activePost && activePost.postKey === post.postKey;
    const latestPt = (post.orderedPoints || [])[post.orderedPoints.length - 1] || null;
    const latestViews = latestPt && latestPt.snapshot && latestPt.snapshot.views !== null ? latestPt.snapshot.views : "缺测";
    const latestRate = latestPt ? latestPt.saveRateDisplay : "不可算";
    out += '<button type="button" class="g-post-item' + (isSel ? ' active' : '') + '" aria-pressed="' + (isSel ? 'true' : 'false') + '" data-g-select-post="' + esc(post.postKey) + '">' +
      '<span class="g-post-item-title">' + esc(post.title) + '</span>' +
      '<span class="g-post-item-meta"><span>' + esc(post.platform) + ' · ' + esc(post.account) + '</span><span class="tabular">阅 ' + esc(String(latestViews)) + ' · 藏率 ' + esc(latestRate) + '</span></span>' +
    '</button>';
  }
  return out || '<div class="v3-meta-inline" style="padding:8px;">无匹配帖子</div>';
}

function renderByoaSelectedPostInnerHtml(post) {
  return '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
    '<div><strong>' + esc(post.title) + '</strong> <span class="v3-meta-inline">' + esc(post.platform) + ' · ' + esc(post.account) + ' · ' + esc(post.format) + '</span></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      (post.seriesBreaks && post.seriesBreaks.length ? '<span class="v3-ch-badge v3-ch-lock">口径断开: ' + esc(post.seriesBreaks.join(",")) + '</span>' : '') +
      (post.backfillWindows && post.backfillWindows.length ? '<span class="v3-ch-badge v3-ch-cua">补录: ' + esc(post.backfillWindows.join(",")) + '</span>' : '') +
      (post.sourceWorkId ? '<button class="v3-btn" data-g-open-work="' + esc(post.sourceWorkId) + '" style="height:24px;padding:0 8px;font-size:11px;">回看来源稿' + (post.sourceBaseRev ? ' (' + esc(post.sourceBaseRev) + ')' : '') + '</button>' : '') +
      (safeExternalUrl(post.liveUrl) ? '<a class="v3-btn" href="' + esc(safeExternalUrl(post.liveUrl)) + '" target="_blank" rel="noopener noreferrer" style="height:24px;padding:0 8px;font-size:11px;text-decoration:none;display:inline-flex;align-items:center;">上线链接</a>' : '') +
    '</div>' +
  '</div>' +
  renderByoaInsightsSvg(post) +
  '<div class="g-desktop-table"><table style="width:100%;border-collapse:collapse;font-size:12px;">' +
    '<thead><tr style="text-align:left;border-bottom:1px solid var(--border,#e2e8f0);"><th>窗口</th><th>阅读</th><th>收藏</th><th>收藏率</th><th>增量</th><th>来源/时区</th><th>状态/缺测</th><th>同类基线</th></tr></thead>' +
    '<tbody>' +
      (post.orderedPoints || []).map((pt) => {
        const s = pt.snapshot;
        const bl = post.baselines && post.baselines[pt.window];
        const deltaTxt = pt.deltaBlockedReason ? "口径断开，不算增量" : ((pt.viewsDeltaFromPrev !== null ? ((pt.viewsDeltaFromPrev >= 0 ? "+" : "") + pt.viewsDeltaFromPrev + " 阅") : "-") + " / " + (pt.savesDeltaFromPrev !== null ? ((pt.savesDeltaFromPrev >= 0 ? "+" : "") + pt.savesDeltaFromPrev + " 藏") : "-"));
        const flags = [];
        if (pt.missingFields && pt.missingFields.length) flags.push("缺测:" + pt.missingFields.join(","));
        if (pt.unavailableFields && pt.unavailableFields.length) flags.push("不可见:" + pt.unavailableFields.join(","));
        if (pt.zeroFields && pt.zeroFields.length) flags.push("真实零:" + pt.zeroFields.join(","));
        if (s.authExpired) flags.push("授权过期");
        if (s.revision > 1) flags.push("修订 v" + s.revision);
        return '<tr style="border-bottom:1px solid var(--border,#f1f5f9);">' +
          '<td><strong>' + esc(pt.window) + '</strong></td>' +
          '<td class="tabular">' + (s.views === null ? "缺测" : esc(String(s.views))) + '</td>' +
          '<td class="tabular">' + (s.saves === null ? "缺测" : esc(String(s.saves))) + '</td>' +
          '<td class="tabular">' + esc(pt.saveRateDisplay) + '</td>' +
          '<td class="tabular">' + esc(deltaTxt) + '</td>' +
          '<td>' + esc(s.source) + ' · ' + esc(s.displayLocalTime || s.capturedAtUtc) + '</td>' +
          '<td><details><summary style="cursor:pointer;">' + esc(flags.length ? ("共 " + flags.length + " 项提醒") : "完整") + '</summary><div style="padding-top:4px;font-size:11px;color:var(--text-2);">' + esc(flags.length ? flags.join(" / ") : "无缺测") + ' · ' + esc(pt.roiDisplay) + '</div></details></td>' +
          '<td>' + (bl ? esc(bl.sampleSize === 0 ? bl.diffDisplay : (bl.diffDisplay + "（同类 n=" + bl.sampleSize + (bl.canRecommendAllocation ? "）" : "，仅描述）"))) : "-") + '</td>' +
        '</tr>';
      }).join("") +
    '</tbody></table></div>' +
  '<div class="g-mobile-cards">' +
    (post.orderedPoints || []).map((pt) => {
      const s = pt.snapshot;
      const bl = post.baselines && post.baselines[pt.window];
      const flags = [];
      if (pt.missingFields && pt.missingFields.length) flags.push("缺测：" + pt.missingFields.join("、"));
      if (pt.unavailableFields && pt.unavailableFields.length) flags.push("不可见：" + pt.unavailableFields.join("、"));
      if (pt.zeroFields && pt.zeroFields.length) flags.push("真实零：" + pt.zeroFields.join("、"));
      if (s.authExpired) flags.push("授权过期");
      return '<div class="g-win-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>窗口 ' + esc(pt.window) + '</strong><span class="v3-meta-inline">' + esc(s.source) + '</span></div>' +
        '<div class="g-win-card-grid">' +
          '<div class="g-win-card-kv"><small>阅读</small><b>' + (s.views === null ? "缺测" : esc(String(s.views))) + '</b></div>' +
          '<div class="g-win-card-kv"><small>收藏</small><b>' + (s.saves === null ? "缺测" : esc(String(s.saves))) + '</b></div>' +
          '<div class="g-win-card-kv"><small>收藏率</small><b>' + esc(pt.saveRateDisplay) + '</b></div>' +
          '<div class="g-win-card-kv"><small>同类基线</small><b>' + (bl ? esc(bl.diffDisplay) : "—") + '</b></div>' +
        '</div>' +
        '<details><summary style="cursor:pointer;font-size:11.5px;color:var(--text-2);">缺测与口径明细</summary><div style="margin-top:4px;font-size:11px;color:var(--text-2);">' +
          '时区：' + esc(s.displayLocalTime || s.capturedAtUtc) + '<br>' +
          (bl ? ('样本 n=' + bl.sampleSize + (bl.canRecommendAllocation ? '' : '（仅描述）') + '<br>') : '') +
          esc(flags.length ? flags.join("；") : "字段完整") + ' · ' + esc(pt.roiDisplay) +
        '</div></details>' +
      '</div>';
    }).join("") +
  '</div>';
}

function renderByoaInsightsSection() {
  const g = state.byoaInsights || {
    generatedAtUtc: "",
    timersEnabled: false,
    timerNotice: "默认不开启任何后台定时抓取或提醒任务",
    totalSnapshots: 0,
    validPostCount: 0,
    sampleCount: 0,
    legacyLedgerCount: 0,
    importedCount: 0,
    best7dSummary: "暂无 7 天完整样本",
    revisionCount: 0,
    posts: [],
    learnings: [],
    confirmedNextRoundLearnings: [],
    feedbackLog: [],
    emptyNotice: "尚未导入任何非模拟流量快照。",
  };
  const gf = state.byoaInsightsFilters || { platform: "all", source: "all", window: "all" };
  const posts = Array.isArray(g.posts) ? g.posts : [];
  const selectedPost = posts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || posts[0] || null;
  const learnings = Array.isArray(g.learnings) ? g.learnings : [];
  const confirmedLearnings = Array.isArray(g.confirmedNextRoundLearnings) ? g.confirmedNextRoundLearnings : [];
  const fbPrev = state.byoaInsightsFeedbackPreview;

  let h = '<div class="v3-tl-card" id="byoa-g-panel" style="display:flex;flex-direction:column;gap:12px;">';
  h += '<div class="v3-tl-head" style="flex-wrap:wrap;gap:8px;">' +
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<strong style="font-size:14px;">流量快照、同类基线与复盘闭环（仅导入数据）</strong>' +
      '<span class="v3-ch-badge v3-ch-lock">定时任务：已关闭</span>' +
      '<span class="v3-ch-badge v3-ch-cua">模拟草稿已隔离</span>' +
    '</div>' +
    '<span class="v3-meta-inline tabular">有效帖 ' + (g.validPostCount || posts.length) + ' · 样本 ' + (g.sampleCount || g.totalSnapshots) + '（导入 ' + (g.importedCount || 0) + ' / 旧台账 ' + (g.legacyLedgerCount || 0) + '）· 修订 ' + (g.revisionCount || 0) + ' 次</span>' +
  '</div>';

  // Filters
  h += '<div class="v3-p2-bar" style="flex-wrap:wrap;gap:8px;">' +
    '<label style="font-size:12px;">平台 <select class="v3-p2-select" id="g-filter-platform">' +
      '<option value="all"' + (gf.platform === "all" ? " selected" : "") + '>全部</option>' +
      '<option value="wechat"' + (gf.platform === "wechat" ? " selected" : "") + '>公众号</option>' +
      '<option value="xhs"' + (gf.platform === "xhs" ? " selected" : "") + '>小红书</option>' +
      '<option value="x"' + (gf.platform === "x" ? " selected" : "") + '>X</option>' +
    '</select></label>' +
    '<label style="font-size:12px;">来源 <select class="v3-p2-select" id="g-filter-source">' +
      '<option value="all"' + (gf.source === "all" ? " selected" : "") + '>全部</option>' +
      '<option value="manual"' + (gf.source === "manual" ? " selected" : "") + '>手动</option>' +
      '<option value="csv"' + (gf.source === "csv" ? " selected" : "") + '>CSV</option>' +
      '<option value="json"' + (gf.source === "json" ? " selected" : "") + '>JSON</option>' +
    '</select></label>' +
    '<label style="font-size:12px;">窗口 <select class="v3-p2-select" id="g-filter-window">' +
      '<option value="all"' + (gf.window === "all" ? " selected" : "") + '>全部</option>' +
      '<option value="24h"' + (gf.window === "24h" ? " selected" : "") + '>T+24h</option>' +
      '<option value="7d"' + (gf.window === "7d" ? " selected" : "") + '>T+7d</option>' +
      '<option value="30d"' + (gf.window === "30d" ? " selected" : "") + '>T+30d</option>' +
      '<option value="quarterly"' + (gf.window === "quarterly" ? " selected" : "") + '>季度</option>' +
    '</select></label>' +
    '<span class="v3-meta-inline">缺成本收益时不标作 ROI；互动合计仅称「事件数」</span>' +
  '</div>';

  // Import panel
  h += '<details id="g-import-details" style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;">' +
    '<summary style="cursor:pointer;font-size:12.5px;font-weight:600;">导入流量快照（JSON / CSV，严禁模拟草稿）</summary>' +
    '<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">' +
      '<textarea id="g-import-payload" rows="4" class="v3-p2-input" style="width:100%;font-family:monospace;font-size:11.5px;" placeholder="粘贴 JSON 数组或 CSV（需包含 platform,account,externalPostId,capturedAt,window 等字段）"></textarea>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<select class="v3-p2-select" id="g-import-format"><option value="json">JSON</option><option value="csv">CSV</option></select>' +
        '<select class="v3-p2-select" id="g-import-tz"><option value="Asia/Shanghai">Asia/Shanghai</option><option value="America/Los_Angeles">America/Los_Angeles</option><option value="UTC">UTC</option></select>' +
        '<button class="v3-btn v3-btn-primary" id="btn-g-import">导入快照</button>' +
      '</div>' +
    '</div>' +
  '</details>';

  // Empty state or Compact selectable post list (with client search + pagination) + SINGLE selected post detail
  if (!posts.length) {
    h += '<div style="padding:12px;border:1px dashed var(--border,#cbd5e1);border-radius:8px;font-size:12.5px;color:var(--text-2);">' + esc(g.emptyNotice || "尚未导入任何非模拟流量快照。") + '</div>';
  } else {
    const q = (state.byoaInsightsSearchQuery || "").trim().toLowerCase();
    const matchedPosts = q
      ? posts.filter((p) => (p.title + " " + p.account + " " + p.externalPostId + " " + p.platform).toLowerCase().includes(q))
      : posts;
    const limit = state.byoaInsightsPageLimit || 30;
    const visiblePosts = matchedPosts.slice(0, limit);
    const activePost = matchedPosts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || visiblePosts[0] || selectedPost;

    if (posts.length > 6 || q) {
      h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<input type="search" id="g-post-search" class="v3-p2-input" style="flex:1;min-width:160px;" placeholder="快速筛选帖子标题 / 账号…" value="' + esc(state.byoaInsightsSearchQuery || "") + '" />' +
        '<span class="v3-meta-inline tabular" id="g-post-search-count">显示 ' + visiblePosts.length + ' / ' + matchedPosts.length + ' 篇</span>' +
      '</div>';
    }
    h += '<div class="g-post-list" id="g-post-list">' + renderByoaPostListItemsHtml(visiblePosts, activePost) + '</div>';
    if (matchedPosts.length > visiblePosts.length) {
      h += '<div style="display:flex;justify-content:center;"><button type="button" class="v3-btn" id="btn-g-load-more" style="height:26px;font-size:11.5px;">展开更多（剩余 ' + (matchedPosts.length - visiblePosts.length) + ' 篇）</button></div>';
    }
    if (activePost) {
      h += '<div id="g-selected-detail" style="border:1px solid var(--border-strong);background:var(--surface);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px;">' + renderByoaSelectedPostInnerHtml(activePost) + '</div>';
    }
  }

  // Learning Cards + Inline Editable Form + Counter-Evidence + Confirm / Revoke + Isolated Topic Feedback
  const defaultBl = selectedPost && selectedPost.baselines ? (selectedPost.baselines["7d"] || selectedPost.baselines["24h"] || Object.values(selectedPost.baselines)[0] || null) : null;
  h += '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:4px;">' +
    '<strong style="font-size:13px;">复盘经验卡（已确认可载入下轮：' + confirmedLearnings.length + ' 条）</strong>' +
    '<button class="v3-btn" id="btn-g-new-learning" style="height:26px;padding:0 10px;font-size:11.5px;">' + (state.byoaInsightsLearningFormOpen ? '收起表单' : '+ 新建经验卡') + '</button>' +
  '</div>';

  if (state.byoaInsightsLearningFormOpen) {
    h += '<div class="g-learn-form" id="g-learning-form">' +
      '<label class="g-learn-form-full">经验结论 *<input id="g-learn-conclusion" class="v3-p2-input" placeholder="例如：把实操步骤提前到首屏，7 天收藏率提升" /></label>' +
      '<label class="g-learn-form-full">可验证假设 *<input id="g-learn-hypothesis" class="v3-p2-input" placeholder="例如：仅改变首屏结构可提升收藏率" /></label>' +
      '<label>适用范围<input id="g-learn-scope" class="v3-p2-input" value="' + esc(selectedPost ? (selectedPost.platform + ' · ' + selectedPost.format) : '默认栏目') + '" /></label>' +
      '<label>品牌 ID（隔离）<input id="g-learn-brand" class="v3-p2-input" placeholder="例如 brand-a" /></label>' +
      '<label>项目 ID<input id="g-learn-project" class="v3-p2-input" placeholder="可选" /></label>' +
      '<label>到期日期<input id="g-learn-expires" type="date" class="v3-p2-input" /></label>' +
      '<label class="g-learn-form-full">下轮单变量测试<input id="g-learn-next-test" class="v3-p2-input" value="固定其余条件只改单一变量" /></label>' +
      '<div class="g-learn-form-full" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<span class="v3-meta-inline">绑定证据：' + esc(selectedPost ? (selectedPost.title + ' / 样本 n=' + (defaultBl ? defaultBl.sampleSize : 1)) : '未选择帖子') + '</span>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="v3-btn" id="btn-g-cancel-learning">取消</button>' +
          '<button type="button" class="v3-btn v3-btn-primary" id="btn-g-save-learning">保存为待确认经验</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  if (confirmedLearnings.length) {
    h += '<div id="g-confirmed-next-round" style="border:1px solid var(--border-strong);background:var(--bg-subtle);border-radius:8px;padding:10px 12px;font-size:12px;display:flex;flex-direction:column;gap:4px;">' +
      '<strong>已确认 · 可带入下一轮简报（' + confirmedLearnings.length + ' 条）</strong>' +
      confirmedLearnings.map((cl) =>
        '<div>· ' + esc(cl.conclusion) + ' <span class="v3-meta-inline">' +
          esc(cl.brandId ? ('品牌:' + cl.brandId + ' · ') : '') +
          esc(cl.scope) +
          (cl.sampleSize ? (' · 样本 n=' + cl.sampleSize) : '') +
          (cl.expiresAt ? (' · 至 ' + esc(cl.expiresAt)) : '') +
        '</span></div>'
      ).join("") +
    '</div>';
  }

  if (learnings.length) {
    h += '<div style="display:flex;flex-direction:column;gap:8px;">';
    for (const lc of learnings) {
      const stLabel = lc.status === "confirmed" ? "已确认（已载入下轮）" : lc.status === "downgraded" ? "已降级（有反例）" : lc.status === "revoked" ? "已撤销" : lc.status === "archived" ? "已归档" : "待确认";
      const badgeCls = lc.status === "confirmed" ? "v3-ch-postiz" : lc.status === "downgraded" || lc.status === "revoked" ? "v3-ch-lock" : "v3-ch-cua";
      const showCounter = state.byoaInsightsCounterCardId === lc.id;
      h += '<div style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;font-size:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
          '<div><span class="v3-ch-badge ' + badgeCls + '">' + esc(stLabel) + '</span> <strong>' + esc(lc.conclusion) + '</strong></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (lc.status !== "confirmed" ? '<button class="v3-btn" data-g-confirm="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">确认采纳</button>' : '') +
            '<button class="v3-btn" data-g-counter="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">添加反例</button>' +
            (lc.status !== "revoked" ? '<button class="v3-btn" data-g-revoke="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">撤销</button>' : '') +
            '<button class="v3-btn" data-g-feedback="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">预览选题回流</button>' +
          '</div>' +
        '</div>' +
        '<div style="color:var(--text-2);margin-top:4px;">假设：' + esc(lc.hypothesis) + ' · 范围：' + esc(lc.scope) +
          (lc.brandId ? (' · 品牌：' + esc(lc.brandId)) : '') +
          (lc.sampleSize ? (' · 样本 n=' + lc.sampleSize) : '') +
          (lc.expiresAt ? (' · 到期：' + esc(lc.expiresAt)) : '') +
          ' · 下轮单变量：' + esc(lc.nextVariableTest) + '</div>' +
        (lc.counterEvidence && lc.counterEvidence.length ? '<div style="color:var(--warn-ink);margin-top:4px;">反例（' + lc.counterEvidence.length + '）：' + esc(lc.counterEvidence.map((ce) => ce.summary).join("；")) + '</div>' : '') +
        (showCounter ? (
          '<div data-g-counter-form="' + esc(lc.id) + '" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
            '<input data-g-counter-input="' + esc(lc.id) + '" class="v3-p2-input" style="flex:1;min-width:180px;" placeholder="输入新增反例说明" />' +
            '<button type="button" class="v3-btn v3-btn-primary" data-g-counter-submit="' + esc(lc.id) + '" style="height:28px;padding:0 10px;font-size:11.5px;">提交反例</button>' +
            '<button type="button" class="v3-btn" data-g-counter-cancel="' + esc(lc.id) + '" style="height:28px;padding:0 10px;font-size:11.5px;">取消</button>' +
          '</div>'
        ) : '') +
      '</div>';
    }
    h += '</div>';
  } else {
    h += '<div class="v3-meta-inline">暂无复盘经验卡。</div>';
  }

  if (fbPrev) {
    h += '<div id="g-feedback-preview" style="border:1px solid var(--border-strong);background:var(--surface);border-radius:8px;padding:10px 12px;font-size:12px;">' +
      '<strong>选题回流结果（' + esc(fbPrev.mode) + '）：</strong>' + esc(fbPrev.reason) +
      '<div style="color:var(--text-2);margin-top:4px;white-space:pre-wrap;">' + esc(fbPrev.body) + '</div>' +
    '</div>';
  }

  h += '</div>';
  return h;
}

function renderInsights() {
  const c = $("#content");
  const prevScrollTop = c ? c.scrollTop : 0;
  const prevListEl = $("#g-post-list");
  const prevListScroll = prevListEl ? prevListEl.scrollTop : 0;
  const r = state.insightsReport || {
    sampleCount: 0,
    lowConfidence: true,
    kpis: { weightedHeatIndex: 0, highIntentRatePct: 0, topRoiPlatform: "暂无数据", topRoiPlatformScore: 0, pendingDecisionsCount: 0 },
    platformSummaries: [],
    recommendations: [],
    radarSources: [],
  };
  const cleanTitle = (w) => {
    const t = String(w && w.title || "").trim();
    if (!t) return "未命名作品";
    return t.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\s*[-_·]?\\s*/i, "").trim() || t.slice(0, 20);
  };
  const workOptions = (state.works || []).map(w => '<option value="' + esc(w.workId) + '"' + (w.workId === state.selectedWorkId ? ' selected' : '') + '>' + esc(cleanTitle(w)) + '</option>').join("");

  let html = '<div class="v3-p2-wrap">';
  const tlFu = (state.timelineData && state.timelineData.followups) || { overdueT24hCount: 0, overdueT7dCount: 0, totalOverdueMetricsCount: 0, pendingUrlCount: 0 };
  if (tlFu.totalOverdueMetricsCount > 0 || tlFu.pendingUrlCount > 0) {
    html += '<div class="v3-p2-bar" data-insights-followup-banner="1" style="flex-wrap:wrap;gap:8px;justify-content:space-between;">' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<strong style="font-size:12.5px;">流量复盘待办：</strong>' +
        '<button type="button" class="v3-btn ' + (tlFu.overdueT24hCount > 0 ? 'v3-btn-primary' : 'v3-btn-ghost') + '" data-ins-tl-filter="overdue-24h" style="height:26px;padding:0 10px;font-size:11.5px;">T+24h 待补 (' + tlFu.overdueT24hCount + ')</button>' +
        '<button type="button" class="v3-btn ' + (tlFu.overdueT7dCount > 0 ? 'v3-btn-primary' : 'v3-btn-ghost') + '" data-ins-tl-filter="overdue-7d" style="height:26px;padding:0 10px;font-size:11.5px;">T+7d 待补 (' + tlFu.overdueT7dCount + ')</button>' +
        '<button type="button" class="v3-btn ' + (tlFu.pendingUrlCount > 0 ? 'v3-btn-primary' : 'v3-btn-ghost') + '" data-ins-tl-filter="pending-url" style="height:26px;padding:0 10px;font-size:11.5px;">待补公开外链 (' + tlFu.pendingUrlCount + ')</button>' +
      '</div>' +
      '<span class="v3-meta-inline">点击直达时间线行内快捷回填</span>' +
    '</div>';
  }
  html += renderByoaInsightsSection();
  html += renderWindowComparison();
  html += '<div class="v3-p2-bar" style="flex-wrap:wrap;gap:6px;">' +
    '<strong style="font-size:12.5px;">录入巡检快照：</strong>' +
    '<select class="v3-p2-select" id="met-work">' + (workOptions || '<option value="">请选择作品</option>') + '</select>' +
    '<select class="v3-p2-select" id="met-platform"><option value="xhs">小红书</option><option value="zhihu">知乎</option><option value="wechat">公众号</option><option value="jike">即刻</option><option value="juejin">掘金</option><option value="douyin">抖音</option><option value="bilibili">B 站</option><option value="x">X</option><option value="youtube">YouTube</option><option value="devto">Dev.to</option><option value="bluesky">Bluesky</option></select>' +
    '<select class="v3-p2-select" id="met-window"><option value="T+24h">T+24h</option><option value="T+7d">T+7d</option><option value="T+30d">T+30d</option></select>' +
    '<input type="text" class="v3-p2-input" id="met-account" placeholder="账号（可选）" style="width:110px;" />' +
    '<input type="text" class="v3-p2-input" id="met-post-id" placeholder="外部帖ID（可选，用于去重）" style="width:204px;" />' +
    '<input type="number" min="0" class="v3-p2-input" id="met-views" placeholder="阅读" style="width:74px;" />' +
    '<input type="number" min="0" class="v3-p2-input" id="met-likes" placeholder="赞" style="width:64px;" />' +
    '<input type="number" min="0" class="v3-p2-input" id="met-saves" placeholder="藏" style="width:64px;" />' +
    '<input type="number" min="0" class="v3-p2-input" id="met-comments" placeholder="评" style="width:64px;" />' +
    '<input type="text" class="v3-p2-input" id="met-comment-txt" placeholder="可选：高价值读者评论原话" style="min-width:180px;flex:1;" />' +
    '<button type="button" class="v3-btn v3-btn-primary" id="btn-save-metrics">记录快照</button>' +
  '</div>';

  if (r.sampleCount > 0) {
    html += '<details style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;">' +
      '<summary style="cursor:pointer;font-size:12.5px;font-weight:600;">旧版热度参考（仅本地 ledger.jsonl，共 ' + r.sampleCount + ' 条；与上方导入范围可能不同）</summary>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">' +
        '<div class="v3-kpi-grid">' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">综合互动热度</span><span class="v3-kpi-val tabular">' + (r.lowConfidence ? '样本不足' : (r.kpis.weightedHeatIndex + ' / 100')) + '</span><span class="v3-meta-inline">' + (r.lowConfidence ? '不足 5 篇，仅供观察' : '样本充足') + '</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">每百次阅读互动事件</span><span class="v3-kpi-val tabular">' + (r.lowConfidence ? '待积累' : (r.kpis.highIntentRatePct + ' 次')) + '</span><span class="v3-meta-inline">按本地 ledger.jsonl 计算</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">互动热度较高的平台</span><span class="v3-kpi-val">' + (r.lowConfidence ? "样本不足" : esc(r.kpis.topRoiPlatform)) + '</span><span class="v3-meta-inline tabular">Heat ' + (r.lowConfidence ? '—' : (r.kpis.topRoiPlatformScore + ' / 100')) + '</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">待复核建议</span><span class="v3-kpi-val tabular">' + (r.lowConfidence ? '—' : (r.kpis.pendingDecisionsCount + ' 条')) + '</span><span class="v3-meta-inline">支持一键回流 WorkDeck 选题</span></div>' +
        '</div>';
    if (!r.lowConfidence && r.recommendations && r.recommendations.length > 0) {
      html += '<div style="font-weight:700;font-size:13.5px;">可执行投入建议（Decision Queue）</div>';
      html += '<div class="v3-tl-list">';
      for (let i = 0; i < r.recommendations.length; i++) {
        const rec = r.recommendations[i];
        html += '<div class="v3-tl-card">' +
          '<div class="v3-tl-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="v3-ch-badge ' + (rec.priority === "high" ? "v3-ch-postiz" : "v3-ch-cua") + '">' + esc(rec.categoryLabel) + '</span>' +
              '<strong>' + esc(rec.title) + '</strong>' +
            '</div>' +
            '<button class="v3-btn" data-idea-idx="' + i + '" style="height:26px;padding:0 10px;font-size:11.5px;">回流 WorkDeck 选题</button>' +
          '</div>' +
          '<div style="font-size:12.5px;color:var(--text-2);">' + esc(rec.rationale) + '</div>' +
          '<div style="font-size:12.5px;color:var(--text);">' + uiIcon('arrow', 12) + ' ' + esc(rec.action) + '</div>' +
        '</div>';
      }
      html += '</div>';
    }
    if (r.platformSummaries && r.platformSummaries.length > 0) {
      html += '<div style="font-weight:700;font-size:13.5px;">各平台表现</div>';
      html += '<div class="v3-story-grid">';
      for (const p of r.platformSummaries) {
        html += '<div class="v3-story-card">' +
          '<div class="v3-tl-head">' +
            '<strong>' + esc(p.platformLabel) + '</strong>' +
            '<span class="v3-ch-badge ' + (p.tier === "core_60" ? "v3-ch-postiz" : p.tier === "optimize_format" ? "v3-ch-lock" : "v3-ch-cua") + '">' + (p.lowConfidence ? "仅供观察" : esc(p.tierLabel)) + '</span>' +
          '</div>' +
          '<div class="v3-heat-bar"><div class="v3-heat-fill" style="width:' + Math.min(100, p.avgHeatScore) + '%;"></div></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-2);">' +
            '<span>Heat ' + p.avgHeatScore + '/100 · 阅读 ' + p.totalViews + '</span>' +
            '<span>' + (p.curveType === "burst_48h" ? "48h 爆发型" : "长尾搜索型") + (p.lowConfidence ? " · n=" + p.sampleCount + " (低置信)" : "") + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + (p.lowConfidence ? "先积累同类样本，再比较投入" : esc(p.recommendation)) + '</div>' +
        '</div>';
      }
      html += '</div>';
    }
    html += '</div></details>';
  }

  if (r.radarSources && r.radarSources.length > 0) {
    html += '<details style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;"><summary style="cursor:pointer;font-size:12px;color:var(--text-2);">可选的调研与巡检工具 · 未检测连接状态</summary>' +
      '<div class="v3-story-chips" style="margin-top:6px;">' +
      r.radarSources.map((rs) => '<span class="v3-ch-badge v3-ch-cua">' + esc(rs.name) + '</span>').join("") +
      '</div></details>';
  }
  html += '</div>';
  c.innerHTML = html;
  if (prevScrollTop) c.scrollTop = prevScrollTop;
  const nextListEl = $("#g-post-list");
  if (nextListEl && prevListScroll) nextListEl.scrollTop = prevListScroll;

  c.querySelectorAll("[data-ins-tl-filter]").forEach((btn) => {
    btn.onclick = () => {
      state.timelineFilter = btn.dataset.insTlFilter || "all";
      state.timelineMode = "feed";
      state.view = "timeline";
      syncWorkUrl(state.selectedWorkId, "timeline");
      render();
    };
  });
  c.querySelectorAll("[data-analyze-work]").forEach(b => b.onclick = () => openWork(b.dataset.analyzeWork));
  c.querySelectorAll("[data-g-open-work]").forEach(b => b.onclick = () => openWork(b.dataset.gOpenWork));
  const btnSave = $("#btn-save-metrics");
  if (btnSave) {
    btnSave.onclick = async () => {
      if (btnSave.disabled) return;
      const mViews = ($("#met-views") ? $("#met-views").value.trim() : "");
      const mLikes = ($("#met-likes") ? $("#met-likes").value.trim() : "");
      const mSaves = ($("#met-saves") ? $("#met-saves").value.trim() : "");
      const mComments = ($("#met-comments") ? $("#met-comments").value.trim() : "");
      const mFilled = [mViews, mLikes, mSaves, mComments].filter((v) => v !== "");
      if (mFilled.length === 0) {
        return toast("请至少填写一项指标数值后再保存", true);
      }
      if (mFilled.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)) {
        return toast("指标数值必须为非负数字，不能填写负数", true);
      }
      btnSave.disabled = true;
      try {
        const wId = $("#met-work").value;
        const wObj = (state.works || []).find((x) => x.workId === wId);
        await api("/api/v3/metrics", {
          method: "POST",
          body: JSON.stringify({
            workId: wId,
            workTitle: wObj ? cleanTitle(wObj) : undefined,
            account: ($("#met-account") ? $("#met-account").value.trim() : "") || undefined,
            postId: ($("#met-post-id") ? $("#met-post-id").value.trim() : "") || undefined,
            platform: $("#met-platform").value,
            window: $("#met-window").value,
            views: mViews || undefined,
            likes: mLikes || undefined,
            saves: mSaves || undefined,
            comments: mComments || undefined,
            comment: $("#met-comment-txt").value.trim(),
          }),
        });
        await refreshCalendarAndTimeline();
        renderRail();
        renderTopbar();
        renderInsights();
        toast("已保存表现数据");
      } catch (e) { toast("写入失败：" + e.message); }
      finally { btnSave.disabled = false; }
    };
  }

  c.querySelectorAll("[data-idea-idx]").forEach((btn) => {
    btn.onclick = async () => {
      const rec = r.recommendations[Number(btn.dataset.ideaIdx)];
      if (!rec) return;
      try {
        const out = await api("/api/v3/insights/feedback", {
          method: "POST",
          body: JSON.stringify({ body: rec.suggestedIdeaBody }),
        });
        toast("已回流选题 (" + (out.via || "workdeck") + ")");
      } catch (e) { toast("回流失败：" + e.message); }
    };
  });

  // BYOA G filters, import, drill-down, learning cards & preview-only feedback
  const bindGFilter = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.onchange = async () => {
      state.byoaInsightsFilters[key] = el.value;
      await refreshCalendarAndTimeline();
      renderRail();
      renderTopbar();
      renderInsights();
    };
  };
  bindGFilter("#g-filter-platform", "platform");
  bindGFilter("#g-filter-source", "source");
  bindGFilter("#g-filter-window", "window");

  const selectPostInPlace = (postKey) => {
    state.byoaInsightsSelectedPostKey = postKey || "";
    const gPosts = (state.byoaInsights && state.byoaInsights.posts) || [];
    const target = gPosts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || gPosts[0] || null;
    if (!target) return;
    c.querySelectorAll("[data-g-select-post]").forEach((el) => {
      const active = el.dataset.gSelectPost === target.postKey;
      el.classList.toggle("active", active);
      el.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const detailEl = $("#g-selected-detail");
    if (detailEl) {
      detailEl.innerHTML = renderByoaSelectedPostInnerHtml(target);
      detailEl.querySelectorAll("[data-g-open-work]").forEach((b) => { b.onclick = () => openWork(b.dataset.gOpenWork); });
      detailEl.querySelectorAll("[data-g-drill-post]").forEach((dot) => { dot.onclick = () => selectPostInPlace(dot.dataset.gDrillPost || ""); });
    }
  };
  const bindPostListClicks = () => {
    c.querySelectorAll("[data-g-select-post]").forEach((btn) => {
      btn.onclick = () => selectPostInPlace(btn.dataset.gSelectPost || "");
    });
  };
  c.querySelectorAll("[data-g-drill-post]").forEach((dot) => {
    dot.onclick = () => selectPostInPlace(dot.dataset.gDrillPost || "");
  });
  bindPostListClicks();

  const searchInp = $("#g-post-search");
  if (searchInp) {
    searchInp.oninput = () => {
      state.byoaInsightsSearchQuery = searchInp.value;
      const gPosts = (state.byoaInsights && state.byoaInsights.posts) || [];
      const q = searchInp.value.trim().toLowerCase();
      const matched = q
        ? gPosts.filter((p) => (p.title + " " + p.account + " " + p.externalPostId + " " + p.platform).toLowerCase().includes(q))
        : gPosts;
      const visible = matched.slice(0, state.byoaInsightsPageLimit || 30);
      const active = matched.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || visible[0] || null;
      const listEl = $("#g-post-list");
      if (listEl) {
        listEl.innerHTML = renderByoaPostListItemsHtml(visible, active);
        bindPostListClicks();
      }
      const cntEl = $("#g-post-search-count");
      if (cntEl) cntEl.textContent = "显示 " + visible.length + " / " + matched.length + " 篇";
      if (active) selectPostInPlace(active.postKey);
    };
  }
  const btnLoadMore = $("#btn-g-load-more");
  if (btnLoadMore) {
    btnLoadMore.onclick = () => {
      state.byoaInsightsPageLimit = (state.byoaInsightsPageLimit || 30) + 30;
      renderInsights();
    };
  }

  const btnGImport = $("#btn-g-import");
  if (btnGImport) {
    btnGImport.onclick = async () => {
      if (btnGImport.disabled) return;
      const origTxt = btnGImport.textContent;
      btnGImport.disabled = true;
      btnGImport.textContent = "导入中…";
      const payload = ($("#g-import-payload") ? $("#g-import-payload").value : "").trim();
      const format = $("#g-import-format") ? $("#g-import-format").value : "json";
      const defaultTimezone = $("#g-import-tz") ? $("#g-import-tz").value : "Asia/Shanghai";
      if (!payload) { toast("请先粘贴 JSON 或 CSV 数据"); return; }
      try {
        const body = format === "csv"
          ? { format: "csv", csv: payload, defaultTimezone }
          : { format: "json", items: JSON.parse(payload), defaultTimezone };
        const res = await api("/api/v3/byoa/insights/import", { method: "POST", body: JSON.stringify(body) });
        await refreshCalendarAndTimeline();
        renderRail();
        renderTopbar();
        renderInsights();
        toast("导入完成：新增 " + (res.imported || 0) + "，去重 " + (res.deduped || 0) + "，修订 " + (res.revised || 0) + (res.blockedSimulated ? "，拦截模拟 " + res.blockedSimulated : ""));
      } catch (e) { toast("导入失败：" + (e.message || e)); }
      finally { if (btnGImport.isConnected) { btnGImport.disabled = false; btnGImport.textContent = origTxt; } }
    };
  }

  const btnNewLearn = $("#btn-g-new-learning");
  if (btnNewLearn) {
    btnNewLearn.onclick = () => {
      state.byoaInsightsLearningFormOpen = !state.byoaInsightsLearningFormOpen;
      renderInsights();
    };
  }
  const btnCancelLearn = $("#btn-g-cancel-learning");
  if (btnCancelLearn) {
    btnCancelLearn.onclick = () => {
      state.byoaInsightsLearningFormOpen = false;
      renderInsights();
    };
  }
  const refreshGView = async () => {
    await refreshCalendarAndTimeline();
    renderRail();
    renderTopbar();
    renderInsights();
  };
  const withBtnBusy = async (btn, busyLabel, fn) => {
    if (!btn || btn.disabled) return;
    const orig = btn.textContent;
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.textContent = busyLabel;
    try {
      await fn();
    } finally {
      if (btn.isConnected) {
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
        btn.textContent = orig;
      }
    }
  };

  const btnSaveLearn = $("#btn-g-save-learning");
  if (btnSaveLearn) {
    btnSaveLearn.onclick = () => withBtnBusy(btnSaveLearn, "保存中…", async () => {
      const conclusion = ($("#g-learn-conclusion") ? $("#g-learn-conclusion").value : "").trim();
      const hypothesis = ($("#g-learn-hypothesis") ? $("#g-learn-hypothesis").value : "").trim();
      const scope = ($("#g-learn-scope") ? $("#g-learn-scope").value : "").trim() || "默认栏目";
      const brandId = ($("#g-learn-brand") ? $("#g-learn-brand").value : "").trim() || undefined;
      const projectId = ($("#g-learn-project") ? $("#g-learn-project").value : "").trim() || undefined;
      const expiresAt = ($("#g-learn-expires") ? $("#g-learn-expires").value : "").trim() || undefined;
      const nextVariableTest = ($("#g-learn-next-test") ? $("#g-learn-next-test").value : "").trim() || "固定其余条件只改单一变量";
      if (!conclusion || !hypothesis) { toast("请填写经验结论与可验证假设"); return; }
      const gPosts = (state.byoaInsights && state.byoaInsights.posts) || [];
      const sel = gPosts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || gPosts[0] || null;
      const bl = sel && sel.baselines ? (sel.baselines["7d"] || sel.baselines["24h"] || Object.values(sel.baselines)[0] || null) : null;
      try {
        await api("/api/v3/byoa/insights/learnings", {
          method: "POST",
          body: JSON.stringify({
            conclusion,
            hypothesis,
            scope,
            brandId,
            projectId,
            expiresAt,
            nextVariableTest,
            platform: sel ? sel.platform : undefined,
            sourceWorkId: sel ? sel.sourceWorkId : undefined,
            sourcePostKey: sel ? sel.postKey : undefined,
            sampleSize: bl ? bl.sampleSize : undefined,
            baselineSaveRateDisplay: bl ? bl.medianSaveRateDisplay : undefined,
            supportingEvidence: sel ? [{ summary: sel.title + " (" + sel.postKey + ")", postKey: sel.postKey, sourceWorkId: sel.sourceWorkId, sourceBaseRev: sel.sourceBaseRev }] : [],
          }),
        });
        state.byoaInsightsLearningFormOpen = false;
        await refreshGView();
        toast("已新建待确认经验卡");
      } catch (e) { toast("保存失败：" + (e.message || e)); }
    });
  }

  c.querySelectorAll("[data-g-confirm]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "确认中…", async () => {
      try {
        await api("/api/v3/byoa/insights/learnings/confirm", {
          method: "POST",
          body: JSON.stringify({ cardId: btn.dataset.gConfirm, actor: "author" }),
        });
        await refreshGView();
        toast("已确认并载入下轮复盘");
      } catch (e) { toast("确认失败：" + (e.message || e)); }
    });
  });
  c.querySelectorAll("[data-g-counter]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.gCounter || "";
      state.byoaInsightsCounterCardId = state.byoaInsightsCounterCardId === cid ? "" : cid;
      renderInsights();
      const inp = c.querySelector('[data-g-counter-input="' + cid + '"]');
      if (inp) inp.focus();
    };
  });
  c.querySelectorAll("[data-g-counter-cancel]").forEach((btn) => {
    btn.onclick = () => {
      state.byoaInsightsCounterCardId = "";
      renderInsights();
    };
  });
  c.querySelectorAll("[data-g-counter-submit]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "提交中…", async () => {
      const cid = btn.dataset.gCounterSubmit || "";
      const inp = c.querySelector('[data-g-counter-input="' + cid + '"]');
      const summary = inp ? String(inp.value || "").trim() : "";
      if (!summary) { toast("请输入反例说明"); return; }
      try {
        await api("/api/v3/byoa/insights/learnings/counter", {
          method: "POST",
          body: JSON.stringify({ cardId: cid, summary }),
        });
        state.byoaInsightsCounterCardId = "";
        await refreshGView();
        toast("已添加反例并降级经验卡");
      } catch (e) { toast("提交反例失败：" + (e.message || e)); }
    });
  });
  c.querySelectorAll("[data-g-revoke]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "撤销中…", async () => {
      try {
        await api("/api/v3/byoa/insights/learnings/revoke", {
          method: "POST",
          body: JSON.stringify({ cardId: btn.dataset.gRevoke, actor: "author", reason: "作者撤销" }),
        });
        await refreshGView();
        toast("已撤销经验卡");
      } catch (e) { toast("撤销失败：" + (e.message || e)); }
    });
  });
  c.querySelectorAll("[data-g-feedback]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "预览中…", async () => {
      const lc = ((state.byoaInsights && state.byoaInsights.learnings) || []).find((x) => x.id === btn.dataset.gFeedback);
      if (!lc) return;
      try {
        const out = await api("/api/v3/byoa/insights/feedback", {
          method: "POST",
          body: JSON.stringify({
            title: lc.conclusion,
            hypothesis: lc.hypothesis,
            platform: lc.platform,
            sourceWorkId: lc.sourceWorkId,
            learningCardId: lc.id,
          }),
        });
        state.byoaInsightsFeedbackPreview = out.result || null;
        renderInsights();
        const pv = $("#g-feedback-preview");
        if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "nearest" });
        toast((out.result && out.result.reason) || "已预览选题回流");
      } catch (e) { toast("回流预览失败：" + (e.message || e)); }
    });
  });
}

let cachedThemeToggleBtn = null;
function syncThemeTogglePlacement() {
  if (!cachedThemeToggleBtn) cachedThemeToggleBtn = $("#btn-theme-toggle");
  if (!cachedThemeToggleBtn) return;
  if (!cachedThemeToggleBtn.onclick) {
    cachedThemeToggleBtn.onclick = () => {
      applyTheme(isEffectiveDarkTheme() ? "light" : "dark");
      renderTopbar();
    };
  }
  const isMobile = window.innerWidth <= 799;
  const target = isMobile ? $("#topbar .v3-topbar-right") : $(".v3-rail-footer-row");
  if (target && cachedThemeToggleBtn.parentElement !== target) {
    target.appendChild(cachedThemeToggleBtn);
  }
}
window.addEventListener("resize", syncThemeTogglePlacement);

function injectResponsiveTopbarControls() {
  const left = $("#topbar .v3-topbar-left");
  if (left && !$("#btn-toggle-rail")) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-toggle-rail";
    btn.className = "v3-mobile-nav-btn";
    btn.setAttribute("aria-label", "打开导航菜单");
    btn.innerHTML = uiIcon("menu", 16);
    btn.onclick = () => document.body.classList.toggle("v3-rail-open");
    left.prepend(btn);
  }
  const right = $("#topbar .v3-topbar-right");
  const lastId = getLastWorkId();
  if (right && lastId && findWorkEntry(lastId) && !(state.view === "works" && state.selectedWorkId === lastId) && !$("#btn-resume-last-work")) {
    const resumeBtn = document.createElement("button");
    resumeBtn.type = "button";
    resumeBtn.id = "btn-resume-last-work";
    resumeBtn.className = "v3-btn v3-btn-ghost v3-btn-sm";
    resumeBtn.textContent = "继续上次编辑";
    resumeBtn.onclick = () => openWork(lastId, "works");
    right.prepend(resumeBtn);
  }
  syncThemeTogglePlacement();
}

`;
