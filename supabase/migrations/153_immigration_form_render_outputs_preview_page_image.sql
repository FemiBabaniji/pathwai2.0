ALTER TABLE public.immigration_form_render_outputs
  DROP CONSTRAINT IF EXISTS immigration_form_render_outputs_output_type_check;

ALTER TABLE public.immigration_form_render_outputs
  ADD CONSTRAINT immigration_form_render_outputs_output_type_check
  CHECK (
    output_type IN (
      'pdf',
      'pdf_preview',
      'preview_page_image',
      'manifest',
      'field_write_preview',
      'zip',
      'warning_report',
      'xfa_dataset_preview',
      'form_fill_manifest',
      'validation_results'
    )
  );
