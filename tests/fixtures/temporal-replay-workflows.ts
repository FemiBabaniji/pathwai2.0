export async function acceleratorReplayFixtureWorkflow(input: { value: string }) {
  return {
    schema: "accelerator.temporal.replay_fixture_result",
    value: input.value,
  };
}
