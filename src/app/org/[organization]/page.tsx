import {
  type ProfileQuery,
  ProfilePage,
  profileMetadata,
} from "@/components/universe/profile";
type Props = {
  searchParams: Promise<ProfileQuery>;
  params: Promise<{ organization: string }>;
};
export async function generateMetadata({ params, searchParams }: Props) {
  return profileMetadata(
    (await params).organization,
    "org",
    await searchParams,
  );
}
export default async function Page({ params, searchParams }: Props) {
  return (
    <ProfilePage
      query={await searchParams}
      name={(await params).organization}
      kind="org"
    />
  );
}
