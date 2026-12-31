import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClearDraft } from "@/components/draft";
import { LoginForm } from "@/components/login-form";
import { Notice, PageHead } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/domain/demo";
import { googleKeys } from "@/server/google";
import { HOME, currentActor, safePath } from "@/server/auth";

export const metadata: Metadata = { title: "প্রবেশ করুন" };

const GOOGLE = {
  cancelled: "Google দিয়ে প্রবেশ বাতিল হয়েছে। আবার চেষ্টা করতে পারেন।",
  failed: "Google দিয়ে প্রবেশ করা যায়নি। আবার চেষ্টা করুন, অথবা নিচের একটি অ্যাকাউন্ট বেছে নিন।",
  closed: "এই Google অ্যাকাউন্টের প্রবেশ পরিচালক বন্ধ রেখেছেন।",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; bye?: string; google?: string }> }) {
  const { next, bye, google } = await searchParams;
  const actor = await currentActor();
  const target = safePath(next);
  if (actor && !target) redirect(HOME[actor.role]);
  return (
    <div className="wrap py-9">
      {bye && <ClearDraft />}
      <PageHead who="reentry" title="প্রবেশ করুন">{target?.startsWith("/apply") ? "অনুরোধ পাঠাতে পরিবারের অ্যাকাউন্টে প্রবেশ করুন। আপনার খোঁজার উত্তরগুলো রয়ে গেছে।" : "অনুরোধ পাঠাতে বা উত্তর দিতে অ্যাকাউন্ট লাগে। শুধু সেবা খুঁজতে লাগে না।"}</PageHead>
      {bye && <div className="mb-5"><Notice tone="good" title="আপনি বের হয়ে গেছেন।" /></div>}
      {google && Object.hasOwn(GOOGLE, google) && <div className="mb-5" role="alert"><Notice tone="warn"><p>{GOOGLE[google as keyof typeof GOOGLE]}</p></Notice></div>}
      <LoginForm google={Boolean(googleKeys())} next={target ?? ""} password={DEMO_PASSWORD} accounts={DEMO_ACCOUNTS.map((a) => ({ username: a.username, alias: a.alias, use: a.use }))} />
    </div>
  );
}
