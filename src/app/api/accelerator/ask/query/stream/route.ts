import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorAskSlugRequestRole } from "@/lib/accelerator/access";
import type { AskExecutionStep, AskStreamEvent, AskStreamStep } from "@/lib/accelerator/ask";
import { buildAskAnswer, buildAskAgenticAnswer, getAskThread, persistAskAnswer, resolveAskIntent } from "@/lib/accelerator/ask";
import { buildFreshness } from "@/lib/accelerator/ask/agent/shared";
import { resolveAcceleratorUserFieldScopes } from "@/lib/accelerator/field-scope-access";
import { loadOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/load";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function toStreamStep(step: AskExecutionStep | AskStreamStep): AskStreamStep {
  return {
    id: step.id,
    label: step.label,
    detail: step.detail ?? null,
    countLabel: step.countLabel ?? null,
    durationMs: "durationMs" in step ? step.durationMs ?? null : null,
    specialist: "specialist" in step ? step.specialist ?? null : null,
    toolName: "toolName" in step ? step.toolName ?? null : null,
  };
}

function encodeEvent(event: AskStreamEvent) {
  return `data: ${JSON.stringify(event)}\n\n`;
}

function buildAbortError() {
  return typeof DOMException === "function"
    ? new DOMException("Ask stream aborted.", "AbortError")
    : Object.assign(new Error("Ask stream aborted."), { name: "AbortError" });
}

function sleep(ms: number, signal?: AbortSignal) {
  if (signal?.aborted) {
    return Promise.reject(buildAbortError());
  }

  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", handleAbort);
      resolve();
    }, ms);

    function handleAbort() {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", handleAbort);
      reject(buildAbortError());
    }

    signal?.addEventListener("abort", handleAbort, { once: true });
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  const questionText = readString(body.questionText);
  const threadId = readString(body.threadId);
  if (!tenantSlug || !questionText) {
    return NextResponse.json({ error: "tenantSlug and questionText are required." }, { status: 400 });
  }

  const auth = await requireAcceleratorAskSlugRequestRole(request, tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  if (threadId) {
    const existingThread = await getAskThread({
      db,
      tenantId: auth.context.tenant.id,
      threadId,
    });
    if (!existingThread) {
      return NextResponse.json({ error: "Ask thread not found." }, { status: 404 });
    }
  }

  const encoder = new TextEncoder();
  let aborted = request.signal.aborted;
  let streamClosed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const markAborted = () => {
        aborted = true;
      };
      const cleanupAbortListener = () => {
        request.signal.removeEventListener("abort", markAborted);
      };
      request.signal.addEventListener("abort", markAborted, { once: true });

      const ensureActive = () => {
        if (aborted || request.signal.aborted) {
          throw buildAbortError();
        }
      };

      const write = (event: AskStreamEvent) => {
        if (aborted || streamClosed) return false;

        ensureActive();
        try {
          controller.enqueue(encoder.encode(encodeEvent(event)));
          return true;
        } catch {
          aborted = true;
          return false;
        }
      };

      void (async () => {
        const startedAt = Date.now();
        let streamedBlocks = false;
        let streamedSteps = false;
        let streamedActions = false;

        try {
          if (!write({
            type: "start",
            questionText,
            threadId,
          })) return;

          const productConfig = await loadAcceleratorTenantProductConfig({
            db,
            tenantId: auth.context.tenant.id,
          });
          const viewerScopes = await resolveAcceleratorUserFieldScopes({
            db,
            tenantId: auth.context.tenant.id,
            userId: auth.context.user.id,
            tenantRole: auth.context.tenantRole,
            productConfig,
            includeAllScopes: auth.context.isPlatformAdmin,
          });
          const snapshot = await loadOperatorWorkspaceSnapshot({
            db,
            tenantId: auth.context.tenant.id,
            founderProfileAuthority: "published_snapshot",
            tenantRole: auth.context.tenantRole,
            includeAllScopes: auth.context.isPlatformAdmin,
            viewer: {
              scopes: viewerScopes,
            },
          });
          ensureActive();
          const freshness = buildFreshness(snapshot.generatedAt);
          if (!write({
            type: "snapshot_loaded",
            founderCount: snapshot.founderDetails.length,
            freshnessLabel: freshness.label,
            generatedAt: snapshot.generatedAt,
            mentorCount: snapshot.mentors.length,
          })) return;

          const resolution = resolveAskIntent({
            queryText: questionText,
            snapshot,
          });

          const answer = resolution.routing === "deterministic"
            ? buildAskAnswer({
                snapshot,
                resolution,
              })
            : await buildAskAgenticAnswer({
              snapshot,
              resolution,
              signal: request.signal,
              callbacks: {
                  onStepStarted(step) {
                    ensureActive();
                    streamedSteps = true;
                    write({
                      type: "step_started",
                      step: toStreamStep(step),
                    });
                  },
                  onStepCompleted(step) {
                    ensureActive();
                    streamedSteps = true;
                    write({
                      type: "step_completed",
                      step: toStreamStep(step),
                    });
                  },
                  onAnswerBlock(block, index) {
                    ensureActive();
                    streamedBlocks = true;
                    write({
                      type: "answer_block",
                      block,
                      index,
                    });
                  },
                  onActions(actions) {
                    ensureActive();
                    streamedActions = true;
                    write({
                      type: "actions",
                      actions,
                    });
                  },
                },
              });
          ensureActive();

          if (resolution.routing === "deterministic" && !streamedSteps) {
            await sleep(700, request.signal);
            for (const step of answer.executionSteps) {
              if (!write({
                type: "step_started",
                step: toStreamStep(step),
              })) return;
              await sleep(180, request.signal);
              if (!write({
                type: "step_completed",
                step: toStreamStep(step),
              })) return;
              await sleep(120, request.signal);
            }
          } else if (!streamedSteps) {
            for (const step of answer.executionSteps) {
              if (!write({
                type: "step_completed",
                step: toStreamStep(step),
              })) return;
            }
          }

          ensureActive();
          if (!streamedBlocks) {
            answer.blocks.forEach((block, index) => {
              write({
                type: "answer_block",
                block,
                index,
              });
            });
          }

          answer.artifacts.forEach((artifact, index) => {
            write({
              type: "artifact",
              artifact,
              index,
            });
          });

          if (!streamedActions) {
            write({
              type: "actions",
              actions: answer.actions,
            });
          }

          ensureActive();
          const detail = await persistAskAnswer({
            db,
            tenantId: auth.context.tenant.id,
            userId: auth.context.user.id,
            questionText,
            threadId,
            answer,
            latencyMs: Math.max(1, Date.now() - startedAt),
          });

          if (!write({
            type: "complete",
            detail,
            latencyMs: Math.max(1, Date.now() - startedAt),
          })) return;
        } catch (error) {
          if (!(error instanceof Error && error.name === "AbortError")) {
            write({
              type: "error",
              message: error instanceof Error ? error.message : "Failed to answer Ask query.",
            });
          }
        } finally {
          cleanupAbortListener();
          if (!streamClosed) {
            streamClosed = true;
            try {
              controller.close();
            } catch {
              // The stream may already be closed if the client disconnected.
            }
          }
        }
      })();
    },
    cancel() {
      aborted = true;
      streamClosed = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream; charset=utf-8",
    },
  });
}
