-- ============================================================================
-- 073: Delete allowlisted orphan published engagements
-- ============================================================================
-- Removes the currently orphaned published engagements that were never backfilled
-- into portal_instances. This is intentionally allowlisted to avoid turning a
-- migration-gap cleanup into an open-ended delete.

DO $$
DECLARE
  deleted_count INTEGER := 0;
BEGIN
  WITH allowlisted_engagements(id) AS (
    VALUES
      ('33ef1b89-50c3-40cd-bc11-cc5104954967'::UUID),
      ('8e123c38-50ea-4ac2-a015-a84291afe10a'::UUID),
      ('cdabcc6e-dbf0-4ab0-8343-8fbf847414df'::UUID),
      ('81f764af-9b85-44f5-adb5-aa369bcdf478'::UUID),
      ('3b771162-23cf-4d94-90be-5211bcd493c7'::UUID),
      ('33a14dca-af66-4f67-af34-b9477a596d28'::UUID),
      ('0662e86d-9da1-48b9-8018-83fe7bdecec7'::UUID),
      ('b78fe43d-180b-4a8e-aa2d-4bee388ecb5b'::UUID),
      ('3e79381b-cb93-481b-b80a-37dd961d18fc'::UUID),
      ('62014a51-5f60-46fb-9503-f9c7c06efb26'::UUID),
      ('94c3957a-5a87-49ac-9676-d45e74d6f667'::UUID)
  ),
  deleted AS (
    DELETE FROM public.engagements AS engagement
    USING allowlisted_engagements AS allowlisted
    WHERE engagement.id = allowlisted.id
      AND engagement.portal_state ->> 'publishedAt' IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.portal_instances AS portal_instance
        WHERE portal_instance.engagement_id = engagement.id
          AND portal_instance.status = 'published'
      )
    RETURNING engagement.id
  )
  SELECT COUNT(*) INTO deleted_count
  FROM deleted;

  RAISE NOTICE 'Deleted % allowlisted orphan published engagements', deleted_count;
END;
$$;
