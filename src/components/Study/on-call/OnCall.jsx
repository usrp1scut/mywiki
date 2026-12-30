import React, { useEffect, useId, useRef, useState } from 'react';
import BenchShortcut from '../BenchShortcut';
import styles from './OnCall.module.css';
import {
  INCIDENT_META,
  PASS_THRESHOLD_MS,
  REQUIRED_HEALTHY_WINDOWS,
  ACTIONS,
  HINTS,
  RELEASE_RECORDS,
  TRACES,
  createInitialState,
  resetIncident,
  setActiveView,
  toggleReleasePanel,
  selectTrace,
  selectSpan,
  setLogTraceFilter,
  revealNextHint,
  applyAction,
  undoAction,
  observeWindow,
  getPostMortem,
  buildCompletionResult,
} from './incident.mjs';

const VIEW_TABS = [
  { id: 'metrics', label: '指标' },
  { id: 'traces', label: '链路' },
  { id: 'logs', label: '日志' },
];

const LOG_SERVICES = ['全部', 'inventory-svc', 'checkout-gateway', 'report-worker', 'deploy-bot'];

// The monitor can be narrower on a two-column laptop than on a tablet.
function usePlotWidth() {
  const plot = useRef(null);
  const [width, setWidth] = useState(660);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(240, Math.floor(entry.contentRect.width)));
    });
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, []);
  return [plot, width];
}

function MetricsChart({ series: history, onClickReleaseMarker }) {
  const series = history.slice(-9);
  const [plot, width] = usePlotWidth();
  const p95Height = 196;
  const cpuHeight = 112;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const p95PlotH = p95Height - padTop - padBottom;
  const cpuPlotH = cpuHeight - 16 - 26;

  const maxP95 = Math.max(2800, ...series.map((d) => d.checkoutP95Ms));
  const yCeiling = Math.ceil(maxP95 / 500) * 500;
  const stepX = series.length > 1 ? plotW / (series.length - 1) : plotW;

  const xOf = (idx) => padLeft + idx * stepX;
  const timeLabel = (i) => (series.length - 1 - i) % Math.ceil(44 / stepX) === 0 ? series[i].time : '';
  const yP95 = (ms) => padTop + p95PlotH - (ms / yCeiling) * p95PlotH;
  const yCpu = (pct) => 16 + cpuPlotH - (pct / 100) * cpuPlotH;

  const p95Points = series.map((d, i) => `${xOf(i).toFixed(1)},${yP95(d.checkoutP95Ms).toFixed(1)}`).join(' ');
  const cpuPoints = series.map((d, i) => `${xOf(i).toFixed(1)},${yCpu(d.reportCpuPct).toFixed(1)}`).join(' ');
  const p95Ticks = [0, Math.round(yCeiling * 0.25), Math.round(yCeiling * 0.5), Math.round(yCeiling * 0.75), yCeiling];
  const thresholdY = yP95(PASS_THRESHOLD_MS);
  const deployIdx = series.findIndex((d) => d.time === '02:12');

  return (
    <div className={styles.chartBlock} ref={plot}>
      <div className={styles.chartHeader}>
        <span className={styles.chartTitle}>结算服务 P95 延迟时间线（ms）</span>
        <span className={styles.chartLegend}>实线：结算 P95 ｜ 绿虚线：达标线 {PASS_THRESHOLD_MS}ms</span>
      </div>
      <div className={styles.svgScroll}>
        <svg
          className={styles.chartSvg}
          viewBox={`0 0 ${width} ${p95Height}`}
          role="group"
          aria-label="结算服务 P95 延迟折线图"
        >
          {p95Ticks.map((tick) => {
            const y = yP95(tick);
            return (
              <g key={tick}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className={styles.svgGridLine} />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" className={styles.svgAxisText}>
                  {tick}
                </text>
              </g>
            );
          })}

          <line
            x1={padLeft}
            y1={thresholdY}
            x2={width - padRight}
            y2={thresholdY}
            className={styles.svgThresholdLine}
          />

          {deployIdx >= 0 && (
            <g
              className={styles.svgPointInteractive}
              role="button"
              tabIndex={0}
              aria-label="查看 02:12 发布变更记录"
              onClick={onClickReleaseMarker}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClickReleaseMarker();
                }
              }}
            >
              <line
                x1={xOf(deployIdx)}
                y1={padTop}
                x2={xOf(deployIdx)}
                y2={p95Height - padBottom}
                className={styles.svgReleaseLine}
              />
              <text x={xOf(deployIdx) + (deployIdx === 0 ? 5 : -5)} textAnchor={deployIdx === 0 ? 'start' : 'end'} y={padTop + 11} className={styles.svgAxisText}>
                02:12 变更
              </text>
            </g>
          )}

          <polyline points={p95Points} className={styles.svgP95Path} />

          {series.map((d, i) => {
            const cx = xOf(i);
            const cy = yP95(d.checkoutP95Ms);
            const healthy = d.checkoutP95Ms < PASS_THRESHOLD_MS;
            return (
              <g key={d.time}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={healthy ? 'var(--oc-ok)' : 'var(--oc-danger)'}
                >
                  <title>{`${d.time} 结算 P95: ${d.checkoutP95Ms}ms`}</title>
                </circle>
                <text x={cx} y={p95Height - 8} textAnchor="middle" className={styles.svgAxisText}>
                  {timeLabel(i)}
                </text>
                {i === series.length - 1 && (
                  <text
                    x={cx}
                    y={Math.max(14, cy - 14)}
                    textAnchor="end"
                    className={styles.svgAxisText}
                  >
                    {d.checkoutP95Ms}ms
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className={styles.chartHeader}>
        <span className={styles.chartTitle}>同时间轴：报表任务节点 CPU 使用率（%）</span>
        <span className={styles.chartLegend}>report-worker 节点组</span>
      </div>
      <div className={styles.svgScroll}>
        <svg
          className={styles.chartSvg}
          viewBox={`0 0 ${width} ${cpuHeight}`}
          role="img"
          aria-label="报表任务节点 CPU 使用率折线图"
        >
          {[0, 50, 100].map((tick) => {
            const y = yCpu(tick);
            return (
              <g key={tick}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className={styles.svgGridLine} />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" className={styles.svgAxisText}>
                  {tick}%
                </text>
              </g>
            );
          })}

          <polyline points={cpuPoints} className={styles.svgCpuPath} />

          {series.map((d, i) => {
            const cx = xOf(i);
            const cy = yCpu(d.reportCpuPct);
            return (
              <g key={d.time}>
                <circle cx={cx} cy={cy} r={3.5} fill="var(--oc-cpu)">
                  <title>{`${d.time} 报表 CPU: ${d.reportCpuPct}%`}</title>
                </circle>
                <text x={cx} y={cpuHeight - 6} textAnchor="middle" className={styles.svgAxisText}>
                  {timeLabel(i)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function SpanWaterfall({ trace, selectedSpanId, onSelectSpan }) {
  const [plot, width] = usePlotWidth();
  const compact = width < 560;
  const labelW = compact ? 12 : 269;
  const barAreaW = width - labelW - (compact ? 12 : 64);
  const rowH = compact ? 50 : 36;
  const headerH = 26;
  const height = headerH + trace.spans.length * rowH + 10;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className={styles.svgScroll} ref={plot}>
      <svg
        className={styles.chartSvg}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={`${trace.traceId} 链路 Span 瀑布图`}
      >
        {ticks.map((ratio) => {
          const x = labelW + ratio * barAreaW;
          const ms = Math.round(trace.totalMs * ratio);
          return (
            <g key={ratio}>
              <line x1={x} y1={headerH} x2={x} y2={height - 6} className={styles.svgGridLine} />
              <text x={x} y={16} textAnchor={ratio === 1 ? 'end' : ratio === 0 ? 'start' : 'middle'} className={styles.svgAxisText}>
                {ms}ms
              </text>
            </g>
          );
        })}

        {trace.spans.map((span, idx) => {
          const y = headerH + idx * rowH;
          const xBar = labelW + (span.startMs / trace.totalMs) * barAreaW;
          const wBar = Math.max(4, (span.durationMs / trace.totalMs) * barAreaW);
          const isSelected = span.id === selectedSpanId;
          const barFill = span.highlight
            ? 'var(--oc-danger)'
            : span.service === 'inventory-svc'
              ? 'var(--oc-warn)'
              : 'var(--ifm-color-primary, #2e8555)';

          return (
            <g
              key={span.id}
              className={styles.svgPointInteractive}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${span.service} ${span.operation}，耗时 ${span.durationMs}ms`}
              onClick={() => onSelectSpan(span.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSpan(span.id);
                }
              }}
            >
              <rect
                x={2}
                y={y + 2}
                width={width - 4}
                height={rowH - 4}
                rx={4}
                fill={isSelected ? 'var(--surface-reading, #ffffff)' : 'transparent'}
                stroke={isSelected ? 'var(--ifm-color-primary, #2e8555)' : 'transparent'}
                strokeWidth={1.2}
              />
              <text
                x={10 + span.depth * (compact ? 6 : 14)}
                y={y + 20}
                className={styles.svgAxisText}
                fill="var(--ifm-font-color-base, #1c1e21)"
              >
                {compact ? span.operation.split(' (')[0] : `${span.service} · ${span.operation}`.slice(0, 31)}
              </text>
              <rect x={xBar} y={y + (compact ? 28 : 10)} width={wBar} height={compact ? 10 : 14} rx={3} fill={barFill} />
              <text
                x={width - 8}
                y={y + 20}
                textAnchor="end"
                className={styles.svgAxisText}
              >
                {span.durationMs}ms
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function OnCall({ onComplete }) {
  const [state, setState] = useState(() => createInitialState());
  const [logServiceFilter, setLogServiceFilter] = useState('全部');
  const [showHints, setShowHints] = useState(false);
  const tabBaseId = useId();
  const monitor = useRef(null);
  const controls = useRef(null);
  const hasAction = state.activeActions.length > 0;

  const latestPoint = state.series[state.series.length - 1];
  const stillSlow = state.roundObserveCount > 0 && latestPoint.checkoutP95Ms >= PASS_THRESHOLD_MS;
  const recoveryHint = stillSlow ? {
    scale_report: 'CPU 降下来了，结算仍慢。可撤回扩容，重新查链路。',
    increase_retry: '排队更长了。可撤回重试，检查慢请求。',
  } : {};
  const selectedTrace = TRACES.find((t) => t.traceId === state.selectedTraceId) || TRACES[0];
  const selectedSpan =
    selectedTrace.spans.find((s) => s.id === state.selectedSpanId) || selectedTrace.spans[0];
  const postMortem = state.passed ? getPostMortem(state) : null;

  const filteredLogs = state.logs.filter((entry) => {
    if (state.logTraceFilter && entry.traceId !== state.logTraceFilter) return false;
    if (logServiceFilter !== '全部' && entry.service !== logServiceFilter) return false;
    return true;
  });

  const handleRestart = () => {
    setState(resetIncident());
    setLogServiceFilter('全部');
    setShowHints(false);
  };

  const handleHint = () => {
    setShowHints(true);
    setState((prev) => revealNextHint(prev));
  };

  const handleTabKeyDown = (e, currentIndex) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (currentIndex + delta + VIEW_TABS.length) % VIEW_TABS.length;
    e.currentTarget.parentElement.querySelectorAll('[role="tab"]')[nextIdx].focus();
    setState((prev) => setActiveView(prev, VIEW_TABS[nextIdx].id));
  };

  const handleSelectTrace = (traceId, spanId) => {
    setLogServiceFilter('全部');
    setState((prev) => spanId ? selectSpan(prev, traceId, spanId) : selectTrace(prev, traceId));
  };

  const handleJumpToTraceLogs = (traceId) => {
    setLogServiceFilter('全部');
    setState((prev) => setActiveView(selectTrace(prev, traceId), 'logs'));
  };

  const handleJumpToTrace = (traceId) => {
    setLogServiceFilter('全部');
    setState((prev) => {
      const picked = selectTrace(prev, traceId);
      return setActiveView(picked, 'traces');
    });
  };

  const handleObserveWindow = () => {
    const nextState = observeWindow(state);
    setState(nextState);
    if (!state.passed && nextState.passed && typeof onComplete === 'function') {
      onComplete(buildCompletionResult(nextState));
    }
  };

  const p95Class =
    latestPoint.checkoutP95Ms < PASS_THRESHOLD_MS ? styles.valOk : styles.valDanger;
  const cpuClass = latestPoint.reportCpuPct >= 80 ? styles.valWarn : styles.valOk;

  return (
    <section className={styles.workbench} aria-label="凌晨 02:13 值班监控工作台">
      <header className={styles.headerBar}>
        <div className={styles.headerTitleGroup}>
          <span
            className={`${styles.severityBadge} ${state.passed ? styles.severityResolved : ''}`}
          >
            {state.passed ? 'RESOLVED' : INCIDENT_META.severity}
          </span>
          <h1 className={styles.title}>{INCIDENT_META.title}</h1>
          <span className={styles.simTag}>{INCIDENT_META.simulationBadge}</span>
        </div>
        <div className={styles.headerTools}>
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={handleHint}
            disabled={state.hintCount >= HINTS.length && showHints}
          >
            {state.hintCount === 0
              ? '提示'
              : state.hintCount < HINTS.length
                ? `再看一条提示 (${state.hintCount}/${HINTS.length})`
                : '已显示全部提示'}
          </button>
          <button type="button" className={styles.ghostBtn} onClick={handleRestart}>
            重新开始
          </button>
        </div>
      </header>

      <div className={styles.telemetryStrip} aria-live="polite">
        <div className={styles.metricCell}>
          <span className={styles.metricLabel}>当前采样时间</span>
          <span className={styles.metricValue}>{latestPoint.time}</span>
          <span className={styles.metricSub}>告警始于 {INCIDENT_META.alertTime}</span>
        </div>
        <div className={styles.metricCell}>
          <span className={styles.metricLabel}>结算 P95 延迟</span>
          <span className={`${styles.metricValue} ${p95Class}`}>
            {latestPoint.checkoutP95Ms} ms
          </span>
          <span className={styles.metricSub}>基线 180ms · 目标 &lt; {PASS_THRESHOLD_MS}ms</span>
        </div>
        <div className={styles.metricCell}>
          <span className={styles.metricLabel}>报表任务节点 CPU</span>
          <span className={`${styles.metricValue} ${cpuClass}`}>{latestPoint.reportCpuPct}%</span>
          <span className={styles.metricSub}>report-worker 节点组</span>
        </div>
        <div className={styles.metricCell}>
          <span className={styles.metricLabel}>连续达标窗口</span>
          <span
            className={`${styles.metricValue} ${
              state.healthyWindowStreak >= REQUIRED_HEALTHY_WINDOWS ? styles.valOk : ''
            }`}
          >
            {state.healthyWindowStreak} / {REQUIRED_HEALTHY_WINDOWS}
          </span>
          <span className={styles.metricSub}>需连续 2 窗 &lt; 300ms</span>
        </div>
      </div>

      {showHints && state.hintCount > 0 && (
        <div className={styles.hintBand} role="region" aria-label="值班排查提示">
          <ol className={styles.hintList}>
            {HINTS.slice(0, state.hintCount).map((text, idx) => (
              <li key={idx}>{text}</li>
            ))}
          </ol>
        </div>
      )}

      <div className={styles.bodyGrid}>
        <div className={styles.monitorPane} ref={monitor} tabIndex={-1}>
          <div className={styles.tabBar}>
            <div className={styles.tabs} role="tablist" aria-label="监控视图切换">
              {VIEW_TABS.map((tab, idx) => {
                const active = state.activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`${tabBaseId}-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`${tabBaseId}-panel-${tab.id}`}
                    tabIndex={active ? 0 : -1}
                    className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`}
                    onClick={() => setState((prev) => setActiveView(prev, tab.id))}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className={`${styles.viewAuxBtn} ${
                state.releasePanelOpen ? styles.viewAuxBtnActive : ''
              }`}
              aria-expanded={state.releasePanelOpen}
              onClick={() => setState((prev) => toggleReleasePanel(prev))}
            >
              {state.releasePanelOpen ? '收起发布记录' : '查看发布记录 (3)'}
            </button>
          </div>

          <div
            id={`${tabBaseId}-panel-${state.activeView}`}
            role="tabpanel"
            aria-labelledby={`${tabBaseId}-tab-${state.activeView}`}
            className={styles.viewContent}
          >
            {state.activeView === 'metrics' && (
              <MetricsChart
                series={state.series}
                onClickReleaseMarker={() => setState((prev) => toggleReleasePanel(prev, true))}
              />
            )}

            {state.activeView === 'traces' && (
              <>
                <div className={styles.releaseTableWrap}>
                  <table className={`${styles.compactTable} ${styles.requests}`} aria-label="故障时段请求">
                    <thead>
                      <tr>
                        <th>类型</th>
                        <th>时间</th>
                        <th>trace_id</th>
                        <th>接口</th>
                        <th>总耗时</th>
                        <th>联动</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TRACES.map((trace) => {
                        const selected = trace.traceId === selectedTrace.traceId;
                        return (
                          <tr
                            key={trace.traceId}
                            className={`${styles.traceRow} ${
                              selected ? styles.traceRowSelected : ''
                            }`}
                            onClick={() => handleSelectTrace(trace.traceId)}
                          >
                            <td>
                              <button
                                type="button"
                                className={styles.traceRowBtn}
                                aria-pressed={selected}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectTrace(trace.traceId);
                                }}
                              >
                                {trace.label}
                              </button>
                            </td>
                            <td className={styles.mono}>{trace.time}</td>
                            <td className={styles.mono}>{trace.traceId}</td>
                            <td className={styles.mono}>{trace.endpoint}</td>
                            <td
                              className={`${styles.mono} ${
                                trace.totalMs >= PASS_THRESHOLD_MS ? styles.valDanger : styles.valOk
                              }`}
                            >
                              {trace.totalMs}ms
                            </td>
                            <td>
                              <button
                                type="button"
                                className={styles.inlineLinkBtn}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleJumpToTraceLogs(trace.traceId);
                                }}
                              >
                                查日志
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className={styles.chartBlock}>
                  <div className={styles.chartHeader}>
                    <span className={styles.chartTitle}>
                      Span 瀑布图（{selectedTrace.traceId} · {selectedTrace.time}）
                    </span>
                    <span className={styles.chartLegend}>点击任意 Span 查看耗时与标签</span>
                  </div>
                  <SpanWaterfall
                    trace={selectedTrace}
                    selectedSpanId={selectedSpan.id}
                    onSelectSpan={(spanId) =>
                      handleSelectTrace(selectedTrace.traceId, spanId)
                    }
                  />
                </div>

                <div className={styles.spanDetailBar}>
                  <div className={styles.spanDetailHead}>
                    <strong className={styles.mono}>
                      {selectedSpan.service} / {selectedSpan.operation}
                    </strong>
                    <span className={styles.mono}>
                      起点 +{selectedSpan.startMs}ms · 耗时 {selectedSpan.durationMs}ms
                    </span>
                  </div>
                  <div className={styles.spanTags}>
                    {Object.entries(selectedSpan.tags).map(([k, v]) => (
                      <span key={k} className={styles.spanTag}>
                        {k}={v}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}

            {state.activeView === 'logs' && (
              <>
                <div className={styles.logToolbar}>
                  {LOG_SERVICES.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      className={`${styles.filterChip} ${
                        logServiceFilter === svc ? styles.filterChipActive : ''
                      }`}
                      aria-pressed={logServiceFilter === svc}
                      onClick={() => setLogServiceFilter(svc)}
                    >
                      {svc}
                    </button>
                  ))}
                  {state.logTraceFilter && (
                    <button
                      type="button"
                      className={`${styles.filterChip} ${styles.filterChipActive}`}
                      onClick={() => setState((prev) => setLogTraceFilter(prev, null))}
                    >
                      仅看 {state.logTraceFilter} ×
                    </button>
                  )}
                </div>

                <div className={styles.logStream} role="log" aria-label="服务日志流">
                  {filteredLogs.length === 0 ? (
                    <div className={styles.logLine}>当前筛选条件下暂无日志。</div>
                  ) : (
                    filteredLogs.map((entry) => (
                      <div key={entry.id} className={styles.logLine}>
                        <span>{entry.time}</span>
                        <span
                          className={
                            entry.level === 'WARN' ? styles.logLevelWarn : styles.logLevelInfo
                          }
                        >
                          {entry.level}
                        </span>
                        <span className={styles.logService}>{entry.service}</span>
                        <span className={styles.logMsg}>
                          {entry.traceId && (
                            <button
                              type="button"
                              className={styles.logTraceBtn}
                              onClick={() => handleJumpToTrace(entry.traceId)}
                            >
                              [{entry.traceId}]
                            </button>
                          )}
                          {entry.message}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {state.releasePanelOpen && (
              <div className={styles.releasePanel} role="region" aria-label="近期发布与变更记录">
                <div className={styles.chartHeader}>
                  <span className={styles.chartTitle}>近期发布与变更记录（02:11–02:12）</span>
                  <span className={styles.chartLegend}>来自变更审计流（模拟）</span>
                </div>
                <div className={styles.releaseTableWrap}>
                  <table className={`${styles.compactTable} ${styles.changes}`} aria-label="发布记录">
                    <thead>
                      <tr>
                        <th>时间</th>
                        <th>变更单</th>
                        <th>服务</th>
                        <th>说明</th>
                        <th>参数差异</th>
                      </tr>
                    </thead>
                    <tbody>
                      {RELEASE_RECORDS.map((rec) => (
                        <tr key={rec.id}>
                          <td className={styles.mono}>{rec.time}</td>
                          <td className={styles.mono}>{rec.id}</td>
                          <td className={styles.mono}>{rec.service}</td>
                          <td>{rec.summary}</td>
                          <td>
                            <code className={styles.codeDiff}>{rec.diff}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className={styles.controlPane} aria-label="值班处置与时间线" ref={controls} tabIndex={-1}>
          <div className={styles.sectionBox}>
            <h3 className={styles.sectionTitle}>值班处置</h3>
            <p className={styles.feedbackBanner} aria-live="polite">
              {state.lastFeedback}
            </p>
            <div className={styles.actionList}>
              {ACTIONS.map((action) => {
                const isActive = state.activeActions.includes(action.id);
                return (
                  <div key={action.id} className={styles.actionRow}>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${isActive ? styles.actionBtnActive : ''}`}
                      disabled={state.passed || isActive}
                      onClick={() => setState((prev) => applyAction(prev, action.id))}
                    >
                      <span className={styles.actionBtnLabel}>
                        {action.label}
                        {isActive ? '（已生效）' : ''}
                      </span>
                      <span className={styles.actionBtnDesc}>
                        {isActive && recoveryHint[action.id] ? recoveryHint[action.id] : action.detail}
                      </span>
                    </button>
                    {isActive && !state.passed && (
                      <button
                        type="button"
                        className={styles.undoBtn}
                        aria-label={'撤回' + action.label}
                        onClick={() => setState((prev) => undoAction(prev, action.id))}
                      >
                        撤回
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className={`${styles.primaryBtn} ${!hasAction ? styles.observeOnly : ''}`}
              disabled={state.passed}
              onClick={handleObserveWindow}
            >
              {state.passed ? '连续两次达标，服务已恢复' : hasAction
                ? `观察下一采样窗口 · 已达标 ${state.healthyWindowStreak}/${REQUIRED_HEALTHY_WINDOWS}`
                : '观察下一采样窗口（仅观察）'}
            </button>
            <p className={styles.windowNote}>
              {hasAction ? '每次观察推进一分钟。' : '先查链路和日志，再选择处置。'}
              连续两次结算 P95 低于 {PASS_THRESHOLD_MS} ms 即恢复。
            </p>
          </div>

          <div className={styles.sectionBox}>
            <h3 className={styles.sectionTitle}>行动时间线（{state.timeline.length}）</h3>
            <ol className={styles.timelineList}>
              {[...state.timeline].reverse().map((item) => (
                <li key={item.id} className={styles.timelineItem}>
                  <span className={styles.timelineTime}>{item.time}</span>
                  <div>
                    <div className={styles.timelineTitle}>{item.title}</div>
                    <div className={styles.timelineDetail}>{item.detail}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      {!postMortem && (
        <BenchShortcut first={monitor} second={controls} back="查看证据" forward="值班处置"
          status={`P95 ${latestPoint.checkoutP95Ms} ms · ${state.healthyWindowStreak}/${REQUIRED_HEALTHY_WINDOWS} 达标`} />
      )}
      {postMortem && (
        <section className={styles.postMortem} aria-label="值班复盘报告">
          <div className={styles.postMortemHead}>
            <h3 className={styles.postMortemTitle}>
              值班复盘 ·{' '}
              {postMortem.guessedWithoutFullEvidence ? '已恢复（存在未核查证据）' : '已核查全部证据'}
            </h3>
            <button type="button" className={styles.ghostBtn} onClick={handleRestart}>
              再练一次
            </button>
          </div>
          <p className={styles.windowNote}>{postMortem.summary}</p>
          <div className={styles.evidenceGrid}>
            <div className={styles.evidenceCol}>
              <h4 className={styles.evidenceColTitle}>
                已查证据（{postMortem.checkedEvidence.length}/{postMortem.totalEvidenceCount}）
              </h4>
              {postMortem.checkedEvidence.length === 0 ? (
                <p className={styles.emptyText}>本次未核查任何关键证据，属于直接猜中处置。</p>
              ) : (
                <ul className={styles.evidenceList}>
                  {postMortem.checkedEvidence.map((item) => (
                    <li key={item.id}>{item.label}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className={styles.evidenceCol}>
              <h4 className={styles.evidenceColTitle}>
                漏看证据（{postMortem.missedEvidence.length}/{postMortem.totalEvidenceCount}）
              </h4>
              {postMortem.missedEvidence.length === 0 ? (
                <p className={styles.emptyText}>无漏看项，关键链路、日志与发布记录均已核查。</p>
              ) : (
                <ul className={styles.evidenceList}>
                  {postMortem.missedEvidence.map((item) => (
                    <li key={item.id}>{item.label}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}
    </section>
  );
}
