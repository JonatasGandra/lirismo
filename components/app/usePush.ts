"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { disablePush, enablePush, readPushStatus, syncPush, type PushStatus } from "@/lib/push/client";

// Um só estado para o app inteiro: o sino do cabeçalho e o convite para
// ativar os avisos mostram sempre a mesma coisa.
let status: PushStatus = "loading";
let busy = false;
let started = false;
const listeners = new Set<() => void>();

function set(next: PushStatus) {
  status = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function refresh() {
  set(await readPushStatus().catch(() => "unsupported" as const));
}

function start() {
  if (started) return;
  started = true;
  void syncPush()
    .catch(() => undefined)
    .then(refresh);
  // Se a pessoa mudar a permissão nas configurações, o sino acompanha.
  navigator.permissions
    ?.query({ name: "notifications" as PermissionName })
    .then((permission) => {
      permission.onchange = () => void refresh();
    })
    .catch(() => undefined);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void refresh();
  });
}

export function usePush() {
  const current = useSyncExternalStore(
    subscribe,
    () => status,
    () => "loading" as PushStatus,
  );

  useEffect(start, []);

  const enable = useCallback(async () => {
    if (busy) return status;
    busy = true;
    try {
      const next = await enablePush();
      set(next);
      return next;
    } finally {
      busy = false;
    }
  }, []);

  const disable = useCallback(async () => {
    if (busy) return status;
    busy = true;
    try {
      const next = await disablePush();
      set(next);
      return next;
    } finally {
      busy = false;
    }
  }, []);

  return { status: current, enable, disable };
}
