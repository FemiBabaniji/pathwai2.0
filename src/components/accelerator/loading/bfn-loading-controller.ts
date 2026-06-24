"use client";

import { useSyncExternalStore } from "react";

export type BfnRouteLoadingTone = "ink" | "magic";
export type BfnAsyncTaskKind = "ai" | "mutation" | "upload";

export type BfnRouteTransitionState = {
  active: boolean;
  href: string | null;
  startedAt: number | null;
  tone: BfnRouteLoadingTone;
};

export type BfnAsyncTaskState = {
  active: boolean;
  detail?: string | null;
  id: string | null;
  kind: BfnAsyncTaskKind | null;
  label: string | null;
  startedAt: number | null;
};

export type BfnUploadProgressState = {
  detail?: string | null;
  id: string;
  label: string;
  loaded: number;
  percent: number;
  startedAt: number;
  total: number;
};

export type BfnLoadingControllerState = {
  asyncTask: BfnAsyncTaskState;
  route: BfnRouteTransitionState;
  upload: BfnUploadProgressState | null;
};

const listeners = new Set<() => void>();

let state: BfnLoadingControllerState = {
  route: {
    active: false,
    href: null,
    startedAt: null,
    tone: "ink",
  },
  asyncTask: {
    active: false,
    detail: null,
    id: null,
    kind: null,
    label: null,
    startedAt: null,
  },
  upload: null,
};

function emit() {
  listeners.forEach((listener) => listener());
}

function setState(next: BfnLoadingControllerState) {
  state = next;
  emit();
}

export function getBfnLoadingControllerState() {
  return state;
}

export function resetBfnLoadingController() {
  setState({
    route: {
      active: false,
      href: null,
      startedAt: null,
      tone: "ink",
    },
    asyncTask: {
      active: false,
      detail: null,
      id: null,
      kind: null,
      label: null,
      startedAt: null,
    },
    upload: null,
  });
}

export function startBfnRouteTransition(args: {
  href?: string | null;
  tone?: BfnRouteLoadingTone;
} = {}) {
  setState({
    ...state,
    route: {
      active: true,
      href: args.href ?? null,
      startedAt: Date.now(),
      tone: args.tone ?? "ink",
    },
  });
}

export function finishBfnRouteTransition() {
  if (!state.route.active) return;

  setState({
    ...state,
    route: {
      active: false,
      href: null,
      startedAt: null,
      tone: state.route.tone,
    },
  });
}

export function setBfnAsyncTask(task: Omit<BfnAsyncTaskState, "active" | "startedAt"> | null) {
  if (!task) {
    setState({
      ...state,
      asyncTask: {
        active: false,
        detail: null,
        id: null,
        kind: null,
        label: null,
        startedAt: null,
      },
    });
    return;
  }

  setState({
    ...state,
    asyncTask: {
      active: true,
      detail: task.detail ?? null,
      id: task.id,
      kind: task.kind,
      label: task.label,
      startedAt: Date.now(),
    },
  });
}

export function setBfnUploadProgress(upload: Omit<BfnUploadProgressState, "startedAt"> | null) {
  if (!upload) {
    setState({
      ...state,
      upload: null,
    });
    return;
  }

  setState({
    ...state,
    upload: {
      ...upload,
      detail: upload.detail ?? null,
      startedAt: state.upload?.id === upload.id ? state.upload.startedAt : Date.now(),
    },
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBfnLoadingController() {
  return useSyncExternalStore(subscribe, getBfnLoadingControllerState, getBfnLoadingControllerState);
}
