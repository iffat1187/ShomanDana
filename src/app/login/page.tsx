import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClearDraft } from "@/components/draft";
import { LoginForm } from "@/components/login-form";
import { Notice, PageHead } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/domain/demo";
import { HOME, currentActor, safePath } from "@/server/auth";
import { START_PATH, googleConfig } from "@/server/google";

export const metadata: Metadata = { title: "প্রবেশ করুন" };

const GOOGLE_NOTES: Record<string, string> = {
  stopped: "গুগল দিয়ে প্রবেশ বাতিল হয়েছে। চাইলে আবার চেষ্টা করুন।",
  failed: "গুগল দিয়ে প্রবেশ করা যায়নি। আবার চেষ্টা করুন।",
  closed: "এই অ্যাকাউন্টটি বন্ধ আছে।",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; bye?: string; google?: string }> }) {
  const { next, bye, google } = await searchParams;
  const actor = await currentActor();
  const target = safePath(next);
  if (actor && !target) redirect(HOME[actor.role]);
  return (
    <div className="wrap py-9">
      {bye && <ClearDraft />}
      <PageHead title="প্রবেশ করুন">{target?.startsWith("/apply") ? "অনুরোধ পাঠাতে পরিবারের অ্যাকাউন্টে প্রবেশ করুন। আপনার খোঁজার উত্তরগুলো রয়ে গেছে।" : "অনুরোধ পাঠাতে বা উত্তর দিতে অ্যাকাউন্ট লাগে। শুধু সেবা খুঁজতে লাগে না।"}</PageHead>
      {bye && <div className="mb-5"><Notice tone="good" title="আপনি বের হয়ে গেছেন।" /></div>}
      {google && Object.hasOwn(GOOGLE_NOTES, google) && <div role="alert" className="mb-5"><Notice tone={google === "stopped" ? "plain" : "bad"} title={GOOGLE_NOTES[google]} /></div>}
      <LoginForm google={googleConfig() ? `${START_PATH}?${new URLSearchParams({ next: target ?? "" })}` : null} next={target ?? ""} password={DEMO_PASSWORD} accounts={DEMO_ACCOUNTS.map((a) => ({ username: a.username, alias: a.alias, use: a.use }))} />
    </div>
  );
}
