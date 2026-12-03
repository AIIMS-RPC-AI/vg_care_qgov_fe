import type { PropsWithChildren } from "react";

import { ContainerRefProvider } from "@/hooks/useContainerRef";

import "@/style/index.css";

/**
 * Scopes plugin Tailwind so it cannot leak into the host.
 * `display: contents` keeps the wrapper out of the host's layout flow.
 *
 * Wrap EVERY root this plugin renders: each extension-point component and each route.
 */
export default function Page({ children }: PropsWithChildren) {
  return (
    <ContainerRefProvider>
      {(ref) => (
        <div
          ref={ref}
          className="vg-care-qgov-container"
          style={{ display: "contents" }}
        >
          {children}
        </div>
      )}
    </ContainerRefProvider>
  );
}
