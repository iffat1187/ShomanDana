import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="wrap py-9"><PageHead who="family" title="পেজটি খোলা যাচ্ছে না" />
      <Empty title="তথ্যটি নেই, অথবা আপনার অ্যাকাউন্টের জন্য খোলা নয়">
        <Link href="/" className="btn btn-main">প্রথম পেজে যান</Link>
      </Empty>
    </div>
  );
}
