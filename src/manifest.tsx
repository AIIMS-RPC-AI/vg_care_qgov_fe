import { lazy } from "react";

import Page from "./components/Page";

// Keep heavy imports out of this module: it loads on every care_fe page load.
const StudioActions = lazy(() => import("./components/StudioActions"));
const ChangeRequests = lazy(() => import("./pages/ChangeRequests"));

/**
 * Structural mirror of the host's manifest fields this plugin uses.
 * Plugins are separate builds, so `care_fe` types cannot be imported.
 * Verify against `care_fe/src/pluginTypes.ts`.
 */
interface Manifest {
  plugin: string;
  routes: Record<string, (params: Record<string, string>) => React.ReactNode>;
  navItems: { id: string; name: string; url: string }[];
  extends: string[];
  components: Record<string, React.LazyExoticComponent<never>>;
}

const manifest: Manifest = {
  plugin: "vg_care_qgov_fe",
  routes: {
    "/facility/:facilityId/questionnaire-change-requests": ({ facilityId }) => (
      <Page>
        <ChangeRequests facilityId={facilityId} />
      </Page>
    ),
  },
  // The host renders a nav name as given, without translating it.
  navItems: [
    {
      id: "vg_care_qgov_fe.change_requests",
      name: "Questionnaire change requests",
      url: "questionnaire-change-requests",
    },
  ],
  extends: [],
  components: {
    QuestionnaireStudioActions: StudioActions as never,
  },
};

export default manifest;
