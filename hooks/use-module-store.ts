"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearModuleData,
  loadModuleData,
  saveModuleData,
  subscribeModuleData,
} from "@/lib/services/storage-adapter";
import { formatFirebaseError } from "@/lib/firebase/errors";
import type { StorageSource } from "@/types";

export function useModuleStore<T extends object>(
  moduleKey: string,
  createEmpty: () => T,
  sanitize: (raw: unknown) => T
) {
  const createEmptyRef = useRef(createEmpty);
  const sanitizeRef = useRef(sanitize);

  const [data, setData] = useState<T>(() => createEmpty());
  const dataRef = useRef<T>(data);
  const [source, setSource] = useState<StorageSource>("local");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    let active = true;
    loadModuleData(moduleKey, createEmptyRef.current, sanitizeRef.current)
      .then((res) => {
        if (!active) return;
        dataRef.current = res.data;
        setData(res.data);
        setSource(res.source);
      })
      .catch((err) => {
        if (!active) return;
        setError(formatFirebaseError(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const unsubscribe = subscribeModuleData(
      moduleKey,
      sanitizeRef.current,
      (res) => {
        if (!active) return;
        dataRef.current = res.data;
        setData(res.data);
        setSource(res.source);
      },
      (err) => {
        if (!active) return;
        setError(formatFirebaseError(err));
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [moduleKey]);

  // Perform async persistence OUTSIDE React's setState updater so Strict Mode
  // double-invocation never fires duplicate writes.
  const update = useCallback(
    (updater: (prev: T) => T) => {
      setError(null);
      const next = updater(dataRef.current);
      dataRef.current = next;
      setData(next);
      void saveModuleData(moduleKey, next)
        .then((savedSource) => setSource(savedSource))
        .catch((err) =>
          setError(err instanceof Error ? err.message : "Failed to save changes.")
        );
    },
    [moduleKey]
  );

  const reset = useCallback(() => {
    clearModuleData(moduleKey);
    const fresh = createEmptyRef.current();
    dataRef.current = fresh;
    setData(fresh);
    setSource("local");
    setError(null);
  }, [moduleKey]);

  return { data, source, isLoading, error, setError, update, reset };
}
