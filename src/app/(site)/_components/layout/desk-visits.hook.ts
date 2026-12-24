import { useEffect, useRef } from "react";

import { recordVisit } from "#lib/client/desk/visitor.service";
import { visitSchema } from "#lib/shared/desk/visit.schema";
export function useDeskVisits(pathname: string) {
  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (!visitSchema.safeParse({ path: pathname }).success) return;
    void recordVisit(pathname).catch(() => undefined);
  }, [pathname]);
}
