CREATE TABLE IF NOT EXISTS public.accelerator_widget_set_registry (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  layout_id TEXT NOT NULL,
  widgets JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT accelerator_widget_set_registry_key_not_blank
    CHECK (length(trim(key)) > 0),
  CONSTRAINT accelerator_widget_set_registry_name_not_blank
    CHECK (length(trim(name)) > 0),
  CONSTRAINT accelerator_widget_set_registry_layout_id_not_blank
    CHECK (length(trim(layout_id)) > 0),
  CONSTRAINT accelerator_widget_set_registry_widgets_shape
    CHECK (
      jsonb_typeof(widgets) = 'array'
      AND jsonb_array_length(widgets) > 0
    )
);

CREATE INDEX IF NOT EXISTS idx_accelerator_widget_set_registry_active
  ON public.accelerator_widget_set_registry(is_active, key);

ALTER TABLE public.accelerator_widget_set_registry ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Accelerator widget set registry readable"
  ON public.accelerator_widget_set_registry;
CREATE POLICY "Accelerator widget set registry readable"
  ON public.accelerator_widget_set_registry
  FOR SELECT
  USING (true);

WITH shared_founder_networking_widgets AS (
  SELECT $$[
    {"widget_id":"founder_identity","slot":"hero","order":1,"is_required":true,"default_visibility":"visible"},
    {"widget_id":"metric_strip","slot":"metrics","order":2,"is_required":true,"default_visibility":"visible"},
    {"widget_id":"founder_snapshot","slot":"main_left","order":3,"is_required":true,"default_visibility":"visible"},
    {"widget_id":"venture_summary","slot":"main_right","order":4,"is_required":true,"default_visibility":"visible"},
    {"widget_id":"program_goals","slot":"main_right","order":5,"is_required":true,"default_visibility":"visible"},
    {"widget_id":"open_to","slot":"network","order":6,"is_required":true,"default_visibility":"visible"},
    {"widget_id":"latest_activity","slot":"main_left","order":7,"is_required":false,"default_visibility":"visible"},
    {"widget_id":"contact","slot":"footer","order":8,"is_required":false,"default_visibility":"visible"},
    {"widget_id":"venture_website","slot":"main_left","order":9,"is_required":false,"default_visibility":"hidden"},
    {"widget_id":"documents","slot":"main_right","order":10,"is_required":false,"default_visibility":"hidden"},
    {"widget_id":"intro_video","slot":"main_right","order":11,"is_required":false,"default_visibility":"hidden"}
  ]$$::JSONB AS widgets
),
immigration_workspace_v2_widgets AS (
  SELECT $$[
    {"widget_id":"consultant_note","slot":"canvas","order":1,"is_required":true,"default_visibility":"visible","column_span":6},
    {"widget_id":"case_summary","slot":"canvas","order":2,"is_required":true,"default_visibility":"visible","column_span":4},
    {"widget_id":"action_items","slot":"canvas","order":3,"is_required":true,"default_visibility":"visible","column_span":2},
    {"widget_id":"stage_overview","slot":"canvas","order":4,"is_required":true,"default_visibility":"visible","column_span":3},
    {"widget_id":"document_list","slot":"canvas","order":5,"is_required":true,"default_visibility":"visible","column_span":3},
    {"widget_id":"glance_metrics","slot":"canvas","order":6,"is_required":true,"default_visibility":"visible","column_span":2},
    {"widget_id":"appointment_scheduler","slot":"canvas","order":7,"is_required":false,"default_visibility":"visible","column_span":2},
    {"widget_id":"family_checklist","slot":"canvas","order":8,"is_required":true,"default_visibility":"visible","column_span":2},
    {"widget_id":"activity_feed","slot":"canvas","order":9,"is_required":false,"default_visibility":"hidden","column_span":3},
    {"widget_id":"journey_timeline","slot":"canvas","order":10,"is_required":false,"default_visibility":"hidden","column_span":6}
  ]$$::JSONB AS widgets
)
INSERT INTO public.accelerator_widget_set_registry (
  key,
  name,
  layout_id,
  widgets,
  is_active
)
VALUES
  (
    'accelerator_portfolio_editorial_v1',
    'Accelerator Portfolio Editorial V1',
    'accelerator_portfolio_editorial_v1',
    (SELECT widgets FROM shared_founder_networking_widgets),
    true
  ),
  (
    'immigration_workspace_portfolio_v1',
    'Immigration Workspace Portfolio V1',
    'immigration_workspace_portfolio_v1',
    (SELECT widgets FROM shared_founder_networking_widgets),
    true
  ),
  (
    'immigration_workspace_matter_v2',
    'Immigration Workspace Matter V2',
    'immigration_workspace_matter_v2',
    (SELECT widgets FROM immigration_workspace_v2_widgets),
    true
  ),
  (
    'accelerator_portfolio_v1',
    'Accelerator Portfolio V1',
    'accelerator_portfolio_v1',
    (SELECT widgets FROM shared_founder_networking_widgets),
    true
  )
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  layout_id = EXCLUDED.layout_id,
  widgets = EXCLUDED.widgets,
  is_active = EXCLUDED.is_active,
  updated_at = now();
