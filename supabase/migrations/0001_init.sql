-- AgentOps Monitor schema
create extension if not exists "pgcrypto";

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  key_hash text not null,
  label text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create table if not exists runs (
  id uuid primary key default gen_random_uuid(),
  run_id text not null,
  project_id uuid not null references projects(id) on delete cascade,
  agent_name text,
  started_at timestamptz,
  ended_at timestamptz,
  status text,
  total_tokens bigint default 0,
  total_cost_usd numeric(12,6) default 0,
  error text,
  created_at timestamptz not null default now(),
  unique(project_id, run_id)
);

create table if not exists steps (
  id uuid primary key default gen_random_uuid(),
  step_id text not null,
  run_id text not null,
  parent_step_id text,
  project_id uuid not null references projects(id) on delete cascade,
  type text,
  name text,
  started_at timestamptz,
  ended_at timestamptz,
  status text,
  input_tokens bigint default 0,
  output_tokens bigint default 0,
  cost_usd numeric(12,6) default 0,
  error text,
  metadata jsonb,
  unique(project_id, step_id)
);

create table if not exists tool_calls (
  id uuid primary key default gen_random_uuid(),
  step_id text not null,
  project_id uuid not null references projects(id) on delete cascade,
  tool_name text,
  args jsonb,
  result_summary text,
  duration_ms int,
  status text
);

create table if not exists model_calls (
  id uuid primary key default gen_random_uuid(),
  step_id text not null,
  project_id uuid not null references projects(id) on delete cascade,
  model text,
  provider text,
  prompt_tokens bigint default 0,
  completion_tokens bigint default 0,
  cost_usd numeric(12,6) default 0,
  latency_ms int,
  status text
);

create index if not exists idx_runs_project on runs(project_id, created_at desc);
create index if not exists idx_steps_run on steps(project_id, run_id);
create index if not exists idx_tool_calls_step on tool_calls(project_id, step_id);
create index if not exists idx_model_calls_step on model_calls(project_id, step_id);

alter table projects enable row level security;
alter table api_keys enable row level security;
alter table runs enable row level security;
alter table steps enable row level security;
alter table tool_calls enable row level security;
alter table model_calls enable row level security;
