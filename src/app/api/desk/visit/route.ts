import { visitorWrite } from "#lib/server/desk/visitor-request.helper";
import { recordVisit } from "#lib/server/desk/visitor.service";
import { visitSchema } from "#lib/shared/desk/visit.schema";

export function POST(request: Request) {
  return visitorWrite(request, visitSchema, recordVisit);
}
