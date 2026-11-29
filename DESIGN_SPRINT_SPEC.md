# AgentOps Monitor — 3-Day Design Sprint Spec
**Target Ship Date:** Dec 13 | **Sprint:** Mon-Wed (Dec 2-4) | **Owner:** Maya Chen (Product/Eng Lead), Marcus Rivera (Lead Eng)

---

## Executive Summary
Current UI is raw JSON tables — unacceptable for a developer observability tool. This sprint delivers production-ready mocks, component architecture, and implementation tickets for a usable dashboard: timeline/waterfall view, search/filter, charts, empty states, onboarding.

---

## Current State Audit (as of Nov 29)

| Page | Status | Gaps |
|------|--------|------|
| `/runs` | Basic HTML table | No search, filter, pagination, sorting, empty state |
| `/runs/[id]` | Raw JSON in `<pre>` tags | No waterfall, no summary cards, no hover details, no copy/export |
| `/costs` | Unaggregated list | No charts, no time-series, no per-run drilldown |
| `/projects` | List + create form | No API key management, no usage stats |

**Data Model (Supabase):**
- `runs`: run_id, agent_name, status, total_tokens, total_cost_usd, started_at, ended_at, error
- `steps`: step_id, parent_step_id, type, name, timestamps, tokens, cost, error, metadata (jsonb)
- `tool_calls`: tool_name, args, result_summary, duration_ms, status
- `model_calls`: model, provider, prompt/completion tokens, cost, latency_ms, status

---

## Sprint Goals

### Must-Have (Ship Blockers)
1. **Run List** — Searchable, filterable, paginated table with empty state
2. **Run Detail — Waterfall/Timeline** — Visual trace with nested steps, tool calls, model calls
3. **Run Detail — Summary Cards** — Cost, tokens, latency p50/p95, error count, model breakdown
4. **Empty States** — Helpful CTAs with SDK snippets
5. **Onboarding Flow** — First-visit checklist (project → API key → quickstart → view trace)

### Should-Have (Post-Sprint Polish)
- Charts: Cost over time, token usage, latency histogram, error rate
- Responsive layout (1440px / 1920px)
- Keyboard shortcuts (cmd+k search, j/k navigation)

---

## Day-by-Day Plan

### Day 1 (Mon): Research & Architecture
**Maya (Product)**
- Competitive audit: LangSmith, Arize, Braintrust, Helicone, Langfuse — capture waterfall patterns, filter UX, chart choices
- Define user journeys: "Debug a failed run", "Understand cost spike", "Compare model performance"
- Wireframe 3 core views in Excalidraw/Figma: Run List, Run Detail (waterfall + summary), Onboarding

**Marcus (Eng)**
- Component architecture decision: shadcn/ui base + Tremor/Recharts for charts + custom waterfall component
- Design system tokens: status colors (running=amber, ok=green, error=red), timing scales (ms→human), token/cost formatting
- API gap analysis: Need aggregation endpoints for summary cards (cost by model, latency percentiles, error rates)
- Feasibility check: Virtualized list for 10k+ runs, waterfall rendering perf

**Sync (2pm EST, 30 min):** Align on scope, finalize component inventory, assign Day 2 tasks

### Day 2 (Tue): Core Views — High-Fidelity Mocks
**Maya**
- **Run List Mock:** Search bar (cmd+k), filters (agent, status, date range, cost range, token range), sortable columns, pagination, empty state with "Send first trace" CTA + copyable SDK snippet
- **Run Detail — Waterfall Mock:** Horizontal timeline, nested steps (indented), tool calls (orange), model calls (blue), hover → right drawer with args/result/tokens/latency/cost, click step → expand children
- **Run Detail — Summary Mock:** 4 cards (Total Cost, Total Tokens, Latency p50/p95, Error Count), model breakdown donut, cost trend sparkline

**Marcus**
- Define TypeScript interfaces for all mock data shapes
- Specify new API endpoints:
  - `GET /api/v1/runs?project_id=&agent=&status=&from=&to=&cost_min=&cost_max=&tokens_min=&tokens_max=&page=&limit=`
  - `GET /api/v1/runs/[id]/summary` → { costByModel, latencyP50, latencyP95, errorCount, totalTokens }
  - `GET /api/v1/runs/[id]/waterfall` → flattened steps with computed depths for rendering
- Identify shadcn components needed: Table, Select, DateRangePicker, Input, Button, Card, Tabs, Sheet/Drawer, Tooltip, Popover, Badge, Skeleton

### Day 3 (Wed): Charts, Polish & Handoff
**Maya**
- **Charts Mocks:** Cost over time (area, 7d/30d), Token usage (stacked bar by model), Latency distribution (histogram), Error rate (line)
- **Onboarding Mock:** First-visit modal → checklist (1. Create project 2. Copy API key 3. Run quickstart 4. View trace) with progress tracking
- **Responsive Review:** 1440px primary, 1920px wide, mobile stack (waterfall → vertical list)
- **Accessibility Audit:** Color contrast, keyboard nav, ARIA labels for waterfall

**Marcus**
- Finalize component inventory spreadsheet (shadcn vs custom, props, states)
- Write implementation tickets (Linear/GitHub issues) with acceptance criteria
- Estimate effort: Run List (2d), Waterfall (3d), Summary Cards (1d), Charts (2d), Onboarding (1d), API endpoints (2d)
- Identify dependencies: Tremor/Recharts install, date-fns for formatting, virtualization lib

**Deliverables by Wed EOD:**
- [ ] Figma/Excalidraw link with all mocks
- [ ] Component inventory (Google Sheet)
- [ ] API contracts (OpenAPI snippet)
- [ ] Implementation tickets (Linear project)
- [ ] 1-page sprint retrospective

---

## Design Principles

1. **Developer-first** — Dense info, keyboard shortcuts, copyable values, minimal clicks
2. **Progressive disclosure** — Summary → Waterfall → Raw JSON (preserve current view as fallback)
3. **Status semantics** — Color = meaning (not decoration): running=amber, success=green, error=red, warning=amber
4. **Performance perceived** — Skeletons, streaming data, virtualized lists
5. **Empty states teach** — Every empty state has a CTA + code snippet

---

## Risk & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Waterfall rendering perf with 100+ steps | Medium | High | Virtualize rows, canvas-based timeline, lazy-load children |
| Chart lib bundle size | Low | Medium | Tremor (tree-shakeable) over Recharts; lazy-load chart tabs |
| API aggregation complexity | Medium | Medium | Pre-compute summaries in ingest pipeline; start with on-demand |
| Scope creep | High | High | Freeze scope at Day 1 sync; park nice-to-haves in backlog |

---

## Success Metrics (Post-Launch)
- Time-to-first-insight: < 30 sec from landing on `/runs/[id]`
- Run Detail bounce rate: < 20%
- Onboarding completion: > 60% of new users reach "View trace"
- Dev NPS (design partners): > 40

---

## Sign-Off
- [ ] Maya Chen — Product/Eng Lead
- [ ] Marcus Rivera — Lead Eng
- [ ] Alex Chen — CEO

*Spec v1.0 — Nov 29, 2024*