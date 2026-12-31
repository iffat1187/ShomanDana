/** An expected refusal. The message is safe to show and written in Bangla. */
export class Refusal extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 422 | 429,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = () => new Refusal(404, "এই তথ্যটি পাওয়া যায়নি বা আপনার জন্য খোলা নয়।");
export const changed = () => new Refusal(409, "এর মধ্যে তথ্য বদলে গেছে। পেজটি নতুন করে দেখে আবার চেষ্টা করুন।");
