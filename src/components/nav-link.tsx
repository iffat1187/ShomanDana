"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: string }) {
  const path = usePathname();
  const here = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={here ? "page" : undefined}
      className={`flex min-h-11 items-center rounded-lg px-3 font-medium hover:bg-mint ${here ? "bg-mint text-teal-deep" : ""}`}>{children}</Link>
  );
}
