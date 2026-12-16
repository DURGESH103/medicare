"use client";

import { useCallback, useEffect, useState } from "react";
import { adminHttp } from "@/lib/api/admin";
import { ApiError, errorText } from "@/lib/api/http";

interface State<T> {
  path?: string;
  data?: T;
  error?: string;
  status?: number;
}

/**
 * Loads from the admin API. While something new loads, the previous data stays,
 * so the page does not jump. Pass null to load nothing.
 */
export function useAdminData<T>(path: string | null) {
  const [state, setState] = useState<State<T>>({});
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let current = true;
    adminHttp.get<T>(path).then(
      (data) => current && setState({ path, data }),
      (error) =>
        current &&
        setState((previous) => ({
          ...previous,
          path,
          error: errorText(error),
          status: error instanceof ApiError ? error.status : undefined,
        })),
    );
    return () => {
      current = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const setData = useCallback((data: T) => setState((previous) => ({ path: previous.path, data })), []);
  return { data: state.data, error: state.error, status: state.status, loading: path !== null && state.path !== path, reload, setData };
}
