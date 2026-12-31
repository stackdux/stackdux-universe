import { ProfilePage, profileMetadata } from "@/components/universe/profile";
type Props = { params: Promise<{ username: string }> };
export async function generateMetadata({ params }: Props) {
  return profileMetadata((await params).username, "user");
}
export default async function Page({ params }: Props) {
  return <ProfilePage name={(await params).username} kind="user" />;
}
