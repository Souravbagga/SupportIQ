"use client";

import { createContext, useContext } from "react";

type SidebarState = {
  /** Desktop sidebar is in icon-only mode. Always false inside the mobile drawer. */
  collapsed: boolean;
};

export const SidebarContext = createContext<SidebarState>({ collapsed: false });

/** Lets sidebar content (e.g. the user menu) adapt to the collapsed state. */
export function useSidebar() {
  return useContext(SidebarContext);
}
