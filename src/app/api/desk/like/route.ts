import * as z from "zod";

import { visitorWrite } from "#lib/server/desk/visitor-request.helper";
import { likeDesk } from "#lib/server/desk/visitor.service";

export function POST(request: Request) {
  return visitorWrite(request, z.strictObject({}), likeDesk);
}
