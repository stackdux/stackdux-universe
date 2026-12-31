import { respond } from "@/features/github/service";
import { badge } from "@/features/github/badge";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  return respond(request, (await params).username, "user", badge);
}
