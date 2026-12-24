import { visitorResponse } from "#lib/server/desk/visitor-request.helper";
import { readDeskStats } from "#lib/server/desk/visitor.service";

export function GET(request: Request) {
  return visitorResponse(() => readDeskStats(request.signal));
}
