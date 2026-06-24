"use client";

import { Suspense, type FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MessageSquareShare } from "lucide-react";
import { SplashLoader } from "@/components/accelerator/loading";
import {
  PortalSelect,
  PortalSelectContent,
  PortalSelectItem,
  PortalSelectTrigger,
  PortalSelectValue,
} from "@/components/portal-system/PortalDropdownPrimitives";
import type {
  AssignedMentorPortalMentor,
  AssignedMentorPortalRequest,
} from "@/lib/accelerator/mentors/portal-requests";
import { buildTenantPortalApiPath, buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";

type AcceleratorPortalRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

type MentorsPayload = {
  assignedMentors: AssignedMentorPortalMentor[];
  requests: AssignedMentorPortalRequest[];
};

function formatTimestamp(value: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function AssignedMentorsPageContent({
  slug,
  runtimeFamily,
}: {
  slug: string;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const invite = searchParams.get("invite");
  const apiUrl = useMemo(() => buildTenantPortalApiPath({
    slug,
    runtimeFamily,
    token,
    invite,
    suffix: "mentors",
  }), [invite, runtimeFamily, slug, token]);
  const backHref = useMemo(() => buildTenantPortalPath({
    slug,
    runtimeFamily,
    token,
    invite,
  }), [invite, runtimeFamily, slug, token]);
  const [payload, setPayload] = useState<MentorsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMentorId, setSelectedMentorId] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    prefetchInternalRouteOnce({
      href: backHref,
      router,
    });
  }, [backHref, router]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(apiUrl, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const nextPayload = await response.json().catch(() => null) as
          | ({ error?: string } & Partial<MentorsPayload>)
          | null;

        if (!response.ok) {
          throw new Error(nextPayload?.error || "Failed to load assigned mentors.");
        }

        if (cancelled) return;
        const normalizedPayload = {
          assignedMentors: nextPayload?.assignedMentors ?? [],
          requests: nextPayload?.requests ?? [],
        };
        setPayload(normalizedPayload);
        setSelectedMentorId((current) => current || normalizedPayload.assignedMentors[0]?.mentorId || "");
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Failed to load assigned mentors.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  const selectedMentor = payload?.assignedMentors.find((mentor) => mentor.mentorId === selectedMentorId) ?? null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMentorId || saving) return;

    setSaving(true);
    setStatusMessage(null);
    setError(null);

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          mentorId: selectedMentorId,
          topic,
          message,
          token,
          invite,
        }),
      });
      const nextPayload = await response.json().catch(() => null) as
        | { error?: string; request?: AssignedMentorPortalRequest }
        | null;

      if (!response.ok || !nextPayload?.request) {
        throw new Error(nextPayload?.error || "Failed to submit mentor request.");
      }

      setPayload((current) => ({
        assignedMentors: current?.assignedMentors ?? [],
        requests: [nextPayload.request!, ...(current?.requests ?? [])],
      }));
      setTopic("");
      setMessage("");
      setStatusMessage(`Request sent to ${nextPayload.request.mentorName}.`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Failed to submit mentor request.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SplashLoader
        className="min-h-screen"
        title="Assigned mentors"
        words={[
          "Loading assigned mentors...",
          "Syncing mentor availability...",
          "Almost ready...",
        ]}
      />
    );
  }

  if (error && !payload) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] px-4 py-8 text-[#1B1B18] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-[28px] border border-[#E4E1D9] bg-white p-6 shadow-[0_28px_70px_rgba(24,23,20,0.08)] sm:p-8">
          <button
            type="button"
            onClick={() => router.push(backHref)}
            className="inline-flex items-center gap-2 rounded-full border border-[#E5E2DA] bg-[#FCFCFA] px-4 py-2 text-sm font-medium text-[#35322B] transition hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to portal
          </button>
          <div className="mt-6 rounded-[24px] border border-[#F0D8D2] bg-[#FFF8F6] p-5">
            <div className="text-sm font-semibold uppercase tracking-[0.16em] text-[#9B4C3F]">
              Access needed
            </div>
            <h1 className="mt-3 text-[28px] font-semibold tracking-[-0.04em] text-[#1B1B18]">
              Assigned mentors are only available to the founder account.
            </h1>
            <p className="mt-3 max-w-[52ch] text-[15px] leading-7 text-[#5D574D]">
              {error}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] px-4 py-6 text-[#1B1B18] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="inline-flex items-center gap-2 rounded-full border border-[#E5E2DA] bg-white px-4 py-2 text-sm font-medium text-[#35322B] shadow-[0_10px_24px_rgba(24,23,20,0.06)] transition hover:bg-[#FCFCFA]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to portal
        </button>

        <div className="mt-5 overflow-hidden rounded-[32px] border border-[#E4E1D9] bg-white shadow-[0_32px_80px_rgba(24,23,20,0.08)]">
          <div className="border-b border-[#ECE8DE] bg-[linear-gradient(135deg,#FCFCFA_0%,#F4EFE4_52%,#F8F4EE_100%)] px-6 py-8 sm:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DED8CA] bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B6257]">
              <MessageSquareShare className="h-4 w-4" />
              Founder support
            </div>
            <h1 className="mt-4 text-[32px] font-semibold tracking-[-0.05em] text-[#171714] sm:text-[38px]">
              Assigned mentors
            </h1>
            <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-[#5D574D]">
              Review the mentors assigned to your portal, choose one from the dropdown, and send a focused support request without leaving the workspace.
            </p>
          </div>

          <div className="grid gap-0 lg:grid-cols-[minmax(0,1.1fr)_420px]">
            <section className="border-b border-[#ECE8DE] px-6 py-6 lg:border-b-0 lg:border-r lg:px-8">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C8477]">
                    Assigned now
                  </div>
                  <div className="mt-1 text-[24px] font-semibold tracking-[-0.04em] text-[#171714]">
                    {payload?.assignedMentors.length ?? 0} mentor{payload?.assignedMentors.length === 1 ? "" : "s"}
                  </div>
                </div>
              </div>

              {payload?.assignedMentors.length ? (
                <div className="mt-5 grid gap-4">
                  {payload.assignedMentors.map((mentor) => (
                    <article
                      key={mentor.mentorId}
                      className={`rounded-[24px] border px-5 py-5 transition ${
                        mentor.mentorId === selectedMentorId
                          ? "border-[#1B1B18] bg-[#FCFCFA] shadow-[0_18px_36px_rgba(24,23,20,0.07)]"
                          : "border-[#ECE8DE] bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[20px] font-semibold tracking-[-0.04em] text-[#171714]">
                            {mentor.name}
                          </div>
                          <div className="mt-1 text-sm leading-6 text-[#5D574D]">
                            {mentor.headline ?? "Assigned mentor"}
                          </div>
                        </div>
                        <span className="rounded-full bg-[#F2EEE5] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6257]">
                          {mentor.availability.replace(/_/g, " ")}
                        </span>
                      </div>

                      {mentor.notes ? (
                        <p className="mt-4 text-[14px] leading-7 text-[#4F4A43]">
                          {mentor.notes}
                        </p>
                      ) : null}

                      <div className="mt-5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedMentorId(mentor.mentorId)}
                          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                            mentor.mentorId === selectedMentorId
                              ? "bg-[#1B1B18] text-white"
                              : "border border-[#D9D4C8] bg-white text-[#3B382F] hover:bg-[#FCFCFA]"
                          }`}
                        >
                          {mentor.mentorId === selectedMentorId ? "Selected" : "Choose mentor"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-[24px] border border-dashed border-[#DDD7CB] bg-[#FCFCFA] px-5 py-6 text-sm leading-7 text-[#5D574D]">
                  No mentors are assigned to this portal yet. Ask the program team to add mentor coverage for this founder.
                </div>
              )}

              <div className="mt-8">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C8477]">
                  Recent requests
                </div>
                {payload?.requests.length ? (
                  <div className="mt-4 grid gap-3">
                    {payload.requests.map((request) => (
                      <div key={request.id} className="rounded-[20px] border border-[#ECE8DE] bg-[#FCFCFA] px-4 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-[#171714]">{request.mentorName}</div>
                            <div className="text-xs uppercase tracking-[0.16em] text-[#8C8477]">
                              {request.status.replace(/_/g, " ")}
                            </div>
                          </div>
                          <div className="text-xs text-[#8C8477]">{formatTimestamp(request.createdAt)}</div>
                        </div>
                        {request.topic ? (
                          <div className="mt-3 text-sm font-medium text-[#3B382F]">{request.topic}</div>
                        ) : null}
                        {request.message ? (
                          <p className="mt-2 text-sm leading-6 text-[#5D574D]">{request.message}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 rounded-[20px] border border-dashed border-[#DDD7CB] bg-white px-4 py-4 text-sm text-[#6B6257]">
                    No mentor requests yet.
                  </div>
                )}
              </div>
            </section>

            <aside className="bg-[#FCFCFA] px-6 py-6 sm:px-8">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C8477]">
                Send a request
              </div>
              <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[#171714]">
                Ask a mentor for focused support
              </h2>
              <p className="mt-3 text-[14px] leading-7 text-[#5D574D]">
                Share the topic, context, or introduction ask so the program team can route the request clearly.
              </p>

              <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
                <label className="grid gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C8477]">
                    Mentor
                  </span>
                  <PortalSelect
                    value={selectedMentorId || "__none__"}
                    onValueChange={(nextValue) => setSelectedMentorId(nextValue === "__none__" ? "" : nextValue)}
                  >
                    <PortalSelectTrigger aria-label="Choose a mentor" className="h-[44px] rounded-[16px] border-[#DAD4C7] px-4 text-sm">
                      <PortalSelectValue placeholder="Select a mentor" />
                    </PortalSelectTrigger>
                    <PortalSelectContent align="start" className="min-w-[240px]">
                      <PortalSelectItem value="__none__">Select a mentor</PortalSelectItem>
                      {(payload?.assignedMentors ?? []).map((mentor) => (
                        <PortalSelectItem key={mentor.mentorId} value={mentor.mentorId}>
                          {mentor.name}
                        </PortalSelectItem>
                      ))}
                    </PortalSelectContent>
                  </PortalSelect>
                </label>

                <label className="grid gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C8477]">
                    Topic
                  </span>
                  <input
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder={selectedMentor ? `What do you want help from ${selectedMentor.name} with?` : "What do you need help with?"}
                    className="rounded-[16px] border border-[#DAD4C7] bg-white px-4 py-3 text-sm text-[#1B1B18] outline-none transition focus:border-[#1B1B18]"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C8477]">
                    Message
                  </span>
                  <textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    rows={7}
                    placeholder="Share the context, urgency, or intro angle you want the mentor to react to."
                    className="rounded-[18px] border border-[#DAD4C7] bg-white px-4 py-3 text-sm leading-7 text-[#1B1B18] outline-none transition focus:border-[#1B1B18]"
                  />
                </label>

                {statusMessage ? (
                  <div className="rounded-[16px] border border-[#D9E6D2] bg-[#F5FAF2] px-4 py-3 text-sm text-[#2E5F38]">
                    {statusMessage}
                  </div>
                ) : null}

                {error ? (
                  <div className="rounded-[16px] border border-[#F0D8D2] bg-[#FFF8F6] px-4 py-3 text-sm text-[#9B4C3F]">
                    {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={!selectedMentorId || saving}
                  className="rounded-full bg-[#1B1B18] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2721] disabled:cursor-not-allowed disabled:bg-[#B7B1A5]"
                >
                  {saving ? "Sending request..." : "Send mentor request"}
                </button>
              </form>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FounderAssignedMentorsPageClient(props: {
  slug: string;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
}) {
  return (
    <Suspense fallback={null}>
      <AssignedMentorsPageContent {...props} />
    </Suspense>
  );
}
