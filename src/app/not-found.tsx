import Link from "next/link";
import { Empty } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="wrap py-12"><h1 className="mb-5">পেজটি খোলা যাচ্ছে না</h1>
      <Empty title="তথ্যটি নেই, অথবা আপনার অ্যাকাউন্টের জন্য খোলা নয়">
        <Link href="/" className="btn btn-main">প্রথম পেজে যান</Link>
      </Empty>
    </div>
  );
}
