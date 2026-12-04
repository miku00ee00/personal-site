import { pageAlternates } from "#lib/shared/routes/site-metadata.helper";

import { RouteReady } from "../_components/layout/route-ready.component";
import { DesignSystem } from "./_components/design-system.component";

export const metadata = {
  title: "System",
  alternates: pageAlternates("/system"),
};
export default function SystemPage() {
  return (
    <RouteReady href="/system">
      <DesignSystem />
    </RouteReady>
  );
}
