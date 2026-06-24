export function buildRequestsFramePatchScript(defaultDescription: string) {
  return `
    (function () {
      if (!window.__requestsBridgePatched) {
        const __defaultDescription = ${JSON.stringify(defaultDescription)};

        window.__applyRequestStats = function (stats) {
          if (!stats) return;
          if ($("stat-active-ct")) $("stat-active-ct").textContent = String(stats.activeCount ?? 0);
          if ($("stat-active-meta")) $("stat-active-meta").textContent = stats.activeMeta || "No live requests";
          if ($("stat-awaiting-ct")) $("stat-awaiting-ct").textContent = String(stats.awaitingCount ?? 0);
          if ($("stat-awaiting-meta")) $("stat-awaiting-meta").textContent = stats.awaitingMeta || "No active cycles";
          if ($("stat-rate-ct")) $("stat-rate-ct").textContent = stats.averageRate || "—";
          if ($("stat-rate-meta")) $("stat-rate-meta").textContent = stats.averageRateMeta || "No cycle data yet";
          if ($("stat-next-send-date")) $("stat-next-send-date").textContent = stats.nextSendDate || "—";
          if ($("stat-next-send-meta")) $("stat-next-send-meta").textContent = stats.nextSendMeta || "No next send scheduled";
          if ($("tab-all")) $("tab-all").textContent = String(stats.filterCounts?.all ?? 0);
          if ($("tab-live")) $("tab-live").textContent = String(stats.filterCounts?.live ?? 0);
          if ($("tab-draft")) $("tab-draft").textContent = String(stats.filterCounts?.draft ?? 0);
          if ($("tab-paused")) $("tab-paused").textContent = String(stats.filterCounts?.paused ?? 0);
          if ($("tab-closed")) $("tab-closed").textContent = String(stats.filterCounts?.closed ?? 0);
        };

        function __setRequestStatusPill(status) {
          const pill = $("status-pill");
          if (!pill) return;
          if (status === "live") {
            pill.innerHTML = '<span class="dot" style="background: var(--ok);"></span>Live';
            pill.style.background = "var(--ok-soft)";
            pill.style.color = "var(--ok)";
            pill.style.borderColor = "rgba(31,122,77,0.18)";
            return;
          }
          pill.innerHTML = '<span class="dot"></span>Draft';
          pill.style.background = "";
          pill.style.color = "";
          pill.style.borderColor = "";
        }

        function __hydrateBuilder(detail) {
          if (!detail) return;

          resetBuilder();
          window.__editingRequestId = detail.id;

          document.querySelectorAll("#type-modal .modal-opt").forEach((option) => {
            option.classList.toggle(
              "selected",
              detail.requestType === "one_time"
                ? option.dataset.type === "onetime"
                : option.dataset.type === "recurring",
            );
          });

          const title = detail.title || "Untitled request";
          const description = detail.description || __defaultDescription;

          $("req-name").value = title;
          $("crumb-title").textContent = title;
          $("preview-name").textContent = title;
          const previewDescription = document.querySelector(".preview-pane-desc");
          if (previewDescription) previewDescription.textContent = description;

          document.querySelectorAll(".freq-card").forEach((card) => {
            card.classList.toggle("selected", card.dataset.freq === detail.cadence);
          });
          $("repeat-every").value = String(detail.repeatEvery || 1);
          $("repeat-unit").value = detail.repeatUnit || "months";
          $("due-day").value = String(detail.dueDay || 1);
          $("send-time").value = detail.sendTime || "09:00";

          const weekdayButtons = document.querySelectorAll(".seg-control button");
          weekdayButtons.forEach((button, index) => {
            button.classList.toggle("active", detail.weekdaysOnly ? index === 0 : index === 1);
          });

          document.querySelectorAll(".contact-opt").forEach((option) => {
            option.classList.toggle("selected", option.dataset.contact === detail.contactTarget);
          });

          const toggles = document.querySelectorAll("#page-1 .toggle-row .switch");
          if (toggles[0]) toggles[0].classList.toggle("on", !!detail.automationFlags.operatorPreflightReminder);
          if (toggles[1]) toggles[1].classList.toggle("on", !!detail.automationFlags.deliverabilityAlerts);
          if (toggles[2]) toggles[2].classList.toggle("on", !!detail.automationFlags.aiResponseSummary);

          SELECTED = new Set(detail.targetPortalIds || []);
          REMINDERS.splice(0, REMINDERS.length, ...(detail.reminders || []).map((reminder) => ({
            id: reminder.id,
            label: reminder.label,
            subject: reminder.subject || "",
            body: reminder.body || "",
            enabled: !!reminder.enabled,
          })));
          BLOCKS.splice(0, BLOCKS.length, ...(detail.blocks || []).map((block) => ({
            id: block.id,
            type: block.type,
            q: block.q,
            help: block.help || "",
            required: !!block.required,
            field: block.field || null,
            options: Array.isArray(block.options)
              ? block.options.map((option) => ({
                  id: option.id,
                  label: option.label,
                }))
              : [],
            metadata: block.metadata || null,
          })));

          renderCompanies($("company-search")?.value || "");
          updatePickerSummary();
          renderRemindersAndPreview();
          renderBlocks();
          updateSummary();
          __setRequestStatusPill(detail.status);
          gotoStep(1);
          $("builder-overlay").classList.add("show");
        }

        function __collectBuilderState() {
          const requestTypeButton = document.querySelector("#type-modal .modal-opt.selected");
          const launchButton = document.querySelector("#live-modal .modal-opt.selected");
          const cadenceButton = document.querySelector(".freq-card.selected");
          const weekdayButton = document.querySelector(".seg-control button.active");
          const contactButton = document.querySelector(".contact-opt.selected");
          const toggles = document.querySelectorAll("#page-1 .toggle-row .switch");
          return {
            editingRequestId: window.__editingRequestId || null,
            requestType: requestTypeButton && requestTypeButton.dataset.type === "onetime" ? "one_time" : "recurring",
            title: $("req-name")?.value || "Untitled request",
            description: document.querySelector(".preview-pane-desc")?.textContent?.trim()
              || __defaultDescription,
            cadence: cadenceButton ? cadenceButton.dataset.freq : "quarterly",
            repeatEvery: Number.parseInt($("repeat-every")?.value || "1", 10) || 1,
            repeatUnit: $("repeat-unit")?.value === "weeks" ? "weeks" : "months",
            dueDay: Number.parseInt($("due-day")?.value || "1", 10) || 1,
            sendTime: $("send-time")?.value || "09:00",
            weekdaysOnly: !(weekdayButton && /any day/i.test(weekdayButton.textContent || "")),
            launchMode: launchButton && launchButton.dataset.launch === "now"
              ? "send_now"
              : (requestTypeButton && requestTypeButton.dataset.type === "onetime" ? "schedule_at" : "next_scheduled_cycle"),
            contactTarget: contactButton ? contactButton.dataset.contact : "primary",
            targetPortalIds: Array.from(SELECTED),
            reminders: REMINDERS.map((reminder) => ({
              id: reminder.id,
              label: reminder.label,
              subject: reminder.subject || "",
              body: reminder.body || "",
              enabled: Boolean(reminder.enabled),
            })),
            blocks: BLOCKS.map((block) => ({
              id: block.id,
              type: block.type,
              q: block.q,
              help: block.help || "",
              required: Boolean(block.required),
              field: block.field || null,
              options: Array.isArray(block.options)
                ? block.options.map((option) => ({
                    id: option.id,
                    label: option.label,
                  }))
                : [],
              metadata: block.metadata || null,
            })),
            automationFlags: {
              operatorPreflightReminder: toggles[0] ? toggles[0].classList.contains("on") : true,
              deliverabilityAlerts: toggles[1] ? toggles[1].classList.contains("on") : true,
              aiResponseSummary: toggles[2] ? toggles[2].classList.contains("on") : true,
            },
          };
        }

        const __originalResetBuilder = resetBuilder;
        resetBuilder = function () {
          window.__editingRequestId = null;
          const result = __originalResetBuilder();
          const previewDescription = document.querySelector(".preview-pane-desc");
          if (previewDescription) previewDescription.textContent = __defaultDescription;
          return result;
        };

        const __originalOpenCycle = openCycle;
        openCycle = function (cycle) {
          const cycleId = cycle && (cycle.id || cycle.cycleKey);
          const founderRows = window.__cycleFoundersById && cycleId
            ? window.__cycleFoundersById[cycleId]
            : [];
          if (Array.isArray(founderRows)) {
            FOUNDERS.splice(0, FOUNDERS.length, ...founderRows);
          }
          return __originalOpenCycle(cycle);
        };

        const __originalPublishRequest = publishRequest;
        publishRequest = async function () {
          const result = await window.__parentBridge.publishRequest(__collectBuilderState());
          if (!result || !result.ok) {
            showToast(result && result.error ? result.error : "Unable to publish request");
            return;
          }
          window.__pendingFocusSlug = result.slug || null;
          __originalPublishRequest();
          window.__parentBridge.afterMutation();
        };

        const __saveAndExitButton = $("save-and-exit-btn");
        if (__saveAndExitButton) {
          __saveAndExitButton.addEventListener("click", async function (event) {
            event.preventDefault();
            event.stopImmediatePropagation();
            const result = await window.__parentBridge.saveDraft(__collectBuilderState());
            if (!result || !result.ok) {
              showToast(result && result.error ? result.error : "Unable to save draft");
              return;
            }
            showToast("Saved as draft");
            closeBuilder();
            window.__parentBridge.afterMutation();
          }, true);
        }

        const __detailButtons = document.querySelectorAll("#layer-2 .detail-h-r .btn");
        const __editButton = __detailButtons[1];
        const __sendManualButton = __detailButtons[2];

        if (__editButton) {
          __editButton.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (activeRequest && activeRequest.id) {
              __hydrateBuilder(window.__requestDetailsById && window.__requestDetailsById[activeRequest.id]);
            }
          }, true);
        }

        if (__sendManualButton) {
          __sendManualButton.addEventListener("click", async function (event) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!activeRequest || !activeRequest.id) return;
            const result = await window.__parentBridge.sendManualRequest(activeRequest.id);
            if (!result || !result.ok) {
              showToast(result && result.error ? result.error : "Unable to send manual cycle");
              return;
            }
            showToast("Manual cycle queued");
            window.__parentBridge.afterMutation();
          }, true);
        }

        window.__requestsBridgePatched = true;
      }

      REQUESTS.splice(0, REQUESTS.length, ...(window.__seedRequests || []));
      COMPANIES.splice(0, COMPANIES.length, ...(window.__seedCompanies || []));
      SELECTED = new Set();

      renderRequests("all", "");
      if (typeof window.__applyRequestStats === "function") {
        window.__applyRequestStats(window.__requestStats || null);
      }
      updateCrumbs(1);
      renderCompanies("");
      if (typeof renderFounderPreviewOptions === "function") renderFounderPreviewOptions();
      updatePickerSummary();
      renderRemindersAndPreview();
      renderBlocks();

      if (window.__pendingFocusSlug) {
        const match = REQUESTS.find((entry) => entry.id === window.__pendingFocusSlug);
        if (match) {
          openRequest(match.id);
          if (window.__pendingFocusCycle) {
            const cycleMatch = (match.cycles || []).find((cycle) => (
              cycle.id === window.__pendingFocusCycle
              || cycle.cycleKey === window.__pendingFocusCycle
            ));
            if (cycleMatch) {
              openCycle(cycleMatch);
            }
          }
          window.__pendingFocusSlug = null;
          window.__pendingFocusCycle = null;
        }
      }
    })();
  `;
}
