import { respond } from "@/features/github/service";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  return respond(request, (await params).username, "user");
}
