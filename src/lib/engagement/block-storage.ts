import type { SupabaseClient } from "@supabase/supabase-js";
import type { BlockAsset } from "@/lib/engagement/block-doc";

export async function syncBlockAssets(
  supabase: SupabaseClient,
  blockId: string,
  assets: BlockAsset[],
) {
  const { error: deleteError } = await supabase
    .from("engagement_block_assets")
    .delete()
    .eq("block_id", blockId);

  if (deleteError) {
    throw deleteError;
  }

  if (assets.length === 0) return;

  const { error: insertError } = await supabase
    .from("engagement_block_assets")
    .insert(
      assets.map((asset, index) => ({
        id: asset.id,
        block_id: blockId,
        asset_type: asset.assetType,
        label: asset.label,
        url: asset.url ?? null,
        storage_path: asset.storagePath ?? null,
        mime_type: asset.mimeType ?? null,
        file_name: asset.fileName ?? null,
        file_size: asset.fileSize ?? null,
        metadata: asset.metadata ?? {},
        order_index: index,
      })),
    );

  if (insertError) {
    throw insertError;
  }
}
