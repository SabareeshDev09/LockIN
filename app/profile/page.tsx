import type { Metadata } from "next";
import { ProfileEditor } from "@/components/modules/profile-editor";

export const metadata: Metadata = {
  title: "Onboarding Profile",
};

export default function ProfilePage() {
  return <ProfileEditor />;
}
