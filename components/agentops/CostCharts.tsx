"use client";

/**
 * Cost Charts Component
 * Area chart for cost over time, stacked bar for token usage by model,
 * histogram for latency distribution, line chart for error rate.
 * Uses Tremor/Recharts-style API with minimal bundle.
 */

import { cn } from "@/lib/utils";
import { formatCost, formatTokens, formatDuration } from "@/lib/design-tokens";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar, Download, TrendingUp, TrendingDown, Minus, type LucideIcon } from "lucide-react";
import { useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";

// ============================================================================
// Types
// ============================================================================

export interface TimeSeriesPoint {
  date: string; // ISO date string (YYYY-MM-DD)
  cost: number;
  tokens: number;
  runs: number;
  errors: number;
  latencyP50: number;
  latencyP95: number;
}

export interface ModelTimeSeries {
  model: string;
  provider: string;
  points: TimeSeriesPoint[];
}

export interface LatencyBucket {
  bucket: string; // e.g., "0-100ms", "100-500ms"
  count: number;
  percentage: number;
}

export interface CostChartsProps {
  timeSeries: TimeSeriesPoint[];
  modelTimeSeries: ModelTimeSeries[];
  latencyDistribution: LatencyBucket[];
  errorRateSeries: { date: string; rate: number }[];
  dateRange: "7d" | "30d" | "90d";
  onDateRangeChange: (range: "7d" | "30d" | "90d") => void;
  className?: string;
  isLoading?: boolean;
}

// ============================================================================
// Chart Utilities
// ============================================================================

const CHART_COLORS = [
  "oklch(0.55 0.18 250)", // Blue
  "oklch(0.6 0.15 150)",  // Green
  "oklch(0.72 0.15 85)",  // Amber
  "oklch(0.58 0.22 25)",  // Red
  "oklch(0.55 0.15 300)", // Purple
  "oklch(0.65 0.12 180)", // Teal
  "oklch(0.6 0.15 30)",   // Orange
  "oklch(0.5 0.12 0)",    // Rose
];

const CHART_HEIGHT = 280;
const CHART_PADDING = { top: 20, right: 30, bottom: 40, left: 60 };

function getYScale(data: number[], height: number, padding: number = 0) {
  const max = Math.max(...data, 0);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  return (value: number) => height - ((value - min) / range) * height - padding;
}

function getXScale(index: number, total: number, width: number) {
  if (total <= 1) return width / 2;
  return (index / (total - 1)) * width;
}

// ============================================================================
// Area Chart (Cost Over Time)
// ============================================================================

interface AreaChartProps {
  data: TimeSeriesPoint[];
  valueKey: keyof TimeSeriesPoint;
  color: string;
  label: string;
  formatValue: (v: number) => string;
  height?: number;
  showGradient?: boolean;
}

function AreaChart({ data, valueKey, color, label, formatValue, height = CHART_HEIGHT, showGradient = true }: AreaChartProps) {
  const width = 600; // Will be responsive via container
  const chartWidth = width - CHART_PADDING.left - CHART_PADDING.right;
  const chartHeight = height - CHART_PADDING.top - CHART_PADDING.bottom;
  
  const values = data.map((d) => d[valueKey] as number);
  const maxValue = Math.max(...values, 0);
  const minValue = Math.min(...values, 0);
  const valueRange = maxValue - minValue || 1;
  
  const yScale = (value: number) => CHART_PADDING.top + chartHeight - ((value - minValue) / valueRange) * chartHeight;
  const xScale = (index: number) => CHART_PADDING.left + (index / (data.length - 1 || 1)) * chartWidth;
  
  const areaPath = data.map((_, i) => `${xScale(i)},${yScale(values[i])}`).join(" ");
  const areaPathWithBase = [
    `${CHART_PADDING.left},${CHART_PADDING.top + chartHeight}`,
    ...data.map((_, i) => `${xScale(i)},${yScale(values[i])}`),
    `${CHART_PADDING.left + chartWidth},${CHART_PADDING.top + chartHeight}`,
  ].join(" ");
  
  const linePath = data.map((_, i) => `${xScale(i)},${yScale(values[i])}`).join(" ");
  
  // Y-axis ticks
  const yTicks = 4;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) => minValue + (valueRange * i) / yTicks).reverse();
  
  // X-axis ticks
  const xTicks = Math.min(6, data.length);
  const xTickIndices = Array.from({ length: xTicks }, (_, i) => Math.round(i * (data.length - 1) / (xTicks - 1 || 1)));
  
  const latestValue = values[values.length - 1];
  const prevValue = values[values.length - 2];
  const change = prevValue ? ((latestValue - prevValue) / prevValue) * 100 : 0;
  
  return (
    <div className="relative">
      <div className="flex items-end justify-between mb-2">
        <div>
          <div className="text-sm text-muted-foreground">{label}</div>
          <div className="text-2xl font-bold tabular-nums" style={{ fontFamily: "var(--font-mono)" }}>
            {formatValue(latestValue)}
          </div>
        </div>
        <div className="text-right">
          <div className={cn("text-sm font-medium", change > 0 ? "text-green-600" : change < 0 ? "text-red-600" : "text-muted-foreground")}>
            {change > 0 && <TrendingUp className="inline h-3.5 w-3.5" />}
            {change < 0 && <TrendingDown className="inline h-3.5 w-3.5" />}
            {change === 0 && <Minus className="inline h-3.5 w-3.5" />}
            {change > 0 ? "+" : ""}{change.toFixed(1)}%
          </div>
          <div className="text-xs text-muted-foreground">vs previous period</div>
        </div>
      </div>
      
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none">
        {/* Gradient */}
        {showGradient && (
          <defs>
            <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="line-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={color} />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>
        )}
        
        {/* Grid lines */}
        <g stroke="var(--border)" strokeWidth="0.5">
          {yTickValues.map((_, i) => {
            const y = CHART_PADDING.top + (i / yTicks) * chartHeight;
            return <line key={i} x1={CHART_PADDING.left} x2={CHART_PADDING.left + chartWidth} y1={y} y2={y} />;
          })}
          {xTickIndices.map((_, i) => {
            const x = CHART_PADDING.left + (i / (xTicks - 1 || 1)) * chartWidth;
            return <line key={i} x1={x} x2={x} y1={CHART_PADDING.top} y2={CHART_PADDING.top + chartHeight} />;
          })}
        </g>
        
        {/* Area */}
        {showGradient && (
          <path
            d={`M ${areaPathWithBase} Z`}
            fill="url(#area-gradient)"
            stroke="none"
          />
        )}
        
        {/* Line */}
        <path
          d={`M ${linePath}`}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Points on hover - handled by CSS */}
        {data.map((_, i) => (
          <circle
            key={i}
            cx={xScale(i)}
            cy={yScale(values[i])}
            r={4}
            fill="var(--card)"
            stroke={color}
            strokeWidth={2}
            className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
          />
        ))}
        
        {/* Y-axis labels */}
        <g fontSize="11" fill="var(--muted-foreground)" textAnchor="end" fontFamily="var(--font-mono)">
          {yTickValues.map((val, i) => (
            <text
              key={i}
              x={CHART_PADDING.left - 8}
              y={CHART_PADDING.top + (i / yTicks) * chartHeight + 4}
              dominantBaseline="middle"
            >
              {formatValue(val)}
            </text>
          ))}
        </g>
        
        {/* X-axis labels */}
        <g fontSize="11" fill="var(--muted-foreground)" textAnchor="middle" fontFamily="var(--font-sans)">
          {xTickIndices.map((idx) => (
            <text
              key={idx}
              x={xScale(idx)}
              y={CHART_PADDING.top + chartHeight + 20}
            >
              {data[idx]?.date ? new Date(data[idx].date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : ""}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// Stacked Bar Chart (Tokens by Model)
// ============================================================================

interface StackedBarChartProps {
  data: ModelTimeSeries[];
  height?: number;
}

function StackedBarChart({ data, height = CHART_HEIGHT }: StackedBarChartProps) {
  const width = 600;
  const chartWidth = width - CHART_PADDING.left - CHART_PADDING.right;
  const chartHeight = height - CHART_PADDING.top - CHART_PADDING.bottom;
  
  // Aggregate by date
  const dates = Array.from(new Set(data.flatMap((m) => m.points.map((p) => p.date)))).sort();
  const models = data.slice(0, 8);
  
  const maxTotal = Math.max(
    ...dates.map((date) => 
      models.reduce((sum, m) => {
        const point = m.points.find((p) => p.date === date);
        return sum + (point?.tokens || 0);
      }, 0)
    ),
    1
  );
  
  const barWidth = chartWidth / dates.length * 0.7;
  const barGap = chartWidth / dates.length * 0.3;
  
  return (
    <div className="relative">
      <div className="mb-2">
        <div className="text-sm text-muted-foreground">Tokens by Model</div>
        <div className="flex flex-wrap gap-2 mt-1">
          {models.map((m, i) => (
            <Badge key={m.model} variant="outline" className="text-xs gap-1" style={{ borderColor: CHART_COLORS[i % CHART_COLORS.length] + "80" }}>
              <span className="w-2 h-2 rounded" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
              {m.model}
            </Badge>
          ))}
        </div>
      </div>
      
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none">
        {/* Grid lines */}
        <g stroke="var(--border)" strokeWidth="0.5">
          {Array.from({ length: 5 }, (_, i) => {
            const y = CHART_PADDING.top + (i / 4) * chartHeight;
            return <line key={i} x1={CHART_PADDING.left} x2={CHART_PADDING.left + chartWidth} y1={y} y2={y} />;
          })}
        </g>
        
        {/* Bars */}
        <g>
          {dates.map((date, dateIdx) => {
            let cumulativeHeight = 0;
            const x = CHART_PADDING.left + dateIdx * (barWidth + barGap) + barGap / 2;
            
            return (
              <g key={date}>
                {models.map((model, modelIdx) => {
                  const point = model.points.find((p) => p.date === date);
                  const value = point?.tokens || 0;
                  const barHeight = (value / maxTotal) * chartHeight;
                  const y = CHART_PADDING.top + chartHeight - cumulativeHeight - barHeight;
                  cumulativeHeight += barHeight;
                  
                  if (barHeight < 1) return null;
                  
                  return (
                    <rect
                      key={modelIdx}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      fill={CHART_COLORS[modelIdx % CHART_COLORS.length]}
                      rx={2}
                      ry={2}
                      className="transition-opacity hover:opacity-80"
                    />
                  );
                })}
              </g>
            );
          })}
        </g>
        
        {/* Y-axis labels */}
        <g fontSize="11" fill="var(--muted-foreground)" textAnchor="end" fontFamily="var(--font-mono)">
          {Array.from({ length: 5 }, (_, i) => {
            const val = maxTotal * (1 - i / 4);
            const y = CHART_PADDING.top + (i / 4) * chartHeight + 4;
            return (
              <text key={i} x={CHART_PADDING.left - 8} y={y} dominantBaseline="middle">
                {formatTokens(val)}
              </text>
            );
          })}
        </g>
        
        {/* X-axis labels */}
        <g fontSize="11" fill="var(--muted-foreground)" textAnchor="middle" fontFamily="var(--font-sans)">
          {dates.map((date, idx) => {
            const x = CHART_PADDING.left + idx * (barWidth + barGap) + barGap / 2 + barWidth / 2;
            return (
              <text key={date} x={x} y={CHART_PADDING.top + chartHeight + 20}>
                {new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </text>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// Histogram (Latency Distribution)
// ============================================================================

interface HistogramChartProps {
  data: LatencyBucket[];
  height?: number;
}

function HistogramChart({ data, height = CHART_HEIGHT }: HistogramChartProps) {
  const width = 600;
  const chartWidth = width - CHART_PADDING.left - CHART_PADDING.right;
  const chartHeight = height - CHART_PADDING.top - CHART_PADDING.bottom;
  
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const barWidth = chartWidth / data.length * 0.8;
  const barGap = chartWidth / data.length * 0.2;
  
  return (
    <div className="relative">
      <div className="mb-2">
        <div className="text-sm text-muted-foreground">Latency Distribution</div>
        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
          <span>Median: <span className="font-mono font-medium">{data.find((d) => d.percentage >= 50)?.bucket || "—"}</span></span>
          <span>P95: <span className="font-mono font-medium">{data.find((d) => d.percentage >= 95)?.bucket || "—"}</span></span>
        </div>
      </div>
      
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none">
        {/* Grid lines */}
        <g stroke="var(--border)" strokeWidth="0.5">
          {Array.from({ length: 5 }, (_, i) => {
            const y = CHART_PADDING.top + (i / 4) * chartHeight;
            return <line key={i} x1={CHART_PADDING.left} x2={CHART_PADDING.left + chartWidth} y1={y} y2={y} />;
          })}
        </g>
        
        {/* Bars */}
        <g>
          {data.map((bucket, i) => {
            const barHeight = (bucket.count / maxCount) * chartHeight;
            const x = CHART_PADDING.left + i * (barWidth + barGap) + barGap / 2;
            const y = CHART_PADDING.top + chartHeight - barHeight;
            
            // Color by latency bucket
            const hue = Math.min(120, (i / data.length) * 120); // Green to red
            const color = `hsl(${hue}, 60%, 50%)`;
            
            return (
              <g key={bucket.bucket}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill={color}
                  rx={2}
                  ry={2}
                  className="transition-opacity hover:opacity-80"
                />
                {/* Count label on top */}
                {barHeight > 15 && (
                  <text
                    x={x + barWidth / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--foreground)"
                    fontFamily="var(--font-mono)"
                  >
                    {bucket.count}
                  </text>
                )}
              </g>
            );
          })}
        </g>
        
        {/* X-axis labels */}
        <g fontSize="10" fill="var(--muted-foreground)" textAnchor="middle" fontFamily="var(--font-sans)">
          {data.map((bucket, i) => {
            const x = CHART_PADDING.left + i * (barWidth + barGap) + barGap / 2 + barWidth / 2;
            return (
              <text key={bucket.bucket} x={x} y={CHART_PADDING.top + chartHeight + 18}>
                {bucket.bucket}
              </text>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// Line Chart (Error Rate)
// ============================================================================

interface LineChartProps {
  data: { date: string; rate: number }[];
  height?: number;
  color?: string;
}

function LineChart({ data, height = CHART_HEIGHT, color = "oklch(0.58 0.22 25)" }: LineChartProps) {
  const width = 600;
  const chartWidth = width - CHART_PADDING.left - CHART_PADDING.right;
  const chartHeight = height - CHART_PADDING.top - CHART_PADDING.bottom;
  
  const values = data.map((d) => d.rate * 100); // Convert to percentage
  const maxValue = Math.max(...values, 1);
  const minValue = 0;
  
  const yScale = (value: number) => CHART_PADDING.top + chartHeight - (value / maxValue) * chartHeight;
  const xScale = (index: number) => CHART_PADDING.left + (index / (data.length - 1 || 1)) * chartWidth;
  
  const linePath = data.map((_, i) => `${xScale(i)},${yScale(values[i])}`).join(" ");
  const areaPath = [
    `${CHART_PADDING.left},${CHART_PADDING.top + chartHeight}`,
    ...data.map((_, i) => `${xScale(i)},${yScale(values[i])}`),
    `${CHART_PADDING.left + chartWidth},${CHART_PADDING.top + chartHeight}`,
  ].join(" ");
  
  const latestRate = values[values.length - 1];
  const prevRate = values[values.length - 2];
  const change = prevRate !== undefined ? latestRate - prevRate : 0;
  
  return (
    <div className="relative">
      <div className="flex items-end justify-between mb-2">
        <div>
          <div className="text-sm text-muted-foreground">Error Rate</div>
          <div className="text-2xl font-bold tabular-nums" style={{ fontFamily: "var(--font-mono)" }}>
            {latestRate.toFixed(2)}%
          </div>
        </div>
        <div className="text-right">
          <div className={cn("text-sm font-medium", change > 0 ? "text-red-600" : change < 0 ? "text-green-600" : "text-muted-foreground")}>
            {change > 0 && <TrendingUp className="inline h-3.5 w-3.5" />}
            {change < 0 && <TrendingDown className="inline h-3.5 w-3.5" />}
            {change === 0 && <Minus className="inline h-3.5 w-3.5" />}
            {change > 0 ? "+" : ""}{change.toFixed(2)}pp
          </div>
          <div className="text-xs text-muted-foreground">vs previous period</div>
        </div>
      </div>
      
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="error-area-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.15" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        
        {/* Grid lines */}
        <g stroke="var(--border)" strokeWidth="0.5">
          {Array.from({ length: 5 }, (_, i) => {
            const y = CHART_PADDING.top + (i / 4) * chartHeight;
            return <line key={i} x1={CHART_PADDING.left} x2={CHART_PADDING.left + chartWidth} y1={y} y2={y} />;
          })}
        </g>
        
        {/* Threshold line at 1% */}
        <line
          x1={CHART_PADDING.left}
          x2={CHART_PADDING.left + chartWidth}
          y1={yScale(1)}
          y2={yScale(1)}
          stroke="var(--destructive)"
          strokeWidth="1"
          strokeDasharray="4,4"
          opacity="0.5"
        />
        <text
          x={CHART_PADDING.left - 8}
          y={yScale(1) + 4}
          textAnchor="end"
          fontSize="10"
          fill="var(--destructive)"
          fontFamily="var(--font-mono)"
        >
          1%
        </text>
        
        {/* Area */}
        <path
          d={`M ${areaPath} Z`}
          fill="url(#error-area-gradient)"
        />
        
        {/* Line */}
        <path
          d={`M ${linePath}`}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Points */}
        {data.map((_, i) => (
          <circle
            key={i}
            cx={xScale(i)}
            cy={yScale(values[i])}
            r={4}
            fill="var(--card)"
            stroke={color}
            strokeWidth={2}
            className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
          />
        ))}
        
        {/* Y-axis labels */}
        <g fontSize="11" fill="var(--muted-foreground)" textAnchor="end" fontFamily="var(--font-mono)">
          {Array.from({ length: 5 }, (_, i) => {
            const val = maxValue * (1 - i / 4);
            const y = CHART_PADDING.top + (i / 4) * chartHeight + 4;
            return (
              <text key={i} x={CHART_PADDING.left - 8} y={y} dominantBaseline="middle">
                {val.toFixed(1)}%
              </text>
            );
          })}
        </g>
        
        {/* X-axis labels */}
        <g fontSize="11" fill="var(--muted-foreground)" textAnchor="middle" fontFamily="var(--font-sans)">
          {data.map((point, i) => (
            <text key={point.date} x={xScale(i)} y={CHART_PADDING.top + chartHeight + 20}>
              {new Date(point.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}

// ============================================================================
// Main CostCharts Component
// ============================================================================

export function CostCharts({
  timeSeries,
  modelTimeSeries,
  latencyDistribution,
  errorRateSeries,
  dateRange,
  onDateRangeChange,
  className,
  isLoading = false,
}: CostChartsProps) {
  const [activeTab, setActiveTab] = useState<"cost" | "tokens" | "latency" | "errors">("cost");
  
  if (isLoading) {
    return (
      <div className={cn("space-y-6", className)}>
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <Tabs defaultValue="cost" onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="cost">Cost</TabsTrigger>
            <TabsTrigger value="tokens">Tokens</TabsTrigger>
            <TabsTrigger value="latency">Latency</TabsTrigger>
            <TabsTrigger value="errors">Errors</TabsTrigger>
          </TabsList>
          <TabsContent value="cost">
            <Card><CardContent className="py-8"><Skeleton className="h-80 w-full" /></CardContent></Card>
          </TabsContent>
          <TabsContent value="tokens">
            <Card><CardContent className="py-8"><Skeleton className="h-80 w-full" /></CardContent></Card>
          </TabsContent>
          <TabsContent value="latency">
            <Card><CardContent className="py-8"><Skeleton className="h-80 w-full" /></CardContent></Card>
          </TabsContent>
          <TabsContent value="errors">
            <Card><CardContent className="py-8"><Skeleton className="h-80 w-full" /></CardContent></Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  }
  
  return (
    <div className={cn("space-y-6", className)}>
      {/* Header with date range selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Costs & Usage</h2>
          <p className="text-sm text-muted-foreground">
            {dateRange === "7d" && "Last 7 days"}
            {dateRange === "30d" && "Last 30 days"}
            {dateRange === "90d" && "Last 90 days"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={dateRange ?? "7d"} onValueChange={(v) => { if (v) onDateRangeChange(v) }}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* Charts Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="cost">
            <TrendingUp className="h-4 w-4 mr-2" />
            Cost
          </TabsTrigger>
          <TabsTrigger value="tokens">
            <span className="relative">📊</span>
            Tokens
          </TabsTrigger>
          <TabsTrigger value="latency">
            <span className="relative">⏱</span>
            Latency
          </TabsTrigger>
          <TabsTrigger value="errors">
            <span className="relative">⚠️</span>
            Errors
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="cost" className="animate-in fade-in-0 duration-150">
          <Card>
            <CardContent className="pt-6">
              <AreaChart
                data={timeSeries}
                valueKey="cost"
                color="oklch(0.55 0.18 250)"
                label="Total Cost"
                formatValue={formatCost}
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="tokens" className="animate-in fade-in-0 duration-150">
          <Card>
            <CardContent className="pt-6">
              <StackedBarChart data={modelTimeSeries} />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="latency" className="animate-in fade-in-0 duration-150">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardContent className="pt-6">
                <AreaChart
                  data={timeSeries}
                  valueKey="latencyP50"
                  color="oklch(0.6 0.15 150)"
                  label="Latency P50"
                  formatValue={formatDuration}
                />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <AreaChart
                  data={timeSeries}
                  valueKey="latencyP95"
                  color="oklch(0.58 0.22 25)"
                  label="Latency P95"
                  formatValue={formatDuration}
                />
              </CardContent>
            </Card>
            <Card className="md:col-span-2">
              <CardContent className="pt-6">
                <HistogramChart data={latencyDistribution} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="errors" className="animate-in fade-in-0 duration-150">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardContent className="pt-6">
                <AreaChart
                  data={timeSeries}
                  valueKey="errors"
                  color="oklch(0.58 0.22 25)"
                  label="Error Count"
                  formatValue={(v) => v.toString()}
                  showGradient={false}
                />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <LineChart data={errorRateSeries} />
              </CardContent>
            </Card>
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Error Rate by Model</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="p-3 font-medium">Model</th>
                        <th className="p-3 font-medium text-right">Runs</th>
                        <th className="p-3 font-medium text-right">Errors</th>
                        <th className="p-3 font-medium text-right">Error Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modelTimeSeries.map((model, i) => {
                        const totalRuns = model.points.reduce((sum, p) => sum + p.runs, 0);
                        const totalErrors = model.points.reduce((sum, p) => sum + p.errors, 0);
                        const rate = totalRuns > 0 ? totalErrors / totalRuns : 0;
                        return (
                          <tr key={model.model} className="border-b border-border/50 hover:bg-muted/30">
                            <td className="p-3 font-mono">{model.model}</td>
                            <td className="p-3 text-right tabular-nums font-mono">{totalRuns}</td>
                            <td className="p-3 text-right tabular-nums font-mono text-destructive">{totalErrors}</td>
                            <td className="p-3 text-right">
                              <Badge
                                variant={rate > 0.1 ? "destructive" : rate > 0.01 ? "secondary" : "outline"}
                                className="text-xs"
                              >
                                {(rate * 100).toFixed(2)}%
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============================================================================
// Empty State
// ============================================================================

export function CostChartsEmptyState({ 
  actionLabel = "View Quickstart",
  actionHref = "/docs"
}: {
  actionLabel?: string;
  actionHref?: string;
} = {}) {
  return (
    <Card className="text-center py-16">
      <CardContent className="pt-6">
        <span className="text-6xl mb-4 block">📈</span>
        <h3 className="text-lg font-medium mb-2">No cost data yet</h3>
        <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
          Send traces with model calls to see cost analytics.
        </p>
        <a 
          href={actionHref}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          {actionLabel}
        </a>
      </CardContent>
    </Card>
  );
}