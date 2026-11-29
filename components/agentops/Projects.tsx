"use client";

/**
 * Projects Component
 * Project list with API key management, usage stats, and create/edit flows.
 */

import { cn } from "@/lib/utils";
import { formatCost, formatTokens, formatRelativeTime } from "@/lib/design-tokens";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Edit2,
  Key,
  Plus,
  Loader2,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

// ============================================================================
// Types
// ============================================================================

export interface Project {
  id: string;
  name: string;
  created_at: string;
  api_keys: ApiKey[];
  stats?: ProjectStats;
}

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  created_at: string;
  last_used_at: string | null;
  is_active: boolean;
}

export interface ProjectStats {
  runs_today: number;
  runs_total: number;
  tokens_total: number;
  cost_total: number;
  error_rate: number;
}

export interface ProjectsProps {
  projects: Project[];
  isLoading?: boolean;
  onCreateProject: (name: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onCreateApiKey: (projectId: string, name: string) => Promise<{ key: string } | null>;
  onRevokeApiKey: (projectId: string, keyId: string) => Promise<void>;
  onRenameProject: (id: string, name: string) => Promise<void>;
  className?: string;
}

// ============================================================================
// Copy to Clipboard Hook
// ============================================================================

function useCopyToClipboard() {
  const [copied, setCopied] = useState<string | null>(null);
  
  const copy = useCallback(async (text: string, label: string = "Copied!") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
      return true;
    } catch {
      setCopied("Failed to copy");
      setTimeout(() => setCopied(null), 2000);
      return false;
    }
  }, []);
  
  return { copied, copy };
}

// ============================================================================
// API Key Popover
// ============================================================================

interface ApiKeyPopoverProps {
  apiKey: ApiKey;
  fullKey: string; // Only shown once on creation
  onRevoke: () => Promise<void>;
  onCopy: () => void;
}

function ApiKeyPopover({ apiKey, fullKey, onRevoke, onCopy }: ApiKeyPopoverProps) {
  const [showFullKey, setShowFullKey] = useState(false);
  const { copied, copy } = useCopyToClipboard();
  
  const handleCopy = async () => {
    const success = await copy(showFullKey ? fullKey : `${apiKey.key_prefix}••••••••`);
    if (success) onCopy();
  };
  
  return (
    <Popover>
      <PopoverTrigger>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Key className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" side="bottom" align="end">
        <div className="space-y-3 p-1">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <Key className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="font-medium text-sm">{apiKey.name}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  {showFullKey ? fullKey : `${apiKey.key_prefix}••••••••`}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowFullKey(!showFullKey)}
              className="h-7 w-7"
            >
              {showFullKey ? <ExternalLink className="h-4 w-4" /> : <span className="text-xs">Show</span>}
            </Button>
          </div>
          
          <div className="border-t pt-2 space-y-2 px-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Created</span>
              <span>{formatRelativeTime(apiKey.created_at)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Last used</span>
              <span>{apiKey.last_used_at ? formatRelativeTime(apiKey.last_used_at) : "Never"}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span>Status</span>
              <Badge variant={apiKey.is_active ? "default" : "outline"} className="text-xs">
                {apiKey.is_active ? "Active" : "Revoked"}
              </Badge>
            </div>
          </div>
          
          <div className="flex gap-2 pt-2 px-2 border-t">
            <Button variant="outline" size="sm" className="flex-1" onClick={handleCopy}>
              <Copy className="h-3.5 w-3.5 mr-1" />
              {copied === "Copied!" ? "Copied!" : "Copy"}
            </Button>
            {apiKey.is_active && (
              <Button variant="destructive" size="sm" className="flex-1" onClick={onRevoke}>
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Revoke
              </Button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ============================================================================
// Project Card
// ============================================================================

interface ProjectCardProps {
  project: Project;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onCreateApiKey: () => void;
}

function ProjectCard({ project, onEdit, onDelete, onCreateApiKey }: ProjectCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [newApiKey, setNewApiKey] = useState<{ name: string; key: string } | null>(null);
  const { copied, copy } = useCopyToClipboard();
  
  const handleDelete = async () => {
    if (!confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
    setIsDeleting(true);
    try {
      await onDelete();
    } finally {
      setIsDeleting(false);
    }
  };
  
  const handleCreateApiKey = async () => {
    // This would call the parent's onCreateApiKey
    onCreateApiKey();
  };
  
  const stats = project.stats;
  
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      {/* Header */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <span className="text-lg font-semibold text-primary">
                {project.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">{project.name}</CardTitle>
                <Badge variant="outline" className="text-xs">
                  {project.api_keys.filter((k) => k.is_active).length} active keys
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Created {formatRelativeTime(project.created_at)}
                {project.id && <span className="mx-1">·</span>}
                <span className="font-mono text-[10px]">{project.id.slice(0, 8)}…</span>
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={onEdit} className="h-8 w-8">
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleDelete} disabled={isDeleting} className="h-8 w-8 text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {/* Stats */}
      {stats && (
        <div className="px-6 pb-4 grid grid-cols-2 md:grid-cols-4 gap-4 border-b">
          <StatItem label="Runs Today" value={stats.runs_today} />
          <StatItem label="Total Runs" value={stats.runs_total} />
          <StatItem label="Total Tokens" value={formatTokens(stats.tokens_total)} />
          <StatItem label="Total Cost" value={formatCost(stats.cost_total)} />
        </div>
      )}
      
      {/* API Keys */}
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium">API Keys</h4>
          <Button size="sm" onClick={handleCreateApiKey}>
            <Plus className="h-3.5 w-3.5 mr-1" />
            New Key
          </Button>
        </div>
        
        {project.api_keys.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <p className="text-sm mb-2">No API keys yet</p>
            <Button size="sm" variant="outline" onClick={handleCreateApiKey}>
              Create your first key
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {project.api_keys.map((key) => (
              <ApiKeyPopover
                apiKey={key}
                fullKey={newApiKey?.key || ""}
                onRevoke={async () => {}}
                onCopy={() => {}}
              />
            ))}
          </div>
        )}
      </CardContent>
      
      {/* New API Key Dialog */}
      {newApiKey && (
        <Dialog open onOpenChange={(open) => !open && setNewApiKey(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>API Key Created</DialogTitle>
              <DialogDescription>
                Save this key now. You won't be able to see it again.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="bg-muted p-3 rounded-md font-mono text-sm break-all">
                {newApiKey.key}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1" 
                  onClick={() => copy(newApiKey.key)}
                >
                  <Copy className="h-3.5 w-3.5 mr-1" />
                  {copied === "Copied!" ? "Copied!" : "Copy Key"}
                </Button>
                <Button className="flex-1" onClick={() => setNewApiKey(null)}>
                  Done
                </Button>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Key name: <span className="font-medium">{newApiKey.name}</span>
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}

function StatItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="text-center">
      <div className="text-2xl font-bold tabular-nums" style={{ fontFamily: "var(--font-mono)" }}>
        {value}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

// ============================================================================
// Create Project Dialog
// ============================================================================

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => Promise<void>;
  isLoading?: boolean;
}

function CreateProjectDialog({ open, onOpenChange, onSubmit, isLoading }: CreateProjectDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Project name is required");
      return;
    }
    setError("");
    try {
      await onSubmit(name.trim());
      setName("");
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Project</DialogTitle>
          <DialogDescription>
            Give your project a name to get started.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project Name</Label>
              <Input
                id="project-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My AgentOps Project"
                autoFocus
                disabled={isLoading}
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !name.trim()}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              Create Project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Rename Project Dialog
// ============================================================================

interface RenameProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
  onSubmit: (id: string, name: string) => Promise<void>;
  isLoading?: boolean;
}

function RenameProjectDialog({ open, onOpenChange, project, onSubmit, isLoading }: RenameProjectDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !project) {
      setError("Project name is required");
      return;
    }
    setError("");
    try {
      await onSubmit(project.id, name.trim());
      setName("");
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename project");
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rename Project</DialogTitle>
          <DialogDescription>
            Update the project name.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">New Name</Label>
              <Input
                id="project-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={project?.name}
                autoFocus
                disabled={isLoading}
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !name.trim()}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : ""}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Create API Key Dialog
// ============================================================================

interface CreateApiKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onSubmit: (projectId: string, name: string) => Promise<{ key: string } | null>;
  onSuccess?: (key: string, name: string) => void;
  isLoading?: boolean;
}

function CreateApiKeyDialog({ open, onOpenChange, projectId, onSubmit, onSuccess, isLoading }: CreateApiKeyDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Key name is required");
      return;
    }
    setError("");
    try {
      const result = await onSubmit(projectId, name.trim());
      if (result) {
        onSuccess?.(result.key, name.trim());
        setName("");
        onOpenChange(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create API key");
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create API Key</DialogTitle>
          <DialogDescription>
            Give your API key a descriptive name.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="key-name">Key Name</Label>
              <Input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Production, Development, CI/CD..."
                autoFocus
                disabled={isLoading}
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !name.trim()}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Key className="h-4 w-4 mr-2" />}
              Create Key
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Empty State
// ============================================================================

function ProjectsEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
        <span className="text-2xl">📁</span>
      </div>
      <h3 className="text-lg font-medium mb-2">No projects yet</h3>
      <p className="text-muted-foreground text-sm mb-6 max-w-sm">
        Create your first project to start tracking agent runs.
      </p>
      <Button onClick={onCreate} size="lg">
        <Plus className="h-4 w-4 mr-2" />
        Create Project
      </Button>
    </div>
  );
}

// ============================================================================
// Main Projects Component
// ============================================================================

export function Projects({
  projects,
  isLoading = false,
  onCreateProject,
  onDeleteProject,
  onCreateApiKey,
  onRevokeApiKey,
  onRenameProject,
  className,
}: ProjectsProps) {
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [renameProjectOpen, setRenameProjectOpen] = useState(false);
  const [createApiKeyOpen, setCreateApiKeyOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [newApiKeyData, setNewApiKeyData] = useState<{ key: string; name: string } | null>(null);
  
  const handleCreateProject = async (name: string) => {
    await onCreateProject(name);
  };
  
  const handleRenameProject = async (id: string, name: string) => {
    await onRenameProject(id, name);
  };
  
  const handleCreateApiKey = async (projectId: string, name: string) => {
    const result = await onCreateApiKey(projectId, name);
    return result;
  };
  
  const handleDeleteProject = async (id: string) => {
    await onDeleteProject(id);
  };
  
  const handleRevokeApiKey = async (projectId: string, keyId: string) => {
    await onRevokeApiKey(projectId, keyId);
  };
  
  const openRenameDialog = (project: Project) => {
    setSelectedProject(project);
    setRenameProjectOpen(true);
  };
  
  const openCreateApiKeyDialog = (project: Project) => {
    setSelectedProject(project);
    setCreateApiKeyOpen(true);
  };
  
  const handleApiKeyCreated = (key: string, name: string) => {
    setNewApiKeyData({ key, name });
  };
  
  if (isLoading) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="pt-6">
                <Skeleton className="h-10 w-10 rounded-lg mb-4" />
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
                <div className="grid grid-cols-4 gap-4 mt-4">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <Skeleton key={j} className="h-16" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground text-sm">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </p>
        </div>
        <Button onClick={() => setCreateProjectOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>
      
      {/* Projects Grid */}
      {projects.length === 0 ? (
        <ProjectsEmptyState onCreate={() => setCreateProjectOpen(true)} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={() => openRenameDialog(project)}
              onDelete={() => handleDeleteProject(project.id)}
              onCreateApiKey={() => openCreateApiKeyDialog(project)}
            />
          ))}
        </div>
      )}
      
      {/* Dialogs */}
      <CreateProjectDialog
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
        onSubmit={handleCreateProject}
      />
      
      <RenameProjectDialog
        open={renameProjectOpen}
        onOpenChange={setRenameProjectOpen}
        project={selectedProject}
        onSubmit={handleRenameProject}
      />
      
      <CreateApiKeyDialog
        open={createApiKeyOpen}
        onOpenChange={setCreateApiKeyOpen}
        projectId={selectedProject?.id || ""}
        onSubmit={handleCreateApiKey}
        onSuccess={handleApiKeyCreated}
      />
      
      {/* New API Key Toast/Dialog */}
      {newApiKeyData && (
        <Dialog open onOpenChange={(open) => !open && setNewApiKeyData(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>API Key Created</DialogTitle>
              <DialogDescription>
                Save this key now. You won't be able to see it again.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="bg-muted p-3 rounded-md font-mono text-sm break-all">
                {newApiKeyData.key}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1" 
                  onClick={() => navigator.clipboard.writeText(newApiKeyData.key)}
                >
                  <Copy className="h-3.5 w-3.5 mr-1" />
                  Copy Key
                </Button>
                <Button className="flex-1" onClick={() => setNewApiKeyData(null)}>
                  Done
                </Button>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Key name: <span className="font-medium">{newApiKeyData.name}</span>
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}