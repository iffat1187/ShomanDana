"use client";
import { Printer } from "lucide-react";

export function PrintButton() {
  return <button type="button" className="btn btn-line btn-small no-print" onClick={() => window.print()}><Printer aria-hidden className="size-4" />ছাপান</button>;
}
