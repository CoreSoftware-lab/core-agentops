"use client";

/**
 * Run Table Component
 * Searchable, filterable, paginated, sortable table with empty state.
 * Keyboard shortcuts: Cmd+K for search, J/K for navigation.
 */

import { cn } from "@/lib/utils";
import { formatCost, formatTokens, formatRelativeTime } from "@/lib/design-tokens";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Filter,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { useState, useMemo, useCallback, useEffect, KeyboardEvent } from "react";

// ============================================================================
// Types
// ============================================================================

export interface Run {
  run_id: string;
  project_id: string;
  agent_name: string;
  status: "running" | "success" | "error" | "warning" | "pending" | "cancelled";
  total_tokens: number;
  total_cost_usd: number;
  started_at: string | null;
  ended_at: string | null;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface RunFilters {
  search: string;
  agent: string;
  status: string;
  dateFrom: string;
  dateTo: string;
  costMin: string;
  costMax: string;
  tokensMin: string;
  tokensMax: string;
}

export interface RunTableProps {
  runs: Run[];
  totalCount: number;
  page: number;
  pageSize: number;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (column: keyof Run, direction: "asc" | "desc") => void;
  onFiltersChange: (filters: Partial<RunFilters>) => void;
  onRunClick?: (run: Run) => void;
  className?: string;
  emptyStateAction?: React.ReactNode;
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_COLORS: Record<Run["status"], { bg: string; text: string; border: string }> = {
  running: { bg: "bg-amber-100", text: "text-amber-800", border: "border-amber-200" },
  success: { bg: "bg-green-100", text: "text-green-800", border: "border-green-200" },
  error: { bg: "bg-red-100", text: "text-red-800", border: "border-red-200" },
  warning: { bg: "bg-amber-100", text: "text-amber-800", border: "border-amber-200" },
  pending: { bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200" },
  cancelled: { bg: "bg-gray-100", text: "text-gray-800", border: "border-gray-200" },
};

const STATUS_LABELS: Record<Run["status"], string> = {
  running: "Running",
  success: "Success",
  error: "Error",
  warning: "Warning",
  pending: "Pending",
  cancelled: "Cancelled",
};

const SORTABLE_COLUMNS: (keyof Run)[] = ["agent_name", "status", "total_tokens", "total_cost_usd", "started_at"];

const COLUMN_LABELS: Record<keyof Run, string> = {
  run_id: "Run ID",
  project_id: "Project",
  agent_name: "Agent",
  status: "Status",
  total_tokens: "Tokens",
  total_cost_usd: "Cost",
  started_at: "Started",
  ended_at: "Ended",
  error: "Error",
  metadata: "Metadata",
};

// ============================================================================
// Sort Icon
// ============================================================================

function SortIcon({ column, sortColumn, sortDirection }: {
  column: keyof Run;
  sortColumn: keyof Run | null;
  sortDirection: "asc" | "desc";
}) {
  if (sortColumn !== column) {
    return (
      <svg className="h-4 w-4 text-muted-foreground/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l4-4m0 0l4 4m-4-4v12" />
      </svg>
    );
  }
  return sortDirection === "asc" ? (
    <ChevronUp className="h-4 w-4" />
  ) : (
    <ChevronDown className="h-4 w-4" />
  );
}

// ============================================================================
// Status Badge
// ============================================================================

function StatusBadge({ status }: { status: Run["status"] }) {
  const colors = STATUS_COLORS[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "capitalize gap-1",
        colors.bg.replace("bg-", "bg-").replace("100", "100"),
        colors.text.replace("text-", "text-"),
        colors.border.replace("border-", "border-"),
        "dark:bg-opacity-30"
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", colors.text.replace("text-", "bg-"))} />
      {STATUS_LABELS[status]}
    </Badge>
  );
}

// ============================================================================
// Filter Panel
// ============================================================================

interface FilterPanelProps {
  filters: RunFilters;
  onChange: (filters: Partial<RunFilters>) => void;
  agents: string[];
  onClear: () => void;
  hasActiveFilters: boolean;
}

function FilterPanel({ filters, onChange, agents, onClear, hasActiveFilters }: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className={cn("gap-1", hasActiveFilters && "border-primary/50 text-primary")}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <Filter className="h-4 w-4" />
        <span>Filters</span>
        {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
      </Button>
      
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} aria-hidden="true" />
      )}
      
      {isOpen && (
        <div className="fixed left-0 top-16 z-50 w-full max-w-lg md:max-w-2xl rounded-lg border border-border bg-card p-4 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Filters</h3>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            {/* Search */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search runs, agents, errors..."
                  value={filters.search}
                  onChange={(e) => onChange({ search: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
            
            {/* Agent */}
            <div>
              <label className="block text-sm font-medium mb-1">Agent</label>
              <Select value={filters.agent} onValueChange={(v) => onChange({ agent: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="All agents" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All agents</SelectItem>
                  {agents.map((agent) => (
                    <SelectItem key={agent} value={agent}>{agent}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Status */}
            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <Select value={filters.status} onValueChange={(v) => onChange({ status: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  {(Object.keys(STATUS_LABELS) as Run["status"][]).map((status) => (
                    <SelectItem key={status} value={status}>
                      <StatusBadge status={status} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium mb-1">From</label>
              <Input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => onChange({ dateFrom: e.target.value })}
                max={new Date().toISOString().split("T")[0]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">To</label>
              <Input
                type="date"
                value={filters.dateTo}
                onChange={(e) => onChange({ dateTo: e.target.value })}
                max={new Date().toISOString().split("T")[0]}
              />
            </div>
            
            {/* Cost Range */}
            <div>
              <label className="block text-sm font-medium mb-1">Min Cost</label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={filters.costMin}
                onChange={(e) => onChange({ costMin: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Max Cost</label>
              <Input
                type="number"
                step="0.01"
                placeholder="100.00"
                value={filters.costMax}
                onChange={(e) => onChange({ costMax: e.target.value })}
              />
            </div>
            
            {/* Token Range */}
            <div>
              <label className="block text-sm font-medium mb-1">Min Tokens</label>
              <Input
                type="number"
                step="1"
                placeholder="0"
                value={filters.tokensMin}
                onChange={(e) => onChange({ tokensMin: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Max Tokens</label>
              <Input
                type="number"
                step="1"
                placeholder="100000"
                value={filters.tokensMax}
                onChange={(e) => onChange({ tokensMax: e.target.value })}
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
            <Button variant="outline" onClick={onClear} disabled={!hasActiveFilters}>
              Clear all
            </Button>
            <Button onClick={() => setIsOpen(false)}>Apply</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Empty State
// ============================================================================

interface EmptyStateProps {
  action?: React.ReactNode;
  filters: RunFilters;
}

function EmptyState({ action, filters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <svg className="h-16 w-16 text-muted-foreground/30 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <h3 className="text-lg font-medium mb-1">No runs found</h3>
      <p className="text-muted-foreground text-sm mb-6 max-w-sm">
        {filters.search 
          ? "Try adjusting your search or filters."
          : "Send your first trace to see runs appear here."
        }
      </p>
      {action && (
        <div className="flex gap-2">{action}</div>
      )}
    </div>
  );
}
// ============================================================================
// Run Table Row
// ============================================================================

function RunRow({ 
  run, 
  onClick,
  isSelected 
}: { 
  run: Run; 
  onClick?: () => void; 
  isSelected?: boolean;
}) {
  const duration = run.started_at && run.ended_at
    ? new Date(run.ended_at).getTime() - new Date(run.started_at).getTime()
    : null;
  
  return (
    <TableRow
      className={cn(
        "cursor-pointer transition-colors hover:bg-muted/50",
        isSelected && "bg-primary/10",
        run.status === "error" && "bg-red-50/50 dark:bg-red-900/10"
      )}
      onClick={onClick}
      onDoubleClick={onClick}
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onClick?.(); }}
    >
      <TableCell className="font-mono text-xs text-muted-foreground max-w-[120px] truncate">
        {run.run_id.slice(0, 12)}…
      </TableCell>
      <TableCell className="font-medium max-w-[150px] truncate" title={run.agent_name}>
        {run.agent_name}
      </TableCell>
      <TableCell><StatusBadge status={run.status} /></TableCell>
      <TableCell className="font-mono tabular-nums text-right">{formatTokens(run.total_tokens)}</TableCell>
      <TableCell className="font-mono tabular-nums text-right font-medium">{formatCost(run.total_cost_usd)}</TableCell>
      <TableCell className="whitespace-nowrap">
        {run.started_at ? formatRelativeTime(run.started_at) : "—"}
      </TableCell>
      <TableCell className="text-muted-foreground font-mono text-xs">
        {duration ? `${(duration / 1000).toFixed(1)}s` : "—"}
      </TableCell>
    </TableRow>
  );
}

// ============================================================================
// Skeleton Row
// ============================================================================

function SkeletonRow() {
  return (
    <TableRow>
      <TableCell><Skeleton className="w-[80px] h-4" /></TableCell>
      <TableCell><Skeleton className="w-[120px] h-4" /></TableCell>
      <TableCell><Skeleton className="w-[70px] h-6" /></TableCell>
      <TableCell><Skeleton className="w-[60px] h-4" /></TableCell>
      <TableCell><Skeleton className="w-[70px] h-4" /></TableCell>
      <TableCell><Skeleton className="w-[100px] h-4" /></TableCell>
      <TableCell><Skeleton className="w-[50px] h-4" /></TableCell>
    </TableRow>
  );
}

// ============================================================================
// Main RunTable Component
// ============================================================================

export function RunTable({
  runs,
  totalCount,
  page,
  pageSize,
  isLoading = false,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onFiltersChange,
  onRunClick,
  className,
  emptyStateAction,
}: RunTableProps) {
  const [sortColumn, setSortColumn] = useState<keyof Run | null>("started_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [filters, setFilters] = useState<RunFilters>({
    search: "",
    agent: "",
    status: "",
    dateFrom: "",
    dateTo: "",
    costMin: "",
    costMax: "",
    tokensMin: "",
    tokensMax: "",
  });
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [rowFocusIndex, setRowFocusIndex] = useState(-1);
  
  // Extract unique agents from runs
  const agents = useMemo(() => 
    Array.from(new Set(runs.map((r) => r.agent_name))).sort(),
    [runs]
  );
  
  // Check for active filters
  const hasActiveFilters = useMemo(() => 
    Object.values(filters).some((v) => v !== ""),
    [filters]
  );
  
  // Handle sort
  const handleSort = useCallback((column: keyof Run) => {
    if (!SORTABLE_COLUMNS.includes(column)) return;
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
    onSortChange(column, sortColumn === column && sortDirection === "asc" ? "desc" : "asc");
  }, [sortColumn, sortDirection, onSortChange]);
  
  // Handle filter change
  const handleFilterChange = useCallback((newFilters: Partial<RunFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    onFiltersChange(newFilters);
  }, [onFiltersChange]);
  
  // Clear filters
  const handleClearFilters = useCallback(() => {
    setFilters({
      search: "",
      agent: "",
      status: "",
      dateFrom: "",
      dateTo: "",
      costMin: "",
      costMax: "",
      tokensMin: "",
      tokensMax: "",
    });
    onFiltersChange({
      search: "",
      agent: "",
      status: "",
      dateFrom: "",
      dateTo: "",
      costMin: "",
      costMax: "",
      tokensMin: "",
      tokensMax: "",
    });
  }, [onFiltersChange]);
  
  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K for search
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
        searchInput?.focus();
      }
      
      // J/K navigation in table
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setRowFocusIndex((prev) => Math.min(prev + 1, runs.length - 1));
      }
      if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setRowFocusIndex((prev) => Math.max(prev - 1, -1));
      }
      if (e.key === "Enter" && rowFocusIndex >= 0 && runs[rowFocusIndex]) {
        onRunClick?.(runs[rowFocusIndex]);
      }
    };
    
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [runs, rowFocusIndex, onRunClick]);
  
  // Sync row focus with selection
  useEffect(() => {
    if (selectedRunId) {
      const index = runs.findIndex((r) => r.run_id === selectedRunId);
      if (index >= 0) setRowFocusIndex(index);
    }
  }, [selectedRunId, runs]);
  
  const handleRowClick = (run: Run) => {
    setSelectedRunId(run.run_id);
    setRowFocusIndex(runs.findIndex((r) => r.run_id === run.run_id));
    onRunClick?.(run);
  };
  
  const totalPages = Math.ceil(totalCount / pageSize);
  
  return (
    <div className={cn("space-y-4", className)}>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">Runs</h2>
          <Badge variant="outline" className="text-xs">
            {totalCount} {totalCount === 1 ? "run" : "runs"}
          </Badge>
        </div>
        
        <div className="flex items-center gap-2">
          <FilterPanel
            filters={filters}
            onChange={handleFilterChange}
            agents={agents}
            onClear={handleClearFilters}
            hasActiveFilters={hasActiveFilters}
          />
          <Button variant="outline" size="icon" onClick={() => window.location.reload()} disabled={isLoading}>
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>
        </div>
      </div>
      
      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[100px]">
                <Button variant="ghost" className="h-auto p-0 text-left w-full justify-start" onClick={() => handleSort("run_id")}>
                  Run ID <SortIcon column="run_id" sortColumn={sortColumn} sortDirection={sortDirection} />
                </Button>
              </TableHead>
              <TableHead>
                <Button variant="ghost" className="h-auto p-0 text-left w-full justify-start" onClick={() => handleSort("agent_name")}>
                  Agent <SortIcon column="agent_name" sortColumn={sortColumn} sortDirection={sortDirection} />
                </Button>
              </TableHead>
              <TableHead className="w-[100px]">
                <Button variant="ghost" className="h-auto p-0 text-left w-full justify-start" onClick={() => handleSort("status")}>
                  Status <SortIcon column="status" sortColumn={sortColumn} sortDirection={sortDirection} />
                </Button>
              </TableHead>
              <TableHead className="w-[90px] text-right">
                <Button variant="ghost" className="h-auto p-0 text-left w-full justify-end" onClick={() => handleSort("total_tokens")}>
                  Tokens <SortIcon column="total_tokens" sortColumn={sortColumn} sortDirection={sortDirection} />
                </Button>
              </TableHead>
              <TableHead className="w-[100px] text-right">
                <Button variant="ghost" className="h-auto p-0 text-left w-full justify-end" onClick={() => handleSort("total_cost_usd")}>
                  Cost <SortIcon column="total_cost_usd" sortColumn={sortColumn} sortDirection={sortDirection} />
                </Button>
              </TableHead>
              <TableHead className="w-[140px]">
                <Button variant="ghost" className="h-auto p-0 text-left w-full justify-start" onClick={() => handleSort("started_at")}>
                  Started <SortIcon column="started_at" sortColumn={sortColumn} sortDirection={sortDirection} />
                </Button>
              </TableHead>
              <TableHead className="w-[80px] text-right">Duration</TableHead>
            </TableRow>
          </TableHeader>
          
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : runs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-16">
                  <EmptyState action={emptyStateAction} filters={filters} />
                </TableCell>
              </TableRow>
            ) : (
              runs.map((run, index) => (
                <RunRow
                  key={run.run_id}
                  run={run}
                  onClick={() => handleRowClick(run)}
                  isSelected={selectedRunId === run.run_id || rowFocusIndex === index}
                />
              ))
            )}
          </TableBody>
        </Table>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="border-t border-border px-4 py-3 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Page {page} of {totalPages} • {totalCount} total
            </div>
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={onPageChange}
              className="flex items-center gap-1"
            >
              <Button
                variant="outline"
                size="icon"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <Button
                    key={pageNum}
                    variant={page === pageNum ? "default" : "outline"}
                    size="icon"
                    onClick={() => onPageChange(pageNum)}
                    className="min-w-[32px] h-8"
                  >
                    {pageNum}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="icon"
                onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Pagination>
          </div>
        )}
      </div>
      
      {/* Page Size Selector */}
      <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
        <span>Rows per page:</span>
        <Select value={pageSize.toString()} onValueChange={(v) => onPageSizeChange(parseInt(v))}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 25, 50, 100].map((size) => (
              <SelectItem key={size} value={size.toString()}>{size} rows</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// Need to import useState for FilterPanel
import { useState } from "react";