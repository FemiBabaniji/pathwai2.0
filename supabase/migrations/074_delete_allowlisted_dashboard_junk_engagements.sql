-- ============================================================================
-- 074: Delete allowlisted dashboard junk engagements
-- ============================================================================
-- Removes the remaining obvious test/setup engagements still visible in the
-- dashboard after the orphaned published-engagement cleanup.

DO $$
DECLARE
  deleted_count INTEGER := 0;
BEGIN
  WITH allowlisted_engagements(id) AS (
    VALUES
      ('52d242a6-839f-4cc2-90c1-915cac86d5b6'::UUID),
      ('a0c00df0-0d32-4d77-9bf0-d8b0e4ef67bc'::UUID),
      ('c824ecb6-3fdd-480c-9d6d-65e95017f2a9'::UUID),
      ('610e0fd4-2ad5-4624-87d2-cfe33aa03662'::UUID),
      ('0de54923-adfc-42a1-bbb2-a756f3f0fb37'::UUID),
      ('bc60ffe5-b22f-46ca-85a9-4a755884e9c7'::UUID),
      ('80cfba30-64c5-4f69-82ac-5246e4aa47a3'::UUID),
      ('0e1e6108-a7f9-451c-8cf7-65f7e4591f26'::UUID),
      ('45bec0ac-8fec-4af9-b1c6-bcb5f38451f1'::UUID),
      ('06b798c8-9a8b-483a-b7a4-5b8db6980aa6'::UUID)
  ),
  deleted AS (
    DELETE FROM public.engagements AS engagement
    USING allowlisted_engagements AS allowlisted
    WHERE engagement.id = allowlisted.id
    RETURNING engagement.id
  )
  SELECT COUNT(*) INTO deleted_count
  FROM deleted;

  RAISE NOTICE 'Deleted % allowlisted dashboard junk engagements', deleted_count;
END;
$$;
