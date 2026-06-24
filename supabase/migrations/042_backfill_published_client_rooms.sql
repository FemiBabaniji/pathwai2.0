WITH published_room_snapshots AS (
  SELECT
    e.id AS engagement_id,
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'engagementId', r.engagement_id,
          'key', r.key,
          'label', r.label,
          'type', r.room_type,
          'visibility', r.visibility,
          'prompt', r.prompt,
          'required', r.required,
          'orderIndex', r.order_index,
          'createdAt', r.created_at,
          'updatedAt', r.updated_at,
          'blocks',
          COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', b.id,
                'roomId', b.room_id,
                'blockType', b.block_type,
                'content', b.content,
                'storagePath', b.storage_path,
                'caption', b.caption,
                'metadata', COALESCE(b.metadata, '{}'::jsonb),
                'orderIndex', b.order_index,
                'createdBy', b.created_by,
                'createdAt', b.created_at,
                'updatedAt', b.updated_at
              )
              ORDER BY b.order_index ASC
            )
            FROM public.engagement_blocks b
            WHERE b.room_id = r.id
              AND b.archived_at IS NULL
          ), '[]'::jsonb)
        )
        ORDER BY r.order_index ASC
      ),
      '[]'::jsonb
    ) AS published_client_rooms
  FROM public.engagements e
  LEFT JOIN public.engagement_rooms r
    ON r.engagement_id = e.id
   AND r.visibility IN ('client_view', 'client_edit')
  WHERE e.portal_state IS NOT NULL
    AND (e.portal_state->>'publishedAt') IS NOT NULL
  GROUP BY e.id
)
UPDATE public.engagements e
SET portal_state = COALESCE(e.portal_state, '{}'::jsonb)
  || jsonb_build_object('publishedClientRooms', snapshots.published_client_rooms)
FROM published_room_snapshots snapshots
WHERE e.id = snapshots.engagement_id
  AND (
    e.portal_state->'publishedClientRooms' IS NULL
    OR jsonb_typeof(e.portal_state->'publishedClientRooms') <> 'array'
  );
