"use client";
import { PageHead } from "@/components/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap py-9"><PageHead who="therapy" title="পেজটি এখন দেখানো যাচ্ছে না" />
      <p className="my-4 text-soft">আপনার আগের তথ্য ঠিক আছে। একটু পরে আবার চেষ্টা করুন।</p>
      <button className="btn btn-main" onClick={reset}>আবার চেষ্টা করুন</button>
    </div>
  );
}
