"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { signIn } from "@/server/actions/account";
import { TextField } from "./fields";
import { ActionForm } from "./form";

type Account = { username: string; alias: string; use: string };

export function LoginForm({ next, password, accounts }: { next: string; password: string; accounts: Account[] }) {
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [seen, setSeen] = useState(false);
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,24rem)_1fr]">
      <div className="card">
        <ActionForm action={signIn} submit="প্রবেশ করুন" hidden={{ next }}>
          <TextField label="ব্যবহারকারীর নাম" name="username" autoComplete="username" autoCapitalize="none" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="পাসওয়ার্ড" name="password" type={seen ? "text" : "password"} autoComplete="current-password" value={secret} onChange={(e) => setSecret(e.target.value)} />
          <button type="button" className="link flex w-fit items-center gap-2" aria-pressed={seen} onClick={() => setSeen(!seen)}>
            {seen ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}পাসওয়ার্ড {seen ? "লুকান" : "দেখান"}
          </button>
        </ActionForm>
      </div>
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
