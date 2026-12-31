"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { signIn } from "@/server/actions/account";
import { TextField } from "./fields";
import { ActionForm } from "./form";
import { Picture } from "./people";
import { SideView } from "./scenery";

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

type Account = { username: string; alias: string; use: string };

export function LoginForm({ google, next, password, accounts }: { google: boolean; next: string; password: string; accounts: Account[] }) {
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [seen, setSeen] = useState(false);
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="grid gap-6"><div className="card">
        <ActionForm action={signIn} submit="প্রবেশ করুন" hidden={{ next }}>
          <TextField label="ব্যবহারকারীর নাম" name="username" autoComplete="username" autoCapitalize="none" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="পাসওয়ার্ড" name="password" type={seen ? "text" : "password"} autoComplete="current-password" value={secret} onChange={(e) => setSecret(e.target.value)} />
          <button type="button" className="link flex w-fit items-center gap-2" aria-pressed={seen} onClick={() => setSeen(!seen)}>
            {seen ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}পাসওয়ার্ড {seen ? "লুকান" : "দেখান"}
          </button>
        </ActionForm>
        {google && (
          <div className="mt-5 grid gap-2 border-t border-line pt-5">
            {/* A plain link: this address leaves the site and must never be fetched in advance. */}
            <a href={`/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="btn btn-line"><GoogleMark />Google দিয়ে প্রবেশ করুন</a>
            <p className="text-[.93rem] text-soft">পরিবারের একটি নতুন অ্যাকাউন্ট খুলবে। আপনার নাম, ইমেইল বা ছবি নেওয়া হয় না। এটি একটি ডেমো, তাই শিশুর আসল তথ্য লিখবেন না।</p>
          </div>
        )}
      </div><SideView place="school"><Picture who="family" /></SideView></div>
      <section aria-labelledby="demo" className="grid gap-3">
        <h2 id="demo">পরীক্ষার জন্য তৈরি অ্যাকাউন্ট</h2>
        <p className="text-soft">একটি বেছে নিলে নাম ও পাসওয়ার্ড বসে যাবে। সব অ্যাকাউন্টের পাসওয়ার্ড <code className="rounded bg-mint px-1.5 py-0.5">{password}</code></p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {accounts.map((a) => (
            <li key={a.username}>
              <button type="button" className={`grid h-full w-full gap-0.5 rounded-xl border bg-card p-3 text-start hover:border-teal ${name === a.username ? "border-teal bg-mint" : "border-line"}`}
                aria-pressed={name === a.username} onClick={() => { setName(a.username); setSecret(password); }}>
                <span className="font-bold">{a.alias}</span><code className="text-[.9rem]">{a.username}</code><span className="text-[.93rem] text-soft">{a.use}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
