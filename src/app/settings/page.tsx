import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PageHead } from "@/components/ui";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "দেখার সুবিধা" };

export default async function Settings() {
  const jar = await cookies();
  return (
    <div className="wrap max-w-3xl py-9">
      <PageHead title="দেখার সুবিধা">বদলালে সঙ্গে সঙ্গে দেখা যাবে, আর এই ব্রাউজারে মনে থাকবে।</PageHead>
      <SettingsForm start={{ text: jar.get("sd_text")?.value ?? "md", contrast: jar.get("sd_contrast")?.value ?? "normal", theme: jar.get("sd_theme")?.value ?? "light", lang: jar.get("sd_lang")?.value ?? "bn" }} />
    </div>
  );
}
