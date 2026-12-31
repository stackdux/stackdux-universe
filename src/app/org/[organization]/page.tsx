import { ProfilePage, profileMetadata } from "@/components/universe/profile";
type Props = { params: Promise<{ organization: string }> };
export async function generateMetadata({ params }: Props) {
  return profileMetadata((await params).organization, "org");
}
export default async function Page({ params }: Props) {
  return <ProfilePage name={(await params).organization} kind="org" />;
}
