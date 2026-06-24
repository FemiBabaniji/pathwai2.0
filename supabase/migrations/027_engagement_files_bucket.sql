-- ============================================================================
-- 027: Engagement Files Storage Bucket and Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'engagement-files',
  'engagement-files',
  false,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS engagement_files_authenticated_insert ON storage.objects;
CREATE POLICY engagement_files_authenticated_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'engagement-files'
    AND name LIKE 'engagements/%'
  );

DROP POLICY IF EXISTS engagement_files_authenticated_select ON storage.objects;
CREATE POLICY engagement_files_authenticated_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'engagement-files'
    AND name LIKE 'engagements/%'
  );

DROP POLICY IF EXISTS engagement_files_authenticated_update ON storage.objects;
CREATE POLICY engagement_files_authenticated_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'engagement-files'
    AND name LIKE 'engagements/%'
  )
  WITH CHECK (
    bucket_id = 'engagement-files'
    AND name LIKE 'engagements/%'
  );

DROP POLICY IF EXISTS engagement_files_authenticated_delete ON storage.objects;
CREATE POLICY engagement_files_authenticated_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'engagement-files'
    AND name LIKE 'engagements/%'
  );
