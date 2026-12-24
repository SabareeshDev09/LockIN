"use client";

import { useCallback, useEffect, useState } from "react";

const SIDEBAR_STORAGE_KEY = "lock-in:sidebar-collapsed:v1";

interface UseSidebarReturn {
  isCollapsed: boolean;
  toggle: () => void;
  setCollapsed: (value: boolean) => void;
  isHydrated: boolean;
}

export function useSidebar(): UseSidebarReturn {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (stored === "true") {
        setIsCollapsed(true);
      }
    } catch {
      // ignore storage errors
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setCollapsed = useCallback((value: boolean) => {
    setIsCollapsed(value);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value));
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggle = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return { isCollapsed, toggle, setCollapsed, isHydrated };
}
