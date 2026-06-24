import { ensureAcceleratorTemporalSearchAttributesRegistered } from "@/lib/accelerator/orchestration/temporal/search-attributes";

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

async function main() {
  const result = await ensureAcceleratorTemporalSearchAttributesRegistered();
  console.log(JSON.stringify(result, null, 2));
}
