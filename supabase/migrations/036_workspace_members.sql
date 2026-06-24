CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'owner'
    CHECK (role IN ('owner', 'editor', 'viewer')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_owner_id, user_id)
);

ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workspace_members_select_access ON workspace_members;
CREATE POLICY workspace_members_select_access ON workspace_members
  FOR SELECT USING (
    workspace_owner_id = auth.uid()
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS workspace_members_insert_owner_only ON workspace_members;
CREATE POLICY workspace_members_insert_owner_only ON workspace_members
  FOR INSERT WITH CHECK (
    workspace_owner_id = auth.uid()
  );

DROP POLICY IF EXISTS workspace_members_update_owner_only ON workspace_members;
CREATE POLICY workspace_members_update_owner_only ON workspace_members
  FOR UPDATE USING (
    workspace_owner_id = auth.uid()
  )
  WITH CHECK (
    workspace_owner_id = auth.uid()
  );

DROP POLICY IF EXISTS workspace_members_delete_owner_only ON workspace_members;
CREATE POLICY workspace_members_delete_owner_only ON workspace_members
  FOR DELETE USING (
    workspace_owner_id = auth.uid()
  );

DROP TRIGGER IF EXISTS update_workspace_members_updated_at ON workspace_members;
CREATE TRIGGER update_workspace_members_updated_at
  BEFORE UPDATE ON workspace_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
