import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during server rendering and hydration, true once React runs in the
 * browser. Used to keep submit buttons disabled until the form's JavaScript is
 * ready, so a very fast first click can't do a plain, unvalidated submit.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
