import type { Metadata } from "next";
import { GuideBox } from "@/components/guide-box";
import { Beside, Badge, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "প্রশ্ন করুন" };

export default function Guide() {
  return (
    <div className="wrap py-9">
      <PageHead who="school" title="প্রশ্ন করুন" aside={<Badge tone="warn">নিয়মে চলা সহকারী, AI নয়</Badge>}>সহজ বাংলায় লিখুন বা বলুন। উত্তর আসে শুধু যাচাই করা সেবার তথ্য থেকে, উৎস ও তারিখসহ। যাচাই না থাকলে উত্তর দেওয়া হয় না।</PageHead>
      <Beside who="family">
      <GuideBox />
      </Beside>
    </div>
  );
}
