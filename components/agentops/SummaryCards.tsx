"use client";

/**
 * Summary Cards Component
 * Key metrics: Total Cost, Total Tokens, Latency p50/p95, Error Count, Model Breakdown
 */

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCost, formatTokens, formatDuration } from "@/lib/design-tokens";
import {
  DollarSign,
  Database,
  Clock,
  AlertTriangle,
  PieChart,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { useMemo } from "react";

// ============================================================================
// Types
// ============================================================================

export interface SummaryData {
  totalCost: number;
  totalTokens: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  latencyP50: number;
  latencyP95: number;
  latencyAvg: number;
  errorCount: number;
  totalRuns: number;
  modelBreakdown: ModelBreakdown[];
  costTrend: number[]; // Last 7 days
  tokenTrend: number[]; // Last 7 days
}

export interface ModelBreakdown {
  model: string;
  provider: string;
  runs: number;
  tokens: number;
  cost: number;
  avgLatency: number;
  errorRate: number;
}

export interface SummaryCardsProps {
  data: SummaryData | null;
  className?: string;
  compact?: boolean;
}

// ============================================================================
// Metric Card
// ============================================================================

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: { value: number; label: string } | null;
  status?: "good" | "warning" | "error" | "neutral";
  className?: string;
}

function MetricCard({ title, value, icon, trend, status = "neutral", className }: MetricCardProps) {
  const trendColor = trend
    ? trend.value > 0
      ? "text-green-600 dark:text-green-400"
      : trend.value < 0
      ? "text-red-600 dark:text-red-400"
      : "text-muted-foreground"
    : "text-muted-foreground";
  
  const trendIcon = trend
    ? trend.value > 0
      ? <TrendingUp className="h-3 w-3" />
      : trend.value < 0
      ? <TrendingDown className="h-3 w-3" />
      : <Minus className="h-3 w-3" />
    : null;

  return (
    <Card className={cn("transition-shadow hover:shadow-md", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <div className="text-muted-foreground/60">{icon}</div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-2xl font-bold tabular-nums" style={{ fontFamily: "var(--font-mono)" }}>
          {value}
        </div>
        {trend && (
          <div className={cn("flex items-center gap-1 text-xs mt-1", trendColor)}>
            {trendIcon}
            <span>{trend.value > 0 ? "+" : ""}{trend.value.toFixed(1)}%</span>
            <span className="text-muted-foreground">{trend.label}</span>
          </div>
        )}
        {status !== "neutral" && (
          <Badge
            variant="outline"
            className={cn(
              "mt-2 text-xs",
              status === "good" && "border-green-500/50 text-green-600 dark:text-green-400",
              status === "warning" && "border-amber-500/50 text-amber-600 dark:text-amber-400",
              status === "error" && "border-red-500/50 text-red-600 dark:text-red-400"
            )}
          >
            {status === "good" && "Healthy"}
            {status === "warning" && "Attention"}
            {status === "error" && "Critical"}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Model Breakdown Donut (Simple SVG)
// ============================================================================

interface ModelDonutProps {
  data: ModelBreakdown[];
  size?: number;
  className?: string;
}

function ModelDonut({ data, size = 160, className }: ModelDonutProps) {
  const totalCost = data.reduce((sum, m) => sum + m.cost, 0);
  
  if (totalCost === 0) {
    return (
      <div className={cn("flex items-center justify-center", className)} style={{ width: size, height: size }}>
        <PieChart className="h-8 w-8 text-muted-foreground/30" />
        <span className="text-xs text-muted-foreground ml-2">No cost data</span>
      </div>
    );
  }
  
  const colors = [
    "oklch(0.55 0.18 250)", // Blue
    "oklch(0.6 0.15 150)", // Green
    "oklch(0.72 0.15 85)", // Amber
    "oklch(0.58 0.22 25)", // Red
    "oklch(0.55 0.15 300)", // Purple
    "oklch(0.65 0.12 180)", // Teal
    "oklch(0.6 0.15 30)", // Orange
    "oklch(0.5 0.12 0)", // Rose
  ];
  
  let cumulative = 0;
  const segments = data.slice(0, 8).map((model, i) => {
    const percentage = model.cost / totalCost;
    const angle = percentage * 360;
    const startAngle = cumulative;
    cumulative += angle;
    
    const radius = size / 2 - 8;
    const center = size / 2;
    
    const startRad = (startAngle - 90) * (Math.PI / 180);
    const endRad = (startAngle + angle - 90) * (Math.PI / 180);
    
    const x1 = center + radius * Math.cos(startRad);
    const y1 = center + radius * Math.sin(startRad);
    const x2 = center + radius * Math.cos(endRad);
    const y2 = center + radius * Math.sin(endRad);
    
    const largeArc = angle > 180 ? 1 : 0;
    
    return (
      <path
        key={model.model}
        d={`M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`}
        fill={colors[i % colors.length]}
        stroke="var(--card)"
        strokeWidth={2}
      />
    );
  });
  
  return (
    <div className={cn("relative inline-flex", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 8}
          fill="var(--muted)"
        />
        {segments}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2 - 24}
          fill="var(--card)"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <div className="text-lg font-bold tabular-nums" style={{ fontFamily: "var(--font-mono)" }}>
            {formatCost(totalCost)}
          </div>
          <div className="text-xs text-muted-foreground">Total Cost</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Sparklines
// ============================================================================

interface SparklineProps {
  data: number[];
  color?: string;
  className?: string;
}

function Sparkline({ data, color = "var(--primary)", className }: SparklineProps) {
  if (data.length < 2) return null;
  
  const width = 120;
  const height = 32;
  const padding = 2;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data.map((value, i) => {
    const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
    const y = height - padding - ((value - min) / range) * (height - 2 * padding);
    return `${x},${y}`;
  }).join(" ");
  
  return (
    <svg width={width} height={height} className={cn("flex-shrink-0", className)} viewBox={`0 0 ${width} ${height}`}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        opacity="0.8"
      />
      {/* Area fill */}
      <polygon
        points={`${points} ${width - padding},${height - padding} ${padding},${height - padding}`}
        fill={color}
        opacity="0.1"
      />
    </svg>
  );
}

// ============================================================================
// Model Breakdown Table
// ============================================================================

interface ModelBreakdownTableProps {
  data: ModelBreakdown[];
}

function ModelBreakdownTable({ data }: ModelBreakdownTableProps) {
  return (
    <div className="rounded-md border border-border overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50 border-b border-border">
            <th className="text-left p-3 font-medium text-muted-foreground">Model</th>
            <th className="text-right p-3 font-medium text-muted-foreground">Runs</th>
            <th className="text-right p-3 font-medium text-muted-foreground">Tokens</th>
            <th className="text-right p-3 font-medium text-muted-foreground">Cost</th>
            <th className="text-right p-3 font-medium text-muted-foreground">Avg Latency</th>
            <th className="text-right p-3 font-medium text-muted-foreground">Error Rate</th>
          </tr>
        </thead>
        <tbody>
          {data.map((model) => (
            <tr key={model.model} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
              <td className="p-3">
                <div className="font-medium font-mono text-sm">{model.model}</div>
                <div className="text-xs text-muted-foreground">{model.provider}</div>
              </td>
              <td className="p-3 text-right tabular-nums font-mono">{model.runs}</td>
              <td className="p-3 text-right tabular-nums font-mono">{formatTokens(model.tokens)}</td>
              <td className="p-3 text-right tabular-nums font-mono font-medium">{formatCost(model.cost)}</td>
              <td className="p-3 text-right tabular-nums font-mono">{formatDuration(model.avgLatency)}</td>
              <td className="p-3 text-right">
                <Badge
                  variant={model.errorRate > 0.1 ? "destructive" : model.errorRate > 0.01 ? "secondary" : "outline"}
                  className="text-xs"
                >
                  {(model.errorRate * 100).toFixed(1)}%
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ============================================================================
// Main SummaryCards Component
// ============================================================================

export function SummaryCards({ data, className, compact = false }: SummaryCardsProps) {
  if (!data) {
    return (
      <div className={cn("grid gap-4", className, compact ? "grid-cols-2" : "grid-cols-4")}>
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="pt-6">
              <div className="h-4 bg-muted rounded w-3/4 mb-2" />
              <div className="h-8 bg-muted rounded w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }
  
  // Calculate trends (mock - would come from API in reality)
  const costTrend = data.costTrend.length >= 2
    ? ((data.costTrend[data.costTrend.length - 1] - data.costTrend[data.costTrend.length - 2]) / data.costTrend[data.costTrend.length - 2]) * 100
    : 0;
  
  const tokenTrend = data.tokenTrend.length >= 2
    ? ((data.tokenTrend[data.tokenTrend.length - 1] - data.tokenTrend[data.tokenTrend.length - 2]) / data.tokenTrend[data.tokenTrend.length - 2]) * 100
    : 0;
  
  const errorRate = data.totalRuns > 0 ? data.errorCount / data.totalRuns : 0;
  
  return (
    <div className={cn("space-y-6", className)}>
      {/* Top Row: 4 Key Metrics */}
      <div className={cn("grid gap-4", compact ? "grid-cols-2" : "grid-cols-4")}>
        <MetricCard
          title="Total Cost"
          value={formatCost(data.totalCost)}
          icon={<DollarSign className="h-5 w-5" />}
          trend={{ value: costTrend, label: "vs yesterday" }}
          status={costTrend > 20 ? "warning" : costTrend < -10 ? "good" : "neutral"}
        />
        <MetricCard
          title="Total Tokens"
          value={formatTokens(data.totalTokens)}
          icon={<Database className="h-5 w-5" />}
          trend={{ value: tokenTrend, label: "vs yesterday" }}
          status={tokenTrend > 50 ? "warning" : "neutral"}
        />
        <MetricCard
          title="Latency (p50 / p95)"
          value={`${formatDuration(data.latencyP50)} / ${formatDuration(data.latencyP95)}`}
          icon={<Clock className="h-5 w-5" />}
          status={data.latencyP95 > 10000 ? "warning" : data.latencyP95 > 30000 ? "error" : "good"}
        />
        <MetricCard
          title="Errors"
          value={data.errorCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          status={errorRate > 0.1 ? "error" : errorRate > 0.01 ? "warning" : "good"}
        />
      </div>
      
      {/* Second Row: Model Breakdown + Cost Trend */}
      {!compact && (
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          {/* Model Breakdown Donut */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Cost by Model</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center justify-center py-4">
                <ModelDonut data={data.modelBreakdown} size={180} />
              </div>
            </CardContent>
          </Card>
          
          {/* Cost Trend + Model Table */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Cost Trend (7d)</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="h-32 flex items-end justify-center p-2">
                  <Sparkline data={data.costTrend} color="var(--primary)" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Model Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 p-0">
                <ModelBreakdownTable data={data.modelBreakdown} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
      
      {/* Compact: Model breakdown below metrics */}
      {compact && data.modelBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Model Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 p-0">
            <ModelBreakdownTable data={data.modelBreakdown} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// Empty State
// ============================================================================

export function SummaryEmptyState({ 
  title = "No data yet", 
  description = "Send your first trace to see metrics here.",
  actionLabel = "View Quickstart",
  actionHref = "/docs"
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
} = {}) {
  return (
    <Card className="text-center py-12">
      <CardContent className="pt-6">
        <Database className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-medium mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">{description}</p>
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