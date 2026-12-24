import * as z from "zod";

import {
  visitorResponse,
  visitorWrite,
} from "#lib/server/desk/visitor-request.helper";
import {
  readGuestbook,
  submitGuestbook,
} from "#lib/server/desk/visitor.service";
import { guestbookSubmissionSchema } from "#lib/shared/desk/desk.schema";

const pageIndex = z
  .string()
  .regex(/^\d{1,6}$/)
  .transform(Number)
  .pipe(z.int().max(100000));

export function GET(request: Request) {
  const page = pageIndex.safeParse(
    new URL(request.url).searchParams.get("page") ?? "0",
  );
  if (!page.success) return new Response(null, { status: 400 });
  return visitorResponse(() => readGuestbook(page.data, request.signal));
}

export function POST(request: Request) {
  return visitorWrite(request, guestbookSubmissionSchema, submitGuestbook);
}
