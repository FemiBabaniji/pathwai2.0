create table if not exists public.accelerator_ea_work_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  managed_object_id text,
  member_id text,
  title text not null,
  source_kind text not null check (source_kind in ('email_forward', 'meeting_notes', 'operator_note', 'client_upload', 'other')),
  source_excerpt text not null,
  requested_outcome text not null,
  status text not null default 'new' check (status in ('new', 'triaged', 'in_progress', 'waiting_on_client', 'shipped', 'promoted')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  owner_email text,
  repeatability_score integer not null default 0 check (repeatability_score between 0 and 100),
  automation_stage text not null default 'observed' check (automation_stage in ('observed', 'manual_runbook', 'runbook_candidate', 'primitive_candidate', 'temporal_ready', 'client_trainable', 'managed_service')),
  source_refs_json jsonb not null default '[]'::jsonb,
  artifact_refs_json jsonb not null default '[]'::jsonb,
  triage_fields_json jsonb not null default '{}'::jsonb,
  runbook_candidate_json jsonb,
  runbook_artifact_json jsonb,
  handoff_plan_json jsonb,
  created_by text,
  created_by_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table if exists public.accelerator_ea_work_items
  add column if not exists runbook_artifact_json jsonb,
  add column if not exists handoff_plan_json jsonb;

create index if not exists accelerator_ea_work_items_tenant_updated_idx
  on public.accelerator_ea_work_items (tenant_id, updated_at desc);

create index if not exists accelerator_ea_work_items_tenant_status_idx
  on public.accelerator_ea_work_items (tenant_id, status, updated_at desc);

create table if not exists public.accelerator_ea_work_events (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references public.accelerator_ea_work_items(id) on delete cascade,
  tenant_id text not null,
  event_type text not null,
  actor_email text,
  notes text,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists accelerator_ea_work_events_item_created_idx
  on public.accelerator_ea_work_events (work_item_id, created_at desc);

create or replace function public.accelerator_set_ea_work_item_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists accelerator_ea_work_items_set_updated_at on public.accelerator_ea_work_items;

create trigger accelerator_ea_work_items_set_updated_at
before update on public.accelerator_ea_work_items
for each row
execute function public.accelerator_set_ea_work_item_updated_at();

create or replace function public.accelerator_capture_ea_work_item(
  p_tenant_id text,
  p_created_by text,
  p_created_by_email text,
  p_title text,
  p_source_kind text,
  p_source_excerpt text,
  p_requested_outcome text,
  p_human_judgment_notes text,
  p_expected_artifact text,
  p_managed_object_id text default null,
  p_member_id text default null,
  p_priority text default 'normal'
)
returns public.accelerator_ea_work_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.accelerator_ea_work_items;
begin
  if nullif(trim(p_tenant_id), '') is null then
    raise exception 'tenant id is required';
  end if;
  if nullif(trim(p_title), '') is null then
    raise exception 'title is required';
  end if;
  if nullif(trim(p_source_excerpt), '') is null then
    raise exception 'source excerpt is required';
  end if;
  if nullif(trim(p_requested_outcome), '') is null then
    raise exception 'requested outcome is required';
  end if;
  if nullif(trim(p_human_judgment_notes), '') is null then
    raise exception 'human judgment notes are required';
  end if;
  if nullif(trim(p_expected_artifact), '') is null then
    raise exception 'expected artifact is required';
  end if;

  insert into public.accelerator_ea_work_items (
    tenant_id,
    managed_object_id,
    member_id,
    title,
    source_kind,
    source_excerpt,
    requested_outcome,
    priority,
    owner_email,
    source_refs_json,
    triage_fields_json,
    created_by,
    created_by_email
  )
  values (
    trim(p_tenant_id),
    nullif(trim(coalesce(p_managed_object_id, '')), ''),
    nullif(trim(coalesce(p_member_id, '')), ''),
    trim(p_title),
    trim(p_source_kind),
    trim(p_source_excerpt),
    trim(p_requested_outcome),
    coalesce(nullif(trim(p_priority), ''), 'normal'),
    nullif(trim(coalesce(p_created_by_email, '')), ''),
    jsonb_build_array(jsonb_build_object(
      'kind', trim(p_source_kind),
      'capturedAt', now(),
      'captureSurface', 'superadmin_inbox'
    )),
    jsonb_build_object(
      'requestedOutcome', trim(p_requested_outcome),
      'managedObjectId', nullif(trim(coalesce(p_managed_object_id, '')), ''),
      'memberId', nullif(trim(coalesce(p_member_id, '')), ''),
      'humanJudgmentNotes', trim(p_human_judgment_notes),
      'expectedArtifact', trim(p_expected_artifact),
      'promotionTarget', 'manual_runbook'
    ),
    nullif(trim(coalesce(p_created_by, '')), ''),
    nullif(trim(coalesce(p_created_by_email, '')), '')
  )
  returning * into v_item;

  insert into public.accelerator_ea_work_events (
    work_item_id,
    tenant_id,
    event_type,
    actor_email,
    notes,
    payload_json
  )
  values (
    v_item.id,
    v_item.tenant_id,
    'captured',
    v_item.created_by_email,
    'EA work item captured from unstructured source.',
    jsonb_build_object(
      'sourceKind', v_item.source_kind,
      'managedObjectId', v_item.managed_object_id,
      'memberId', v_item.member_id,
      'requestedOutcome', v_item.requested_outcome,
      'humanJudgmentNotes', v_item.triage_fields_json ->> 'humanJudgmentNotes',
      'expectedArtifact', v_item.triage_fields_json ->> 'expectedArtifact'
    )
  );

  return v_item;
end;
$$;

create or replace function public.accelerator_promote_ea_work_item_to_runbook_candidate(
  p_work_item_id uuid,
  p_actor_email text,
  p_tenant_id text
)
returns public.accelerator_ea_work_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.accelerator_ea_work_items;
  v_candidate jsonb;
begin
  select *
    into v_item
    from public.accelerator_ea_work_items
    where id = p_work_item_id
      and tenant_id = p_tenant_id
    for update;

  if not found then
    raise exception 'EA work item not found';
  end if;
  if nullif(trim(v_item.requested_outcome), '') is null
    or jsonb_array_length(v_item.source_refs_json) = 0
    or jsonb_array_length(v_item.artifact_refs_json) = 0
    or nullif(trim(coalesce(v_item.triage_fields_json ->> 'humanJudgmentNotes', '')), '') is null
    or nullif(trim(coalesce(v_item.triage_fields_json ->> 'expectedArtifact', '')), '') is null
    or nullif(trim(coalesce(v_item.triage_fields_json ->> 'manualOutcomeNotes', '')), '') is null
  then
    raise exception 'EA work item cannot be promoted until source refs, requested outcome, human judgment notes, expected artifact, and manual outcome are captured';
  end if;

  v_candidate := coalesce(
    v_item.runbook_candidate_json,
    jsonb_build_object(
      'candidateId', 'runbook_candidate_' || replace(v_item.id::text, '-', ''),
      'sourceWorkItemId', v_item.id,
      'createdAt', now(),
      'promotionSurface', 'superadmin_inbox',
      'owner', coalesce(v_item.owner_email, v_item.created_by_email),
      'trigger', jsonb_build_object(
        'sourceKind', v_item.source_kind,
        'sourceRefsRequired', true
      ),
      'requiredInputs', jsonb_build_array('tenant_id', 'managed_object_id', 'source_refs'),
      'expectedOutputs', jsonb_build_array('artifact_refs', 'operator_decision', 'client_visible_status'),
      'humanJudgmentPoints', jsonb_build_array('priority', 'sensitivity', 'client_voice', 'ship_or_wait'),
      'draftSteps', jsonb_build_array(
        'Review inbound source and attached member context',
        'Extract requested outcome and missing inputs',
        'Produce expected artifact: ' || (v_item.triage_fields_json ->> 'expectedArtifact'),
        'Record operator judgment and shipped outcome',
        'Evaluate promotion to primitive function or Temporal workflow'
      ),
      'nextPromotionTarget', 'primitive_candidate'
    )
  );

  update public.accelerator_ea_work_items
    set
      status = 'promoted',
      automation_stage = 'runbook_candidate',
      repeatability_score = greatest(repeatability_score, 40),
      runbook_candidate_json = v_candidate
    where id = p_work_item_id
    returning * into v_item;

  insert into public.accelerator_ea_work_events (
    work_item_id,
    tenant_id,
    event_type,
    actor_email,
    notes,
    payload_json
  )
  values (
    v_item.id,
    v_item.tenant_id,
    'promoted_to_runbook_candidate',
    nullif(trim(coalesce(p_actor_email, '')), ''),
    'EA work item promoted to runbook candidate.',
    v_candidate
  );

  return v_item;
end;
$$;

create or replace function public.accelerator_record_ea_work_item_outcome(
  p_work_item_id uuid,
  p_actor_email text,
  p_tenant_id text,
  p_outcome_notes text,
  p_artifact_label text,
  p_artifact_url text default null
)
returns public.accelerator_ea_work_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.accelerator_ea_work_items;
  v_artifact jsonb;
begin
  if nullif(trim(p_outcome_notes), '') is null then
    raise exception 'outcome notes are required';
  end if;
  if nullif(trim(p_artifact_label), '') is null then
    raise exception 'artifact label is required';
  end if;

  select *
    into v_item
    from public.accelerator_ea_work_items
    where id = p_work_item_id
      and tenant_id = p_tenant_id
    for update;

  if not found then
    raise exception 'EA work item not found';
  end if;

  v_artifact := jsonb_build_object(
    'label', trim(p_artifact_label),
    'url', nullif(trim(coalesce(p_artifact_url, '')), ''),
    'outcomeNotes', trim(p_outcome_notes),
    'recordedAt', now(),
    'recordedBy', nullif(trim(coalesce(p_actor_email, '')), '')
  );

  update public.accelerator_ea_work_items
    set
      status = 'shipped',
      artifact_refs_json = artifact_refs_json || jsonb_build_array(v_artifact),
      triage_fields_json = triage_fields_json || jsonb_build_object(
        'manualOutcomeNotes', trim(p_outcome_notes),
        'latestArtifactLabel', trim(p_artifact_label),
        'latestArtifactUrl', nullif(trim(coalesce(p_artifact_url, '')), '')
      )
    where id = p_work_item_id
    returning * into v_item;

  insert into public.accelerator_ea_work_events (
    work_item_id,
    tenant_id,
    event_type,
    actor_email,
    notes,
    payload_json
  )
  values (
    v_item.id,
    v_item.tenant_id,
    'manual_outcome_recorded',
    nullif(trim(coalesce(p_actor_email, '')), ''),
    trim(p_outcome_notes),
    v_artifact
  );

  return v_item;
end;
$$;

create or replace function public.accelerator_generate_ea_work_item_runbook(
  p_work_item_id uuid,
  p_actor_email text,
  p_tenant_id text,
  p_owner_mode text default null
)
returns public.accelerator_ea_work_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.accelerator_ea_work_items;
  v_owner text;
  v_runbook jsonb;
begin
  select *
    into v_item
    from public.accelerator_ea_work_items
    where id = p_work_item_id
      and tenant_id = p_tenant_id
    for update;

  if not found then
    raise exception 'EA work item not found';
  end if;
  if nullif(trim(coalesce(v_item.triage_fields_json ->> 'manualOutcomeNotes', '')), '') is null
    or jsonb_array_length(v_item.artifact_refs_json) = 0
  then
    raise exception 'Runbook generation requires a recorded manual outcome and artifact evidence';
  end if;

  v_owner := coalesce(nullif(trim(coalesce(p_owner_mode, '')), ''), case
    when v_item.repeatability_score >= 70 then 'client_team'
    when v_item.priority in ('urgent', 'high') then 'coarray_team'
    else 'hybrid'
  end);

  v_runbook := jsonb_build_object(
    'runbookId', 'runbook_' || replace(v_item.id::text, '-', ''),
    'workflowName', v_item.title,
    'generatedAt', now(),
    'generatedBy', nullif(trim(coalesce(p_actor_email, '')), ''),
    'owner', v_owner,
    'stepByStepSop', jsonb_build_array(
      'Confirm tenant and member or managed-object scope before touching client-visible output.',
      'Review inbound source refs and source excerpt for the requested outcome.',
      'Apply human judgment notes: ' || coalesce(v_item.triage_fields_json ->> 'humanJudgmentNotes', 'none recorded'),
      'Gather required inputs and check whether anything is missing before drafting.',
      'Produce expected artifact: ' || coalesce(v_item.triage_fields_json ->> 'expectedArtifact', v_item.requested_outcome),
      'Route approval at each approval point before client-visible delivery.',
      'Record shipped outcome, artifact refs, failures, and next automation opportunity.'
    ),
    'requiredInputs', jsonb_build_array(
      'tenant_id',
      'managed_object_id or tenant-wide scope',
      'source_refs',
      'requested_outcome',
      'human_judgment_notes',
      'expected_artifact',
      'prior_manual_outcome'
    ),
    'approvalPoints', jsonb_build_array(
      'Scope and source-ref validation',
      'Sensitive judgment or client voice check',
      'Client-visible artifact approval',
      'Promotion to primitive or Temporal workflow'
    ),
    'toolsConnectorsNeeded', jsonb_build_array(
      'CoArray Superadmin Inbox',
      'Accelerator managed-object runtime',
      'Artifact store',
      'MCP output bus',
      'Temporal primitive worker when automated'
    ),
    'reusablePromptModule', jsonb_build_object(
      'moduleId', 'ea.' || replace(lower(v_item.title), ' ', '_') || '.runbook.v1',
      'prompt', 'Given tenant context, managed-object fields, source refs, human judgment notes, and expected artifact, produce the requested client-ready outcome. Preserve source refs and return artifact metadata plus approval flags.'
    ),
    'failureCases', jsonb_build_array(
      'Missing member or tenant scope',
      'Source refs do not support the requested outcome',
      'Human judgment notes conflict with requested artifact',
      'Approval point is skipped',
      'Connector or artifact writeback fails',
      'Client-facing output lacks provenance'
    ),
    'sourceWorkItemId', v_item.id
  );

  update public.accelerator_ea_work_items
    set
      automation_stage = 'manual_runbook',
      repeatability_score = greatest(repeatability_score, 60),
      runbook_artifact_json = v_runbook
    where id = p_work_item_id
    returning * into v_item;

  insert into public.accelerator_ea_work_events (
    work_item_id,
    tenant_id,
    event_type,
    actor_email,
    notes,
    payload_json
  )
  values (
    v_item.id,
    v_item.tenant_id,
    'runbook_generated',
    nullif(trim(coalesce(p_actor_email, '')), ''),
    'EA work item converted into a structured runbook artifact.',
    v_runbook
  );

  return v_item;
end;
$$;

create or replace function public.accelerator_generate_ea_work_item_handoff_plan(
  p_work_item_id uuid,
  p_actor_email text,
  p_tenant_id text,
  p_recommended_mode text default null
)
returns public.accelerator_ea_work_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.accelerator_ea_work_items;
  v_mode text;
  v_risk text;
  v_training_sessions integer;
  v_coverage integer;
  v_plan jsonb;
begin
  select *
    into v_item
    from public.accelerator_ea_work_items
    where id = p_work_item_id
      and tenant_id = p_tenant_id
    for update;

  if not found then
    raise exception 'EA work item not found';
  end if;
  if v_item.runbook_artifact_json is null then
    raise exception 'Handoff generation requires a generated runbook artifact';
  end if;

  v_mode := coalesce(nullif(trim(coalesce(p_recommended_mode, '')), ''), case
    when v_item.repeatability_score >= 75 then 'client_owned'
    when v_item.repeatability_score >= 55 then 'hybrid'
    else 'coarray_managed'
  end);
  v_risk := case
    when v_item.priority in ('urgent', 'high') then 'medium'
    when length(coalesce(v_item.triage_fields_json ->> 'humanJudgmentNotes', '')) > 140 then 'medium'
    else 'low'
  end;
  v_training_sessions := case
    when v_mode = 'client_owned' and v_risk = 'low' then 2
    when v_mode = 'coarray_managed' then 1
    else 3
  end;
  v_coverage := least(95, greatest(35, v_item.repeatability_score + case
    when v_item.runbook_artifact_json is not null then 18 else 0
  end + case
    when jsonb_array_length(v_item.artifact_refs_json) > 0 then 10 else 0
  end));

  v_plan := jsonb_build_object(
    'handoffPlanId', 'handoff_' || replace(v_item.id::text, '-', ''),
    'workflow', v_item.title,
    'generatedAt', now(),
    'generatedBy', nullif(trim(coalesce(p_actor_email, '')), ''),
    'recommendedMode', v_mode,
    'trainingRequiredSessions', v_training_sessions,
    'risk', v_risk,
    'automationCoverage', v_coverage,
    'remainingHumanJudgment', coalesce(v_item.triage_fields_json ->> 'humanJudgmentNotes', 'Operator prioritization and final client-visible approval'),
    'trainingChecklist', jsonb_build_array(
      'Walk through the SOP end to end with one real historical work item',
      'Explain required inputs, owner responsibilities, and approval points',
      'Run one sample execution with CoArray operator watching',
      'Run one sandbox execution by the client operator',
      'Review failure cases and escalation path'
    ),
    'clientFacingDocs', jsonb_build_array(
      jsonb_build_object('title', v_item.title || ' SOP', 'kind', 'runbook'),
      jsonb_build_object('title', 'Operator checklist', 'kind', 'checklist'),
      jsonb_build_object('title', 'Failure and escalation guide', 'kind', 'support_doc')
    ),
    'permissions', jsonb_build_array(
      'tenant:read',
      'managed_object:read',
      'source_refs:read',
      'artifact:create',
      'workflow:execute_sandbox'
    ),
    'sampleRuns', jsonb_build_array(
      jsonb_build_object(
        'label', 'Historical manual run',
        'sourceWorkItemId', v_item.id,
        'expectedArtifact', v_item.triage_fields_json ->> 'expectedArtifact'
      ),
      jsonb_build_object(
        'label', 'Sandbox replay',
        'sourceWorkItemId', v_item.id,
        'mode', 'sandbox'
      )
    ),
    'sandboxExercises', jsonb_build_array(
      'Recreate the manual outcome from the original source excerpt',
      'Identify missing source refs before drafting',
      'Escalate a sensitive judgment case',
      'Record artifact metadata after a sample run'
    ),
    'sourceRunbookId', v_item.runbook_artifact_json ->> 'runbookId'
  );

  update public.accelerator_ea_work_items
    set
      automation_stage = case when v_mode = 'client_owned' then 'client_trainable' else 'managed_service' end,
      repeatability_score = greatest(repeatability_score, v_coverage),
      handoff_plan_json = v_plan
    where id = p_work_item_id
    returning * into v_item;

  insert into public.accelerator_ea_work_events (
    work_item_id,
    tenant_id,
    event_type,
    actor_email,
    notes,
    payload_json
  )
  values (
    v_item.id,
    v_item.tenant_id,
    'handoff_plan_generated',
    nullif(trim(coalesce(p_actor_email, '')), ''),
    'Generated client training and handoff plan for runbook.',
    v_plan
  );

  return v_item;
end;
$$;

alter table public.accelerator_ea_work_items enable row level security;
alter table public.accelerator_ea_work_events enable row level security;

drop policy if exists accelerator_ea_work_items_platform_select on public.accelerator_ea_work_items;
create policy accelerator_ea_work_items_platform_select
  on public.accelerator_ea_work_items
  for select
  using (true);

drop policy if exists accelerator_ea_work_events_platform_select on public.accelerator_ea_work_events;
create policy accelerator_ea_work_events_platform_select
  on public.accelerator_ea_work_events
  for select
  using (true);
