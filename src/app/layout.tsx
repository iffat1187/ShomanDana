import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { LogIn, LogOut, Menu } from "lucide-react";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { CompareTray } from "@/components/compare";
import { NavLink } from "@/components/nav-link";
import { Group } from "@/components/people";
import { TabGuard } from "@/components/tab";
import { ThemeToggle } from "@/components/theme-toggle";
import { Landscape } from "@/components/scenery";
import { WingMark } from "@/components/wings";
import { toBangla } from "@/domain/format";
import { currentActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { countUnread } from "@/server/updates";
import { signOut } from "@/server/actions/account";
import { PUBLIC_NAV, ROLE_NAV } from "./nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "সমান ডানা", template: "%s | সমান ডানা" },
  description: "প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়। শিশুর জন্য উপযুক্ত স্কুল, থেরাপি বা শ্রুতিলেখক খুঁজুন, নিজের সম্মতিতে অনুরোধ পাঠান, আর সেবা সত্যিই শুরু হওয়া পর্যন্ত খোঁজ রাখুন।",
};
export const viewport: Viewport = { themeColor: "#0f6b5c" };

export default async function Layout({ children }: { children: ReactNode }) {
  const actor = await currentActor();
  const jar = await cookies();
  const dark = jar.get("sd_theme")?.value === "dark";
  const items = actor ? ROLE_NAV[actor.role] : PUBLIC_NAV;
  // A family's news is on its own first page. Other roles have an updates page.
  const news = actor?.role === "family" ? "/cases" : "/updates";
  const unread = actor && items.some(([href]) => href === news) ? await countUnread(await getDb(), actor) : 0;
  const links = items.map(([href, label]) => <NavLink key={href} href={href}>{href === news && unread ? `${label} (${toBangla(unread)})` : label}</NavLink>);
  // Families report to a safety officer. Candidates have their own help page.
  const problem = !actor || actor.role === "family" ? "/report" : actor.role === "candidate" ? "/help" : null;
  const account = actor ? (
    <form action={signOut} className="flex flex-wrap items-center gap-2">
      <span className="text-[.93rem] text-soft xl:max-2xl:sr-only">{actor.alias}</span>
      <button className="btn btn-line btn-small"><LogOut aria-hidden className="size-4" />বের হোন</button>
    </form>
  ) : <Link href="/login" className="btn btn-main btn-small"><LogIn aria-hidden className="size-4" />প্রবেশ করুন</Link>;
  return (
    <html lang="bn" data-text={jar.get("sd_text")?.value} data-contrast={jar.get("sd_contrast")?.value} data-theme={dark ? "dark" : "light"}>
      <body className="flex min-h-dvh flex-col">
        <TabGuard who={actor?.id ?? ""} />
        <a href="#main" className="btn btn-main fixed start-3 top-3 z-50 -translate-y-24 focus:translate-y-0">মূল লেখায় যান</a>
        <aside aria-label="নমুনা তথ্যের নোটিশ" className="bg-sand px-4 py-1.5 text-center text-[.93rem] font-semibold">“মানচিত্র” পেজ ছাড়া সব তথ্য কাল্পনিক • বাস্তব প্রতিষ্ঠানে কিছু পাঠানো হচ্ছে না</aside>
        <header className="site-head no-print relative z-10 border-b border-line bg-paper">
          <div className="wrap flex flex-wrap items-center gap-x-2 gap-y-2 py-2.5 lg:gap-x-4">
            <Link href="/" className="me-auto flex items-center gap-2 text-[1.3rem] sm:text-[1.5rem] font-bold font-head"><WingMark className="h-9 w-10" />সমান ডানা</Link>
            <nav aria-label="প্রধান মেনু" className="hidden flex-wrap items-center gap-1 xl:flex">{links}</nav>
            <ThemeToggle dark={dark} />
            <div className="hidden xl:block">{account}</div>
            <details className="xl:hidden">
              <summary className="btn btn-line btn-small w-fit"><Menu aria-hidden className="size-5" />মেনু</summary>
              <nav aria-label="মেনু" className="absolute inset-x-0 z-40 mt-2.5 grid gap-1 border-b border-line bg-card p-4">{links}<div className="px-3 pt-2">{account}</div></nav>
            </details>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">{children}</main>
        {(!actor || actor.role === "family") && <CompareTray />}
        <div className="shore no-print mt-10"><Landscape place="school"><div className="wrap"><Group /></div></Landscape></div>
        <footer className="site-foot no-print text-[.95rem]">
          <div className="wrap grid gap-x-12 gap-y-8 py-10 md:grid-cols-[1.6fr_1fr_1fr]">
            <div className="grid content-start gap-3">
              <p className="flex items-center gap-2 font-head text-[1.4rem] font-bold"><WingMark className="h-9 w-10" />সমান ডানা</p>
              <p className="max-w-md">প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।</p>
              <p className="max-w-md">এটি একটি হ্যাকাথন প্রোটোটাইপ। “মানচিত্র” পেজের প্রতিষ্ঠানগুলো বাস্তব, বাকি সব প্রতিষ্ঠান, মানুষ ও খরচ কাল্পনিক। এটি চিকিৎসা বা আইনি পরামর্শ দেয় না।</p>
            </div>
            <nav aria-labelledby="foot-find" className="grid content-start gap-1">
              <p id="foot-find" className="mb-1 font-head text-[1.15rem] font-bold">খুঁজুন</p>
              <Link href="/map">বাস্তব প্রতিষ্ঠানের মানচিত্র</Link>
              <Link href="/institutions">নমুনা প্রতিষ্ঠান</Link>
              <Link href="/scribes">পরীক্ষার শ্রুতিলেখক</Link>
              <Link href="/exams">পরীক্ষার বিজ্ঞপ্তি</Link>
              <Link href="/resources">পড়ার উপকরণ</Link>
            </nav>
            <nav aria-labelledby="foot-about" className="grid content-start gap-1">
              <p id="foot-about" className="mb-1 font-head text-[1.15rem] font-bold">জানুন ও জানান</p>
              <Link href="/docs">পরীক্ষার নিয়ম ও ডেমো লগইন</Link>
              <Link href="/settings">দেখার সুবিধা</Link>
              {problem && <Link href={problem}>সমস্যা জানান</Link>}
              <a href="https://github.com/iffat1187/ShomanDana" target="_blank" rel="noopener">GitHub-এ কোড</a>
            </nav>
          </div>
          <div className="foot-end">
            <div className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 py-5">
              <p lang="en">© 2026 Shoman Dana. Built by <strong className="font-head text-[1.1rem]">Push&amp;Pray</strong></p>
              <p>জাতিসংঘের টেকসই উন্নয়ন লক্ষ্য ১০.২: সবার অন্তর্ভুক্তি</p>
              <p lang="en" className="w-full text-[.87rem]">3D people: Microsoft Rocketbox (MIT). Scene: three.js (MIT). Skies: Poly Haven (CC0). Trees: Babylon.js (CC BY 4.0).</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
