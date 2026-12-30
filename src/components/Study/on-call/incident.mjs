/**
 * 《凌晨 02:13》SRE 值班故障演练 — 纯状态机与模拟数据模块
 * 无外部依赖、无副作用、兼容静态 SSR。
 */

export const PASS_THRESHOLD_MS = 300;
export const REQUIRED_HEALTHY_WINDOWS = 2;

export const INCIDENT_META = Object.freeze({
  id: 'inc-0213-checkout-p95',
  title: '凌晨 02:13 · 结算延迟告警',
  severity: 'P1',
  simulationBadge: '模拟演练',
  alertTime: '02:13',
  baselineP95Ms: 180,
  spikeP95Ms: 2400,
});

export const EVIDENCE_ITEMS = Object.freeze([
  {
    id: 'slow_trace',
    label: '慢请求链路（tr-0213-8f4a9c，总耗时 2500ms）',
    category: '链路',
  },
  {
    id: 'fast_trace',
    label: '快请求对照链路（tr-0213-2b7e1d，总耗时 172ms）',
    category: '链路',
  },
  {
    id: 'pool_acquire_span',
    label: '瓶颈 Span 明细（取连接 2100ms vs SQL 40ms）',
    category: '链路',
  },
  {
    id: 'release_record',
    label: '发布记录（CHG-2026-0212 库存连接池上限 30→3）',
    category: '发布',
  },
  {
    id: 'correlated_logs',
    label: '关联日志（连接池排队与报表节点隔离记录）',
    category: '日志',
  },
]);

export const ACTIONS = Object.freeze([
  {
    id: 'scale_report',
    label: '扩容报表任务节点',
    detail: '为 report-worker 增加 2 个计算副本以分摊 CPU 负载',
    targetService: 'report-worker',
  },
  {
    id: 'increase_retry',
    label: '调高结算重试次数',
    detail: '将 checkout-gateway 调用库存服务的重试上限由 1 调至 3',
    targetService: 'checkout-gateway',
  },
  {
    id: 'rollback_pool',
    label: '回退库存服务近期配置',
    detail: '将 inventory-svc 配置回滚至变更 CHG-2026-0212 之前版本',
    targetService: 'inventory-svc',
  },
]);

export const HINTS = Object.freeze([
  '先别急着处理高 CPU 告警，切到「链路」对比快慢两条请求，看看 2500ms 主要消耗在哪个服务。',
  '点开慢请求 tr-0213-8f4a9c 的瀑布图：inventory-svc 耗时 2200ms，但 SQL 仅 40ms，2100ms 卡在 db.pool.acquire（取连接）。',
  '查看 02:12 的发布记录或关联日志确认连接池上限变更，执行配置回退后，手动连续观察两个采样窗口确认 P95 < 300ms。',
]);

export const RELEASE_RECORDS = Object.freeze([
  {
    id: 'REL-0211-RPT',
    time: '02:11:40',
    service: 'report-worker',
    operator: 'cron-scheduler',
    summary: '日终离线对账任务定时拉起（独立计算节点池，不承接在线结算流量）',
    diff: 'job=daily_reconcile concurrency=4',
  },
  {
    id: 'CHG-2026-0212',
    time: '02:12:15',
    service: 'inventory-svc',
    operator: 'deploy-bot',
    summary: '生产配置热更新：同步库存服务数据库连接池参数',
    diff: 'db.pool.max_size: 30 -> 3',
  },
  {
    id: 'CHK-0212-GW',
    time: '02:12:50',
    service: 'checkout-gateway',
    operator: 'health-probe',
    summary: '网关路由巡检通过，近 24 小时无代码或配置发布',
    diff: 'no-op',
  },
]);

export const TRACES = Object.freeze([
  {
    traceId: 'tr-0213-8f4a9c',
    kind: 'slow',
    label: '慢请求',
    time: '02:13:08.412',
    endpoint: 'POST /api/v1/checkout/submit',
    status: '200 OK',
    totalMs: 2500,
    spans: [
      {
        id: 'sp-slow-gw',
        service: 'checkout-gateway',
        operation: 'POST /api/v1/checkout/submit',
        depth: 0,
        startMs: 0,
        durationMs: 2500,
        highlight: false,
        tags: {
          'http.status_code': '200',
          'retry.max_attempts': '1',
          'route.cluster': 'checkout-prod-a',
        },
      },
      {
        id: 'sp-slow-order',
        service: 'order-svc',
        operation: 'validateOrder',
        depth: 1,
        startMs: 10,
        durationMs: 80,
        highlight: false,
        tags: {
          'order.items': '3',
          'cache.hit': 'true',
        },
      },
      {
        id: 'sp-slow-inv',
        service: 'inventory-svc',
        operation: 'reserveStock',
        depth: 1,
        startMs: 95,
        durationMs: 2200,
        highlight: true,
        tags: {
          'sku.count': '3',
          'db.pool.active': '3 / 3',
          'db.pool.waiting': '27',
        },
      },
      {
        id: 'sp-slow-acquire',
        service: 'inventory-svc',
        operation: 'db.pool.acquire',
        depth: 2,
        startMs: 110,
        durationMs: 2100,
        highlight: true,
        evidenceKey: 'pool_acquire_span',
        tags: {
          'pool.name': 'inventory-primary',
          'pool.wait_ms': '2100',
          'pool.max_size': '3',
        },
      },
      {
        id: 'sp-slow-sql',
        service: 'inventory-svc',
        operation: 'mysql.query (UPDATE stock)',
        depth: 2,
        startMs: 2210,
        durationMs: 40,
        highlight: false,
        evidenceKey: 'pool_acquire_span',
        tags: {
          'db.system': 'mysql',
          'db.rows_affected': '3',
          'db.elapsed_ms': '40',
        },
      },
      {
        id: 'sp-slow-pay',
        service: 'payment-svc',
        operation: 'createIntent',
        depth: 1,
        startMs: 2300,
        durationMs: 180,
        highlight: false,
        tags: {
          'channel': 'sandbox-pay',
          'result': 'created',
        },
      },
    ],
  },
  {
    traceId: 'tr-0213-2b7e1d',
    kind: 'fast',
    label: '快请求',
    time: '02:13:09.105',
    endpoint: 'POST /api/v1/checkout/submit',
    status: '200 OK',
    totalMs: 172,
    spans: [
      {
        id: 'sp-fast-gw',
        service: 'checkout-gateway',
        operation: 'POST /api/v1/checkout/submit',
        depth: 0,
        startMs: 0,
        durationMs: 172,
        highlight: false,
        tags: {
          'http.status_code': '200',
          'retry.max_attempts': '1',
          'route.cluster': 'checkout-prod-a',
        },
      },
      {
        id: 'sp-fast-order',
        service: 'order-svc',
        operation: 'validateOrder',
        depth: 1,
        startMs: 6,
        durationMs: 36,
        highlight: false,
        tags: {
          'order.items': '1',
          'cache.hit': 'true',
        },
      },
      {
        id: 'sp-fast-inv',
        service: 'inventory-svc',
        operation: 'reserveStock',
        depth: 1,
        startMs: 44,
        durationMs: 52,
        highlight: false,
        tags: {
          'sku.count': '1',
          'db.pool.waiting': '0',
        },
      },
      {
        id: 'sp-fast-acquire',
        service: 'inventory-svc',
        operation: 'db.pool.acquire',
        depth: 2,
        startMs: 48,
        durationMs: 4,
        highlight: false,
        tags: {
          'pool.name': 'inventory-primary',
          'pool.wait_ms': '4',
        },
      },
      {
        id: 'sp-fast-sql',
        service: 'inventory-svc',
        operation: 'mysql.query (UPDATE stock)',
        depth: 2,
        startMs: 52,
        durationMs: 38,
        highlight: false,
        tags: {
          'db.system': 'mysql',
          'db.rows_affected': '1',
          'db.elapsed_ms': '38',
        },
      },
      {
        id: 'sp-fast-pay',
        service: 'payment-svc',
        operation: 'createIntent',
        depth: 1,
        startMs: 98,
        durationMs: 68,
        highlight: false,
        tags: {
          'channel': 'sandbox-pay',
          'result': 'created',
        },
      },
    ],
  },
]);

const INITIAL_SERIES = Object.freeze([
  { time: '02:09', checkoutP95Ms: 176, reportCpuPct: 36, poolQueue: 0, marker: null },
  { time: '02:10', checkoutP95Ms: 182, reportCpuPct: 39, poolQueue: 0, marker: null },
  { time: '02:11', checkoutP95Ms: 180, reportCpuPct: 86, poolQueue: 0, marker: '报表任务启动' },
  { time: '02:12', checkoutP95Ms: 185, reportCpuPct: 92, poolQueue: 1, marker: 'CHG-2026-0212' },
  { time: '02:13', checkoutP95Ms: 2400, reportCpuPct: 94, poolQueue: 27, marker: 'P95 告警触发' },
]);

const INITIAL_LOGS = Object.freeze([
  {
    id: 'log-1',
    time: '02:11:40.102',
    level: 'INFO',
    service: 'report-worker',
    traceId: null,
    message: 'daily_reconcile started on isolated worker pool (no online checkout traffic)',
  },
  {
    id: 'log-2',
    time: '02:12:15.318',
    level: 'INFO',
    service: 'deploy-bot',
    traceId: null,
    message: 'applied CHG-2026-0212 on inventory-svc: db.pool.max_size 30 -> 3',
  },
  {
    id: 'log-3',
    time: '02:13:08.522',
    level: 'WARN',
    service: 'inventory-svc',
    traceId: 'tr-0213-8f4a9c',
    message: 'db.pool.acquire waiting: active=3/3 queue_depth=27',
  },
  {
    id: 'log-4',
    time: '02:13:09.160',
    level: 'INFO',
    service: 'inventory-svc',
    traceId: 'tr-0213-2b7e1d',
    message: 'reserveStock ok: acquire=4ms sql=38ms total=52ms',
  },
  {
    id: 'log-5',
    time: '02:13:10.662',
    level: 'WARN',
    service: 'inventory-svc',
    traceId: 'tr-0213-8f4a9c',
    message: 'slow reserveStock: acquire=2100ms sql=40ms total=2200ms',
  },
  {
    id: 'log-6',
    time: '02:13:10.912',
    level: 'WARN',
    service: 'checkout-gateway',
    traceId: 'tr-0213-8f4a9c',
    message: 'POST /api/v1/checkout/submit completed in 2500ms (p95_window=2400ms)',
  },
  {
    id: 'log-7',
    time: '02:13:12.004',
    level: 'WARN',
    service: 'report-worker',
    traceId: null,
    message: 'worker cpu_usage=94% (batch_reconcile running on dedicated node group)',
  },
]);

function formatClockMinute(minuteOffsetFrom0213) {
  const totalMinutes = 2 * 60 + 13 + minuteOffsetFrom0213;
  const hh = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getActionMeta(actionId) {
  return ACTIONS.find((item) => item.id === actionId) || null;
}

function computeNextTelemetry(activeActions, stepIndex) {
  const hasScaleReport = activeActions.includes('scale_report');
  const hasRetry = activeActions.includes('increase_retry');
  const hasRollback = activeActions.includes('rollback_pool');

  const reportCpuPct = hasScaleReport
    ? stepIndex % 2 === 0
      ? 34
      : 31
    : stepIndex % 2 === 0
      ? 93
      : 95;

  if (hasRollback) {
    // 回退配置后连接池恢复 30，排队消退；即使未撤回其他项，首个窗口回落至 ~235ms，第二个窗口稳定在 ~182ms
    const jitter = hasRetry ? 18 : 0;
    const isFirstRecovery = stepIndex === 1;
    const checkoutP95Ms = (isFirstRecovery ? 235 : 182) + jitter;
    return {
      checkoutP95Ms,
      reportCpuPct,
      poolQueue: 0,
      poolMax: 30,
      note:
        checkoutP95Ms < PASS_THRESHOLD_MS
          ? `连接池上限已恢复 30，排队清零，结算 P95 降至 ${checkoutP95Ms}ms`
          : `结算 P95 为 ${checkoutP95Ms}ms`,
    };
  }

  if (hasRetry) {
    const checkoutP95Ms = stepIndex % 2 === 1 ? 3480 : 3920;
    const poolQueue = stepIndex % 2 === 1 ? 56 : 71;
    return {
      checkoutP95Ms,
      reportCpuPct,
      poolQueue,
      poolMax: 3,
      note: `重试放大了库存请求，连接池排队升至 ${poolQueue}，结算 P95 恶化至 ${checkoutP95Ms}ms`,
    };
  }

  if (hasScaleReport) {
    const checkoutP95Ms = stepIndex % 2 === 1 ? 2380 : 2420;
    return {
      checkoutP95Ms,
      reportCpuPct,
      poolQueue: 28,
      poolMax: 3,
      note: `报表节点 CPU 降至 ${reportCpuPct}%，但结算 P95 仍高达 ${checkoutP95Ms}ms`,
    };
  }

  const checkoutP95Ms = stepIndex % 2 === 1 ? 2410 : 2390;
  return {
    checkoutP95Ms,
    reportCpuPct,
    poolQueue: 27,
    poolMax: 3,
    note: `未变更有效根因配置，结算 P95 持续在 ${checkoutP95Ms}ms`,
  };
}

export function createInitialState() {
  return {
    activeView: 'metrics',
    selectedTraceId: TRACES[0].traceId,
    selectedSpanId: TRACES[0].spans[0].id,
    logTraceFilter: null,
    releasePanelOpen: false,
    hintCount: 0,
    minuteOffset: 0,
    roundObserveCount: 0,
    windowsSinceRollback: 0,
    healthyWindowStreak: 0,
    activeActions: [],
    actionHistory: [],
    inspectedEvidence: [],
    series: INITIAL_SERIES.map((pt) => ({ ...pt })),
    logs: INITIAL_LOGS.map((entry) => ({ ...entry })),
    timeline: [
      {
        id: 'tl-0',
        time: '02:13',
        type: 'alert',
        title: '收到 P1 告警：结算服务 P95 延迟由 180ms 飙升至 2400ms',
        detail: '请通过指标、链路、日志定位根因，执行处置并手动观察连续两个采样窗口。',
      },
    ],
    lastFeedback: '告警触发于 02:13，可切换指标 / 链路 / 日志排查，再选择处置并手动推进采样窗口。',
    passed: false,
  };
}

export function resetIncident() {
  return createInitialState();
}

export function inspectEvidence(state, evidenceId, customDetail) {
  if (state.passed || !EVIDENCE_ITEMS.some((item) => item.id === evidenceId)) {
    return state;
  }
  if (state.inspectedEvidence.includes(evidenceId)) {
    return state;
  }
  const meta = EVIDENCE_ITEMS.find((item) => item.id === evidenceId);
  const currentClock = formatClockMinute(state.minuteOffset);
  return {
    ...state,
    inspectedEvidence: [...state.inspectedEvidence, evidenceId],
    timeline: [
      ...state.timeline,
      {
        id: `tl-${state.timeline.length}`,
        time: currentClock,
        type: 'inspect',
        title: `核查证据：${meta.label}`,
        detail: customDetail || `已在「${meta.category}」视图中查看该项线索。`,
      },
    ],
  };
}

export function setActiveView(state, view) {
  if (!['metrics', 'traces', 'logs'].includes(view)) {
    return state;
  }
  let next = { ...state, activeView: view };
  if (view === 'traces') {
    const selectedTrace = TRACES.find((t) => t.traceId === next.selectedTraceId) || TRACES[0];
    const evidenceId = selectedTrace.kind === 'slow' ? 'slow_trace' : 'fast_trace';
    next = inspectEvidence(next, evidenceId, `查看了 ${selectedTrace.label} ${selectedTrace.traceId}`);
  } else if (view === 'logs') {
    next = inspectEvidence(next, 'correlated_logs', '切入日志视图核查服务与链路日志');
  }
  return next;
}

export function toggleReleasePanel(state, forceOpen) {
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !state.releasePanelOpen;
  let next = { ...state, releasePanelOpen: nextOpen };
  if (nextOpen) {
    next = inspectEvidence(
      next,
      'release_record',
      '核查 02:11–02:12 发布记录，发现 inventory-svc 变更 CHG-2026-0212（30→3）'
    );
  }
  return next;
}

export function selectTrace(state, traceId) {
  const trace = TRACES.find((item) => item.traceId === traceId);
  if (!trace) return state;
  let next = {
    ...state,
    logTraceFilter: trace.traceId,
    selectedTraceId: trace.traceId,
    selectedSpanId: trace.spans[0].id,
  };
  const evidenceId = trace.kind === 'slow' ? 'slow_trace' : 'fast_trace';
  next = inspectEvidence(next, evidenceId, `点选了 ${trace.label} ${trace.traceId}（${trace.totalMs}ms）`);
  return next;
}

export function selectSpan(state, traceId, spanId) {
  const trace = TRACES.find((item) => item.traceId === traceId);
  if (!trace) return state;
  const span = trace.spans.find((item) => item.id === spanId);
  if (!span) return state;

  let next = {
    ...state,
    logTraceFilter: trace.traceId,
    selectedTraceId: trace.traceId,
    selectedSpanId: span.id,
  };
  const traceEvidenceId = trace.kind === 'slow' ? 'slow_trace' : 'fast_trace';
  next = inspectEvidence(next, traceEvidenceId, `点选了 ${trace.label} ${trace.traceId}`);

  if (span.evidenceKey) {
    next = inspectEvidence(
      next,
      span.evidenceKey,
      `点选 ${span.service} / ${span.operation}（耗时 ${span.durationMs}ms）`
    );
  }
  return next;
}

export function setLogTraceFilter(state, traceId) {
  let next = {
    ...state,
    logTraceFilter: traceId || null,
  };
  if (next.activeView === 'logs') {
    next = inspectEvidence(next, 'correlated_logs', traceId ? `按 ${traceId} 过滤关联日志` : '查看全部服务日志');
  }
  return next;
}

export function revealNextHint(state) {
  if (state.hintCount >= HINTS.length) {
    return state;
  }
  const nextCount = state.hintCount + 1;
  const currentClock = formatClockMinute(state.minuteOffset);
  return {
    ...state,
    hintCount: nextCount,
    timeline: [
      ...state.timeline,
      {
        id: `tl-${state.timeline.length}`,
        time: currentClock,
        type: 'hint',
        title: `查看第 ${nextCount} 条提示`,
        detail: HINTS[nextCount - 1],
      },
    ],
  };
}

export function applyAction(state, actionId) {
  if (state.passed) return state;
  const action = getActionMeta(actionId);
  if (!action) return state;
  if (state.activeActions.includes(actionId)) {
    return {
      ...state,
      lastFeedback: `「${action.label}」已在生效中，请手动观察采样窗口或先撤回。`,
    };
  }

  const currentClock = formatClockMinute(state.minuteOffset);
  const nextActive = [...state.activeActions, actionId];
  const logId = `log-${state.logs.length + 1}`;
  const actionLogMsg =
    actionId === 'scale_report'
      ? 'scaled report-worker replicas 2 -> 4 (checkout-gateway routing unchanged)'
      : actionId === 'increase_retry'
        ? 'updated checkout-gateway inventory retry_max_attempts 1 -> 3'
        : 'rolled back CHG-2026-0212 on inventory-svc: db.pool.max_size 3 -> 30';

  return {
    ...state,
    activeActions: nextActive,
    actionHistory: [...state.actionHistory, { actionId, op: 'apply', time: currentClock }],
    roundObserveCount: 0,
    windowsSinceRollback: actionId === 'rollback_pool' ? 0 : state.windowsSinceRollback,
    healthyWindowStreak: actionId === 'rollback_pool' ? 0 : state.healthyWindowStreak,
    logs: [
      ...state.logs,
      {
        id: logId,
        time: `${currentClock}:05.000`,
        level: 'INFO',
        service: action.targetService,
        traceId: null,
        message: `[处置执行] ${actionLogMsg}`,
      },
    ],
    timeline: [
      ...state.timeline,
      {
        id: `tl-${state.timeline.length}`,
        time: currentClock,
        type: 'action',
        title: `执行处置：${action.label}`,
        detail: `${action.detail}。请手动观察连续两个采样窗口。`,
      },
    ],
    lastFeedback: `已执行「${action.label}」，请点击「观察下一采样窗口」手动确认连续两个窗口的指标变化。`,
  };
}

export function undoAction(state, targetActionId) {
  if (state.passed) return state;
  if (state.activeActions.length === 0) return state;

  const actionId = targetActionId || state.activeActions[state.activeActions.length - 1];
  if (!state.activeActions.includes(actionId)) return state;

  const action = getActionMeta(actionId);
  const currentClock = formatClockMinute(state.minuteOffset);
  const nextActive = state.activeActions.filter((id) => id !== actionId);
  const logId = `log-${state.logs.length + 1}`;
  const undoLogMsg =
    actionId === 'scale_report'
      ? 'reverted report-worker replicas 4 -> 2'
      : actionId === 'increase_retry'
        ? 'reverted checkout-gateway inventory retry_max_attempts 3 -> 1'
        : 'reverted rollback on inventory-svc: db.pool.max_size 30 -> 3';

  return {
    ...state,
    activeActions: nextActive,
    actionHistory: [...state.actionHistory, { actionId, op: 'undo', time: currentClock }],
    roundObserveCount: 0,
    windowsSinceRollback: actionId === 'rollback_pool' ? 0 : state.windowsSinceRollback,
    healthyWindowStreak: actionId === 'rollback_pool' ? 0 : state.healthyWindowStreak,
    logs: [
      ...state.logs,
      {
        id: logId,
        time: `${currentClock}:12.000`,
        level: 'INFO',
        service: action.targetService,
        traceId: null,
        message: `[撤回处置] ${undoLogMsg}`,
      },
    ],
    timeline: [
      ...state.timeline,
      {
        id: `tl-${state.timeline.length}`,
        time: currentClock,
        type: 'undo',
        title: `撤回处置：${action.label}`,
        detail: '已恢复该项变更，可重新选择处置并观察采样窗口。',
      },
    ],
    lastFeedback: `已撤回「${action.label}」，可继续排查、执行新处置或观察下一个采样窗口。`,
  };
}

export function observeWindow(state) {
  if (state.passed) return state;

  const nextMinuteOffset = state.minuteOffset + 1;
  const nextTime = formatClockMinute(nextMinuteOffset);
  const hasRollback = state.activeActions.includes('rollback_pool');
  const nextRollbackWindows = hasRollback ? state.windowsSinceRollback + 1 : 0;
  const stepIndex = hasRollback ? nextRollbackWindows : nextMinuteOffset;
  const telemetry = computeNextTelemetry(state.activeActions, stepIndex);

  const isHealthy = telemetry.checkoutP95Ms < PASS_THRESHOLD_MS;
  const nextHealthyStreak = isHealthy ? state.healthyWindowStreak + 1 : 0;
  const nextPassed = nextHealthyStreak >= REQUIRED_HEALTHY_WINDOWS;

  const lastActionId = state.activeActions[state.activeActions.length - 1] || null;
  const marker =
    nextPassed
      ? '双窗达标'
      : isHealthy
        ? '达标 1/2'
        : lastActionId === 'increase_retry'
          ? '排队加剧'
          : lastActionId === 'scale_report'
            ? 'CPU降/P95高'
            : null;

  const nextSeries = [
    ...state.series,
    {
      time: nextTime,
      checkoutP95Ms: telemetry.checkoutP95Ms,
      reportCpuPct: telemetry.reportCpuPct,
      poolQueue: telemetry.poolQueue,
      marker,
    },
  ];

  const nextLogs = [
    ...state.logs,
    {
      id: `log-${state.logs.length + 1}`,
      time: `${nextTime}:00.210`,
      level: isHealthy ? 'INFO' : 'WARN',
      service: 'inventory-svc',
      traceId: null,
      message: `window=${nextTime} pool_max=${telemetry.poolMax} queue_depth=${telemetry.poolQueue} checkout_p95=${telemetry.checkoutP95Ms}ms`,
    },
    {
      id: `log-${state.logs.length + 2}`,
      time: `${nextTime}:00.450`,
      level: telemetry.reportCpuPct > 80 ? 'WARN' : 'INFO',
      service: 'report-worker',
      traceId: null,
      message: `window=${nextTime} report_worker_cpu=${telemetry.reportCpuPct}%`,
    },
  ];

  const nextTimeline = [
    ...state.timeline,
    {
      id: `tl-${state.timeline.length}`,
      time: nextTime,
      type: 'observe',
      title: `采样窗口 ${nextTime}：结算 P95 ${telemetry.checkoutP95Ms}ms，报表 CPU ${telemetry.reportCpuPct}%`,
      detail: `${telemetry.note}（连续达标 ${nextHealthyStreak}/${REQUIRED_HEALTHY_WINDOWS}）。`,
    },
  ];

  if (nextPassed) {
    nextTimeline.push({
      id: `tl-${nextTimeline.length}`,
      time: nextTime,
      type: 'resolved',
      title: '故障恢复确认：连续两个采样窗口结算 P95 < 300ms',
      detail: '值班告警解除，已生成行动时间线与证据核查复盘。',
    });
  }

  return {
    ...state,
    minuteOffset: nextMinuteOffset,
    roundObserveCount: state.roundObserveCount + 1,
    windowsSinceRollback: nextRollbackWindows,
    healthyWindowStreak: nextHealthyStreak,
    series: nextSeries,
    logs: nextLogs,
    timeline: nextTimeline,
    passed: nextPassed,
    lastFeedback: nextPassed
      ? `已连续 2 个采样窗口 P95 < ${PASS_THRESHOLD_MS}ms，结算服务恢复稳定，值班过关。`
      : `${nextTime} 采样完成：${telemetry.note}（达标窗口 ${nextHealthyStreak}/${REQUIRED_HEALTHY_WINDOWS}）。`,
  };
}

export function getPostMortem(state) {
  const checkedEvidence = EVIDENCE_ITEMS.filter((item) =>
    state.inspectedEvidence.includes(item.id)
  );
  const missedEvidence = EVIDENCE_ITEMS.filter(
    (item) => !state.inspectedEvidence.includes(item.id)
  );
  const guessedWithoutFullEvidence = state.passed && missedEvidence.length > 0;

  let summary = '';
  if (!state.passed) {
    summary = '故障尚未恢复，仍需继续定位并连续验证两个达标采样窗口。';
  } else if (missedEvidence.length === 0) {
    summary = '取连接耗时 2100 ms，执行 SQL 只用了 40 ms。回退连接池上限后，两次采样都达标了。';
  } else {
    summary = `库存连接池上限从 30 降到 3，导致请求排队。回退后延迟恢复，还有 ${missedEvidence.length} 项证据可以回看。`;
  }

  return {
    passed: state.passed,
    guessedWithoutFullEvidence,
    checkedEvidence,
    missedEvidence,
    checkedCount: checkedEvidence.length,
    totalEvidenceCount: EVIDENCE_ITEMS.length,
    timeline: state.timeline,
    summary,
  };
}

export function buildCompletionResult(state) {
  const postMortem = getPostMortem(state);
  const latestPoint = state.series[state.series.length - 1];
  return {
    incidentId: INCIDENT_META.id,
    passed: state.passed,
    resolvedAt: latestPoint.time,
    finalP95Ms: latestPoint.checkoutP95Ms,
    healthyWindowStreak: state.healthyWindowStreak,
    actionsTaken: state.actionHistory.map((item) => ({ ...item })),
    checkedEvidenceIds: postMortem.checkedEvidence.map((item) => item.id),
    missedEvidenceIds: postMortem.missedEvidence.map((item) => item.id),
    guessedWithoutFullEvidence: postMortem.guessedWithoutFullEvidence,
    hintsUsed: state.hintCount,
  };
}
