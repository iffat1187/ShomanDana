import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClearDraft } from "@/components/draft";
import { LoginForm } from "@/components/login-form";
import { Notice, PageHead } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/domain/demo";
import { HOME, currentActor, safePath } from "@/server/auth";

export const metadata: Metadata = { title: "প্রবেশ করুন" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; bye?: string }> }) {
  const { next, bye } = await searchParams;
  const actor = await currentActor();
  const target = safePath(next);
  if (actor && !target) redirect(HOME[actor.role]);
  return (
    <div className="wrap py-9">
      {bye && <ClearDraft />}
      <PageHead title="প্রবেশ করুন">{target?.startsWith("/apply") ? "অনুরোধ পাঠাতে পরিবারের অ্যাকাউন্টে প্রবেশ করুন। আপনার খোঁজার উত্তরগুলো রয়ে গেছে।" : "অনুরোধ পাঠাতে বা উত্তর দিতে অ্যাকাউন্ট লাগে। শুধু সেবা খুঁজতে লাগে না।"}</PageHead>
      {bye && <div className="mb-5"><Notice tone="good" title="আপনি বের হয়ে গেছেন।" /></div>}
      <LoginForm next={target ?? ""} password={DEMO_PASSWORD} accounts={DEMO_ACCOUNTS.map((a) => ({ username: a.username, alias: a.alias, use: a.use }))} />
    </div>
  );
}
