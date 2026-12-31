import { respond } from "@/features/github/service";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ organization: string }> },
) {
  return respond(request, (await params).organization, "org");
}
