"use client";

/**
 * Waterfall / Timeline Component
 * Visual trace with nested steps, tool calls, model calls.
 * Horizontal timeline with hover drawer for details.
 */

import { cn } from "@/lib/utils";
import { formatDuration, formatRelativeTime, formatCost } from "@/lib/design-tokens";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ChevronRight, ChevronDown, Copy, ExternalLink, type LucideIcon } from "lucide-react";
import { useState, useRef, useEffect } from "react";

// ============================================================================
// Types
// ============================================================================

export type WaterfallNodeType = "step" | "tool" | "model" | "chain" | "guardrail";

export interface WaterfallNode {
  id: string;
  name: string;
  type: WaterfallNodeType;
  status: "running" | "success" | "error" | "warning" | "pending" | "cancelled";
  startTime: number; // ms from run start
  duration: number; // ms
  depth: number; // nesting level
  parentId?: string;
  children?: WaterfallNode[];
  // Metadata
  tokens?: { prompt: number; completion: number; total: number };
  cost?: number;
  error?: string;
  metadata?: Record<string, unknown>;
  // For tool calls
  toolName?: string;
  args?: Record<string, unknown>;
  resultSummary?: string;
  // For model calls
  model?: string;
  provider?: string;
}

export interface WaterfallProps {
  nodes: WaterfallNode[];
  totalDuration: number;
  onNodeClick?: (node: WaterfallNode) => void;
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

const ROW_HEIGHT = 32;
const TIMELINE_WIDTH = 800; // Base width for 100% duration
const LABEL_WIDTH = 280;
const INDENT_PER_LEVEL = 16;
const BAR_MIN_WIDTH = 2;
const DRAWER_WIDTH = 420;

// Category colors (match design tokens)
const CATEGORY_COLORS: Record<WaterfallNodeType, { bg: string; border: string; dot: string }> = {
  step: { bg: "bg-teal-500/10", border: "border-teal-500/20", dot: "bg-teal-500" },
  tool: { bg: "bg-amber-500/10", border: "border-amber-500/20", dot: "bg-amber-500" },
  model: { bg: "bg-blue-500/10", border: "border-blue-500/20", dot: "bg-blue-500" },
  chain: { bg: "bg-purple-500/10", border: "border-purple-500/20", dot: "bg-purple-500" },
  guardrail: { bg: "bg-orange-500/10", border: "border-orange-500/20", dot: "bg-orange-500" },
};

const STATUS_COLORS: Record<WaterfallNode["status"], string> = {
  running: "bg-amber-500",
  success: "bg-green-500",
  error: "bg-red-500",
  warning: "bg-amber-500",
  pending: "bg-blue-500",
  cancelled: "bg-gray-400",
};

const TYPE_ICONS: Record<WaterfallNodeType, LucideIcon> = {
  step: ChevronRight,
  tool: ChevronRight,
  model: ChevronRight,
  chain: ChevronRight,
  guardrail: ChevronRight,
};

// ============================================================================
// Helper: Flatten tree for virtualized rendering
// ============================================================================

function flattenNodes(nodes: WaterfallNode[], expandedSet: Set<string> = new Set()): (WaterfallNode & { depth: number; visible: boolean; isExpanded: boolean; hasChildren: boolean })[] {
  const result: (WaterfallNode & { depth: number; visible: boolean; isExpanded: boolean; hasChildren: boolean })[] = [];
  
  function traverse(node: WaterfallNode, depth: number, parentVisible: boolean = true) {
    const isExpanded = expandedSet.has(node.id);
    const visible = parentVisible;
    
    result.push({ ...node, depth, visible, isExpanded, hasChildren: (node.children?.length ?? 0) > 0 });
    
    if (isExpanded && node.children) {
      node.children.forEach((child) => traverse(child, depth + 1, visible));
    }
  }
  
  nodes.forEach((node) => traverse(node, 0));
  return result;
}

// ============================================================================
// Waterfall Row Component
// ============================================================================

interface WaterfallRowProps {
  node: WaterfallNode & { depth: number; visible: boolean; isExpanded: boolean; hasChildren: boolean };
  timeScale: number; // pixels per ms
  totalDuration: number;
  onClick: (node: WaterfallNode) => void;
  onToggleExpand: (id: string) => void;
  selectedId?: string;
  hoveredId?: string;
  onHover: (id: string | undefined) => void;
}

function WaterfallRow({
  node,
  timeScale,
  totalDuration,
  onClick,
  onToggleExpand,
  selectedId,
  hoveredId,
  onHover,
}: WaterfallRowProps) {
  const { id, name, type, status, startTime, duration, depth, isExpanded, hasChildren } = node;
  const colors = CATEGORY_COLORS[type];
  const isSelected = selectedId === id;
  const isHovered = hoveredId === id;
  
  const left = startTime * timeScale;
  const width = Math.max(duration * timeScale, BAR_MIN_WIDTH);
  const indent = depth * INDENT_PER_LEVEL;
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren) {
      onToggleExpand(id);
    } else {
      onClick(node);
    }
  };
  
  return (
    <div
      className={cn(
        "relative flex items-center transition-colors duration-100",
        "hover:bg-accent/50",
        isSelected && "bg-primary/10 border-l-2 border-primary",
        isHovered && "bg-accent/30",
        !node.visible && "hidden"
      )}
      style={{ height: ROW_HEIGHT }}
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(undefined)}
      onClick={handleClick}
    >
      {/* Label column */}
      <div className="absolute left-0 top-0 bottom-0 flex items-center" style={{ width: LABEL_WIDTH + indent }}>
        <div className="flex items-center gap-2 pl-3 pr-2" style={{ paddingLeft: 12 + indent }}>
          {/* Expand/collapse chevron */}
          {hasChildren && (
            <button
              className={cn(
                "p-1 rounded hover:bg-accent transition-colors flex-shrink-0",
                isExpanded ? "rotate-90" : ""
              )}
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand(id);
              }}
              aria-label={isExpanded ? "Collapse" : "Expand"}
            >
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            </button>
          )}
          {!hasChildren && <div className="w-6 flex-shrink-0" />}
          
          {/* Category dot */}
          <div className={cn("w-2 h-2 rounded-full flex-shrink-0", colors.dot)} />
          
          {/* Name */}
          <span 
            className={cn(
              "truncate font-medium text-sm",
              isSelected ? "text-primary" : "text-foreground"
            )}
            title={name}
          >
            {name}
          </span>
          
          {/* Status badge */}
          <Badge 
            variant="outline" 
            className={cn("text-xs ml-2 flex-shrink-0", STATUS_COLORS[status]?.replace("bg-", "border-").replace("500", "500") + " text-" + STATUS_COLORS[status]?.replace("bg-", "").replace("500", "600"))}
          >
            {status}
          </Badge>
        </div>
      </div>
      
      {/* Timeline column */}
      <div className="absolute right-0 top-0 bottom-0" style={{ left: LABEL_WIDTH, width: `calc(100% - ${LABEL_WIDTH}px)` }}>
        {/* Time ruler background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px)] bg-[size:50px_100%]" />
        
        {/* Bar */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <div
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 rounded-sm transition-all duration-100",
                  "hover:shadow-lg hover:scale-[1.02]_y",
                  colors.bg.replace("/10", "/80"),
                  "border-l-2",
                  colors.border
                )}
                style={{ left, width, height: 20 }}
                data-node-id={id}
              >
                {/* Duration label on bar if wide enough */}
                {width > 60 && (
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-mono text-white/90 whitespace-nowrap">
                    {formatDuration(duration)}
                  </span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="top" align="start" className="max-w-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className={cn("w-2 h-2 rounded-full", colors.dot)} />
                  <span className="font-medium">{name}</span>
                  <Badge variant="outline" className="text-xs">{type}</Badge>
                  <Badge variant="outline" className="text-xs" style={{ backgroundColor: STATUS_COLORS[status] + "20", color: STATUS_COLORS[status] }}>
                    {status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground font-mono grid grid-cols-2 gap-1 pl-4">
                  <span>Start:</span> <span>{formatRelativeTime(new Date(Date.now() - totalDuration + startTime))}</span>
                  <span>Duration:</span> <span>{formatDuration(duration)}</span>
                  {node.tokens && (
                    <>
                      <span>Tokens:</span> <span>{node.tokens.total.toLocaleString()}</span>
                    </>
                  )}
                  {node.cost !== undefined && (
                    <>
                      <span>Cost:</span> <span>{formatCost(node.cost)}</span>
                    </>
                  )}
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}


// ============================================================================
// Waterfall Drawer (Detail Panel)
// ============================================================================

interface WaterfallDrawerProps {
  node: WaterfallNode | null;
  onClose: () => void;
  onCopy?: (key: string, value: unknown) => void;
}

function WaterfallDrawer({ node, onClose, onCopy }: WaterfallDrawerProps) {
  if (!node) return null;
  
  const colors = CATEGORY_COLORS[node.type];
  
  return (
    <div className="fixed right-0 top-0 h-full z-50 flex" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/30 backdrop-blur-sm" 
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Drawer */}
      <div className={cn(
        "w-full max-w-[420px] bg-card border-l border-border flex flex-col overflow-hidden",
        "animate-in slide-in-from-right duration-200 ease-out"
      )}>
        {/* Header */}
        <div className="flex items-start justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className={cn("w-3 h-3 rounded-full flex-shrink-0", colors.dot)} />
            <div className="min-w-0">
              <h3 id="drawer-title" className="font-semibold truncate">{node.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-xs capitalize">{node.type}</Badge>
                <Badge 
                  variant="outline" 
                  className="text-xs"
                  style={{ 
                    backgroundColor: STATUS_COLORS[node.status] + "20", 
                    color: STATUS_COLORS[node.status],
                    borderColor: STATUS_COLORS[node.status] + "80"
                  }}
                >
                  {node.status}
                </Badge>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-accent transition-colors" aria-label="Close drawer">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Timing */}
          <section className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Timing</h4>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Start</dt>
                <dd className="font-mono">{formatRelativeTime(new Date(Date.now() - node.startTime))}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="font-mono font-medium">{formatDuration(node.duration)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">End</dt>
                <dd className="font-mono">{formatRelativeTime(new Date(Date.now() - node.startTime + node.duration))}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Depth</dt>
                <dd className="font-mono">{node.depth}</dd>
              </div>
            </dl>
          </section>
          
          {/* Tokens & Cost */}
          {(node.tokens || node.cost !== undefined) && (
            <section className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Usage</h4>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {node.tokens && (
                  <>
                    <div>
                      <dt className="text-muted-foreground">Prompt</dt>
                      <dd className="font-mono">{node.tokens.prompt.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Completion</dt>
                      <dd className="font-mono">{node.tokens.completion.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Total</dt>
                      <dd className="font-mono font-medium">{node.tokens.total.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Cost</dt>
                      <dd className="font-mono font-medium">{formatCost(node.cost ?? 0)}</dd>
                    </div>
                  </>
                )}
                {node.cost !== undefined && !node.tokens && (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Cost</dt>
                    <dd className="font-mono font-medium text-lg">{formatCost(node.cost)}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
          
          {/* Error */}
          {node.error && (
            <section className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Error</h4>
              <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 text-sm text-destructive font-mono whitespace-pre-wrap break-all">
                {node.error}
              </div>
            </section>
          )}
          
          {/* Tool Args / Result */}
          {node.args && (
            <section className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Arguments</h4>
              <pre className="bg-muted p-3 rounded-md text-xs font-mono overflow-auto max-h-48" onClick={() => onCopy?.("args", node.args)}>
                {JSON.stringify(node.args, null, 2)}
              </pre>
            </section>
          )}
          
          {node.resultSummary && (
            <section className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Result</h4>
              <div className="bg-muted p-3 rounded-md text-xs font-mono overflow-auto max-h-48 whitespace-pre-wrap break-all" onClick={() => onCopy?.("result", node.resultSummary)}>
                {node.resultSummary}
              </div>
            </section>
          )}
          
          {/* Model Info */}
          {(node.model || node.provider) && (
            <section className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Model</h4>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {node.provider && (
                  <>
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="font-medium">{node.provider}</dd>
                  </>
                )}
                {node.model && (
                  <>
                    <dt className="text-muted-foreground">Model</dt>
                    <dd className="font-medium font-mono">{node.model}</dd>
                  </>
                )}
              </dl>
            </section>
          )}
          
          {/* Metadata */}
          {node.metadata && Object.keys(node.metadata).length > 0 && (
            <section className="space-y-2 border-t border-border pt-4">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Metadata</h4>
              <pre className="bg-muted p-3 rounded-md text-xs font-mono overflow-auto max-h-48" onClick={() => onCopy?.("metadata", node.metadata)}>
                {JSON.stringify(node.metadata, null, 2)}
              </pre>
            </section>
          )}
        </div>
        
        {/* Footer actions */}
        <div className="border-t border-border p-3 flex gap-2 justify-end">
          <button 
            onClick={() => onCopy?.("id", node.id)}
            className="px-3 py-1.5 text-sm border border-border rounded-md hover:bg-accent transition-colors"
          >
            Copy ID
          </button>
          {(() => {
            const traceUrl = node.metadata?.traceUrl;
            if (!traceUrl) return null;
            return (
              <a 
                href={String(traceUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors flex items-center gap-1"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open in Platform
              </a>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Time Ruler Component
// ============================================================================

interface TimeRulerProps {
  totalDuration: number;
  timeScale: number;
  width: number;
}

function TimeRuler({ totalDuration, timeScale, width }: TimeRulerProps) {
  const numTicks = Math.min(10, Math.max(5, Math.floor(totalDuration / 1000)));
  const tickInterval = totalDuration / numTicks;
  
  return (
    <div className="absolute top-0 left-0 right-0 h-8 border-b border-border bg-muted/30" style={{ left: LABEL_WIDTH, width: `calc(100% - ${LABEL_WIDTH}px)` }}>
      {Array.from({ length: numTicks + 1 }).map((_, i) => {
        const time = i * tickInterval;
        const left = time * timeScale;
        const isMajor = i % 2 === 0;
        return (
          <div
            key={i}
            className="absolute top-0 bottom-0 flex flex-col items-center"
            style={{ left }}
          >
            <div className={cn(
              "w-px h-full",
              isMajor ? "bg-border" : "bg-border/50"
            )} />
            {isMajor && (
              <span className="text-[10px] text-muted-foreground font-mono -translate-x-1/2 absolute bottom-1">
                {formatDuration(time)}
              </span>
            )}
          </div>
        );
      })}
      {/* Total duration label */}
      <div className="absolute right-2 bottom-1 text-xs text-muted-foreground font-mono">
        Total: {formatDuration(totalDuration)}
      </div>
    </div>
  );
}

// ============================================================================
// Main Waterfall Component
// ============================================================================

export function Waterfall({ nodes, totalDuration, onNodeClick, className }: WaterfallProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [hoveredId, setHoveredId] = useState<string | undefined>(undefined);
  const [drawerNode, setDrawerNode] = useState<WaterfallNode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  
  // Calculate time scale based on container width
  const timelineWidth = containerWidth - LABEL_WIDTH - 32; // padding
  const timeScale = timelineWidth > 0 ? timelineWidth / totalDuration : 0;
  
  // Flatten nodes for rendering
  const flatNodes = flattenNodes(nodes, expandedIds);
  const visibleNodes = flatNodes.filter((n) => n.visible);
  
  // Measure container width
  useEffect(() => {
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    return () => resizeObserver.disconnect();
  }, []);
  
  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  
  const handleNodeClick = (node: WaterfallNode) => {
    setSelectedId(node.id);
    setDrawerNode(node);
    onNodeClick?.(node);
  };
  
  const handleRowClick = (node: WaterfallNode & { hasChildren?: boolean }) => {
    if (!node.hasChildren) {
      handleNodeClick(node);
    }
  };
  
  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold">Waterfall Trace</h2>
          <Badge variant="outline" className="text-xs">
            {nodes.length} nodes • {formatDuration(totalDuration)}
          </Badge>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <kbd className="px-2 py-0.5 bg-muted rounded border border-border font-mono">Click</kbd> to inspect
          <kbd className="px-2 py-0.5 bg-muted rounded border border-border font-mono">Hover</kbd> for details
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex items-center gap-4 mb-3 text-xs text-muted-foreground flex-wrap">
        {(["step", "tool", "model", "chain", "guardrail"] as WaterfallNodeType[]).map((type) => (
          <span key={type} className="flex items-center gap-1.5">
            <div className={cn("w-2 h-2 rounded-full", CATEGORY_COLORS[type].dot)} />
            {type}
          </span>
        ))}
        <Separator orientation="vertical" className="h-4 mx-1" />
        {(["running", "success", "error", "warning", "pending", "cancelled"] as const).map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <div className={cn("w-2 h-2 rounded", STATUS_COLORS[status])} />
            {status}
          </span>
        ))}
      </div>
      
      {/* Waterfall viewport */}
      <div className="border border-border rounded-lg overflow-hidden bg-background">
        {/* Time ruler */}
        <TimeRuler totalDuration={totalDuration} timeScale={timeScale} width={timelineWidth} />
        
        {/* Rows */}
        <ScrollArea className="h-[calc(100vh-320px)] min-h-[400px] max-h-[800px]">
          <div className="relative" style={{ width: `calc(100% + ${LABEL_WIDTH}px)` }}>
            {visibleNodes.map((node) => (
              <WaterfallRow
                key={node.id}
                node={node}
                timeScale={timeScale}
                totalDuration={totalDuration}
                onClick={handleRowClick}
                onToggleExpand={toggleExpand}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={setHoveredId}
              />
            ))}
            {visibleNodes.length === 0 && (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No trace data available
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
      
      {/* Drawer */}
      <WaterfallDrawer node={drawerNode} onClose={() => setDrawerNode(null)} />
    </div>
  );
}

// ============================================================================
// Utility: Convert flat steps to tree
// ============================================================================

export function buildWaterfallTree(
  steps: Array<{
    step_id: string;
    parent_step_id: string | null;
    type: string;
    name: string;
    status: string;
    started_at: string | null;
    ended_at: string | null;
    total_tokens?: number;
    prompt_tokens?: number;
    completion_tokens?: number;
    cost_usd?: number;
    error?: string;
    metadata?: Record<string, unknown>;
  }>,
  toolCalls: Array<{
    step_id: string;
    tool_name: string;
    args: Record<string, unknown>;
    result_summary: string;
    duration_ms: number;
    status: string;
  }>,
  modelCalls: Array<{
    step_id: string;
    model: string;
    provider: string;
    prompt_tokens: number;
    completion_tokens: number;
    cost_usd: number;
    latency_ms: number;
    status: string;
  }>
): { nodes: WaterfallNode[]; totalDuration: number } {
  // Build step map
  const stepMap = new Map<string, WaterfallNode>();
  let minStart = Infinity;
  let maxEnd = 0;
  
  // First pass: create step nodes
  steps.forEach((step) => {
    const start = step.started_at ? new Date(step.started_at).getTime() : 0;
    const end = step.ended_at ? new Date(step.ended_at).getTime() : 0;
    const duration = end - start;
    
    minStart = Math.min(minStart, start);
    maxEnd = Math.max(maxEnd, end);
    
    const type = step.type as WaterfallNodeType;
    const tokens = step.prompt_tokens && step.completion_tokens ? {
      prompt: step.prompt_tokens,
      completion: step.completion_tokens,
      total: step.total_tokens ?? step.prompt_tokens + step.completion_tokens,
    } : step.total_tokens ? { prompt: 0, completion: 0, total: step.total_tokens } : undefined;
    
    stepMap.set(step.step_id, {
      id: step.step_id,
      name: step.name,
      type,
      status: step.status as WaterfallNode["status"],
      startTime: start,
      duration,
      depth: 0, // Will be calculated in second pass
      tokens,
      cost: step.cost_usd,
      error: step.error,
      metadata: step.metadata,
      children: [],
    });
  });
  
  // Second pass: build tree and add tool/model calls
  const rootNodes: WaterfallNode[] = [];
  
  steps.forEach((step) => {
    const node = stepMap.get(step.step_id)!;
    
    // Add tool calls as children
    const stepTools = toolCalls.filter((t) => t.step_id === step.step_id);
    stepTools.forEach((tool) => {
      const toolStart = node.startTime; // Approximate
      const toolDuration = tool.duration_ms;
      minStart = Math.min(minStart, toolStart);
      maxEnd = Math.max(maxEnd, toolStart + toolDuration);
      
      node.children!.push({
        id: `tool-${tool.tool_name}-${toolStart}`,
        name: tool.tool_name,
        type: "tool",
        status: tool.status as WaterfallNode["status"],
        startTime: toolStart,
        duration: toolDuration,
        depth: 0, // Will be set in third pass
        parentId: step.step_id,
        toolName: tool.tool_name,
        args: tool.args,
        resultSummary: tool.result_summary,
      });
    });
    
    // Add model calls as children
    const stepModels = modelCalls.filter((m) => m.step_id === step.step_id);
    stepModels.forEach((model) => {
      const modelStart = node.startTime; // Approximate
      const modelDuration = model.latency_ms;
      minStart = Math.min(minStart, modelStart);
      maxEnd = Math.max(maxEnd, modelStart + modelDuration);
      
      node.children!.push({
        id: `model-${model.model}-${modelStart}`,
        name: model.model,
        type: "model",
        status: model.status as WaterfallNode["status"],
        startTime: modelStart,
        duration: modelDuration,
        depth: 0, // Will be set in third pass
        parentId: step.step_id,
        model: model.model,
        provider: model.provider,
        tokens: {
          prompt: model.prompt_tokens,
          completion: model.completion_tokens,
          total: model.prompt_tokens + model.completion_tokens,
        },
        cost: model.cost_usd,
      });
    });
    
    // Build parent-child relationships
    if (step.parent_step_id) {
      const parent = stepMap.get(step.parent_step_id);
      if (parent) {
        parent.children!.push(node);
      } else {
        rootNodes.push(node);
      }
    } else {
      rootNodes.push(node);
    }
  });
  
  // Third pass: calculate depths and normalize times
  function setDepths(nodes: WaterfallNode[], depth: number, baseTime: number) {
    nodes.forEach((node) => {
      node.depth = depth;
      // Normalize start time relative to run start
      node.startTime = Math.max(0, node.startTime - baseTime);
      if (node.children) {
        setDepths(node.children, depth + 1, baseTime);
      }
    });
  }
  
  setDepths(rootNodes, 0, minStart === Infinity ? 0 : minStart);
  
  const totalDuration = maxEnd - (minStart === Infinity ? 0 : minStart);
  
  return { nodes: rootNodes, totalDuration: Math.max(totalDuration, 1) };
}