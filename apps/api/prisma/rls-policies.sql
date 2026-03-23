-- ============================================================
-- Row Level Security Policies for NetSuite Client Portal
-- Apply after running Prisma migrations
-- ============================================================

-- Helper function to get current org id from session config
CREATE OR REPLACE FUNCTION current_org_id() RETURNS TEXT AS $$
  SELECT current_setting('app.organization_id', true);
$$ LANGUAGE sql STABLE;

-- Helper function to get current user id from session config
CREATE OR REPLACE FUNCTION current_app_user_id() RETURNS TEXT AS $$
  SELECT current_setting('app.user_id', true);
$$ LANGUAGE sql STABLE;

-- ============================================================
-- USERS TABLE
-- ============================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

-- Users can see themselves; internal users can see all non-deleted users
CREATE POLICY users_select ON users
  FOR SELECT
  USING (
    id = current_app_user_id()
    OR deleted_at IS NULL
  );

CREATE POLICY users_insert ON users
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY users_update ON users
  FOR UPDATE
  USING (id = current_app_user_id());

-- No hard deletes allowed on users (soft delete only)
CREATE POLICY users_delete ON users
  FOR DELETE
  USING (false);

-- ============================================================
-- ORGANIZATIONS TABLE
-- ============================================================
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;

CREATE POLICY organizations_select ON organizations
  FOR SELECT
  USING (
    deleted_at IS NULL
    AND (
      current_org_id() = ''
      OR id = current_org_id()
      OR EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = id
          AND om.user_id = current_app_user_id()
      )
    )
  );

CREATE POLICY organizations_insert ON organizations
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY organizations_update ON organizations
  FOR UPDATE
  USING (id = current_org_id());

CREATE POLICY organizations_delete ON organizations
  FOR DELETE
  USING (false);

-- ============================================================
-- ORGANIZATION_MEMBERS TABLE
-- ============================================================
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members FORCE ROW LEVEL SECURITY;

CREATE POLICY org_members_select ON organization_members
  FOR SELECT
  USING (
    organization_id = current_org_id()
    OR user_id = current_app_user_id()
  );

CREATE POLICY org_members_insert ON organization_members
  FOR INSERT
  WITH CHECK (organization_id = current_org_id());

CREATE POLICY org_members_update ON organization_members
  FOR UPDATE
  USING (organization_id = current_org_id());

CREATE POLICY org_members_delete ON organization_members
  FOR DELETE
  USING (organization_id = current_org_id());

-- ============================================================
-- TEAMS TABLE
-- ============================================================
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams FORCE ROW LEVEL SECURITY;

CREATE POLICY teams_select ON teams
  FOR SELECT
  USING (organization_id = current_org_id());

CREATE POLICY teams_insert ON teams
  FOR INSERT
  WITH CHECK (organization_id = current_org_id());

CREATE POLICY teams_update ON teams
  FOR UPDATE
  USING (organization_id = current_org_id());

CREATE POLICY teams_delete ON teams
  FOR DELETE
  USING (organization_id = current_org_id());

-- ============================================================
-- TEAM_MEMBERS TABLE
-- ============================================================
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members FORCE ROW LEVEL SECURITY;

CREATE POLICY team_members_select ON team_members
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teams t
      WHERE t.id = team_id
        AND t.organization_id = current_org_id()
    )
  );

CREATE POLICY team_members_insert ON team_members
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teams t
      WHERE t.id = team_id
        AND t.organization_id = current_org_id()
    )
  );

CREATE POLICY team_members_update ON team_members
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM teams t
      WHERE t.id = team_id
        AND t.organization_id = current_org_id()
    )
  );

CREATE POLICY team_members_delete ON team_members
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM teams t
      WHERE t.id = team_id
        AND t.organization_id = current_org_id()
    )
  );

-- ============================================================
-- PROJECTS TABLE
-- ============================================================
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;

CREATE POLICY projects_select ON projects
  FOR SELECT
  USING (
    organization_id = current_org_id()
    AND deleted_at IS NULL
  );

CREATE POLICY projects_insert ON projects
  FOR INSERT
  WITH CHECK (organization_id = current_org_id());

CREATE POLICY projects_update ON projects
  FOR UPDATE
  USING (organization_id = current_org_id() AND deleted_at IS NULL);

CREATE POLICY projects_delete ON projects
  FOR DELETE
  USING (false);

-- ============================================================
-- PROJECT_MEMBERS TABLE
-- ============================================================
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members FORCE ROW LEVEL SECURITY;

CREATE POLICY project_members_select ON project_members
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
        AND p.deleted_at IS NULL
    )
  );

CREATE POLICY project_members_insert ON project_members
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
    )
  );

CREATE POLICY project_members_update ON project_members
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
    )
  );

CREATE POLICY project_members_delete ON project_members
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
    )
  );

-- ============================================================
-- PHASES TABLE
-- ============================================================
ALTER TABLE phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases FORCE ROW LEVEL SECURITY;

CREATE POLICY phases_select ON phases
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
        AND p.deleted_at IS NULL
    )
  );

CREATE POLICY phases_insert ON phases
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
    )
  );

CREATE POLICY phases_update ON phases
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
    )
  );

CREATE POLICY phases_delete ON phases
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id
        AND p.organization_id = current_org_id()
    )
  );

-- ============================================================
-- MILESTONES TABLE
-- ============================================================
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones FORCE ROW LEVEL SECURITY;

CREATE POLICY milestones_select ON milestones
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM phases ph
      JOIN projects p ON p.id = ph.project_id
      WHERE ph.id = phase_id
        AND p.organization_id = current_org_id()
        AND p.deleted_at IS NULL
    )
  );

CREATE POLICY milestones_insert ON milestones
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM phases ph
      JOIN projects p ON p.id = ph.project_id
      WHERE ph.id = phase_id
        AND p.organization_id = current_org_id()
    )
  );

CREATE POLICY milestones_update ON milestones
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM phases ph
      JOIN projects p ON p.id = ph.project_id
      WHERE ph.id = phase_id
        AND p.organization_id = current_org_id()
    )
  );

CREATE POLICY milestones_delete ON milestones
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM phases ph
      JOIN projects p ON p.id = ph.project_id
      WHERE ph.id = phase_id
        AND p.organization_id = current_org_id()
    )
  );

-- ============================================================
-- TASKS TABLE
-- ============================================================
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks FORCE ROW LEVEL SECURITY;

CREATE POLICY tasks_select ON tasks
  FOR SELECT
  USING (
    organization_id = current_org_id()
    AND deleted_at IS NULL
  );

CREATE POLICY tasks_insert ON tasks
  FOR INSERT
  WITH CHECK (organization_id = current_org_id());

CREATE POLICY tasks_update ON tasks
  FOR UPDATE
  USING (organization_id = current_org_id() AND deleted_at IS NULL);

-- No hard deletes (soft delete via deleted_at)
CREATE POLICY tasks_delete ON tasks
  FOR DELETE
  USING (false);

-- ============================================================
-- COMMENTS TABLE
-- ============================================================
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments FORCE ROW LEVEL SECURITY;

CREATE POLICY comments_select ON comments
  FOR SELECT
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM tasks t
      WHERE t.id = task_id
        AND t.organization_id = current_org_id()
        AND t.deleted_at IS NULL
    )
  );

CREATE POLICY comments_insert ON comments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM tasks t
      WHERE t.id = task_id
        AND t.organization_id = current_org_id()
    )
  );

CREATE POLICY comments_update ON comments
  FOR UPDATE
  USING (
    user_id = current_app_user_id()
    AND deleted_at IS NULL
  );

-- No hard deletes (soft delete via deleted_at)
CREATE POLICY comments_delete ON comments
  FOR DELETE
  USING (false);

-- ============================================================
-- ATTACHMENTS TABLE
-- ============================================================
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments FORCE ROW LEVEL SECURITY;

CREATE POLICY attachments_select ON attachments
  FOR SELECT
  USING (
    deleted_at IS NULL
    AND (
      (task_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM tasks t
        WHERE t.id = task_id
          AND t.organization_id = current_org_id()
          AND t.deleted_at IS NULL
      ))
      OR
      (document_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM documents d
        WHERE d.id = document_id
          AND d.organization_id = current_org_id()
          AND d.deleted_at IS NULL
      ))
    )
  );

CREATE POLICY attachments_insert ON attachments
  FOR INSERT
  WITH CHECK (
    (task_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM tasks t
      WHERE t.id = task_id
        AND t.organization_id = current_org_id()
    ))
    OR
    (document_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM documents d
      WHERE d.id = document_id
        AND d.organization_id = current_org_id()
    ))
  );

CREATE POLICY attachments_update ON attachments
  FOR UPDATE
  USING (
    uploaded_by_id = current_app_user_id()
    AND deleted_at IS NULL
  );

CREATE POLICY attachments_delete ON attachments
  FOR DELETE
  USING (false);

-- ============================================================
-- DOCUMENTS TABLE
-- ============================================================
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents FORCE ROW LEVEL SECURITY;

CREATE POLICY documents_select ON documents
  FOR SELECT
  USING (
    organization_id = current_org_id()
    AND deleted_at IS NULL
  );

CREATE POLICY documents_insert ON documents
  FOR INSERT
  WITH CHECK (organization_id = current_org_id());

CREATE POLICY documents_update ON documents
  FOR UPDATE
  USING (organization_id = current_org_id() AND deleted_at IS NULL);

CREATE POLICY documents_delete ON documents
  FOR DELETE
  USING (false);

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;

CREATE POLICY notifications_select ON notifications
  FOR SELECT
  USING (user_id = current_app_user_id());

CREATE POLICY notifications_insert ON notifications
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY notifications_update ON notifications
  FOR UPDATE
  USING (user_id = current_app_user_id());

CREATE POLICY notifications_delete ON notifications
  FOR DELETE
  USING (false);

-- ============================================================
-- AUDIT_LOGS TABLE (immutable — no update/delete)
-- ============================================================
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_select ON audit_logs
  FOR SELECT
  USING (organization_id = current_org_id());

CREATE POLICY audit_logs_insert ON audit_logs
  FOR INSERT
  WITH CHECK (true);

-- Audit logs are immutable
CREATE POLICY audit_logs_update ON audit_logs
  FOR UPDATE
  USING (false);

CREATE POLICY audit_logs_delete ON audit_logs
  FOR DELETE
  USING (false);

-- ============================================================
-- INVITATION_TOKENS TABLE
-- ============================================================
ALTER TABLE invitation_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitation_tokens FORCE ROW LEVEL SECURITY;

CREATE POLICY invitation_tokens_select ON invitation_tokens
  FOR SELECT
  USING (organization_id = current_org_id());

CREATE POLICY invitation_tokens_insert ON invitation_tokens
  FOR INSERT
  WITH CHECK (organization_id = current_org_id());

CREATE POLICY invitation_tokens_update ON invitation_tokens
  FOR UPDATE
  USING (organization_id = current_org_id());

CREATE POLICY invitation_tokens_delete ON invitation_tokens
  FOR DELETE
  USING (false);

-- ============================================================
-- REFRESH_TOKENS TABLE
-- ============================================================
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens FORCE ROW LEVEL SECURITY;

CREATE POLICY refresh_tokens_select ON refresh_tokens
  FOR SELECT
  USING (user_id = current_app_user_id());

CREATE POLICY refresh_tokens_insert ON refresh_tokens
  FOR INSERT
  WITH CHECK (user_id = current_app_user_id());

CREATE POLICY refresh_tokens_update ON refresh_tokens
  FOR UPDATE
  USING (user_id = current_app_user_id());

CREATE POLICY refresh_tokens_delete ON refresh_tokens
  FOR DELETE
  USING (user_id = current_app_user_id());
