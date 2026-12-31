import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

export type Feature = { id: string; name: string; route: string; priority: string; status: string; group: string };

/** /docs shows the same status table the team maintains, so the two cannot drift apart. */
export async function readFeatures(): Promise<Feature[]> {
  const text = await fs.readFile(path.join(process.cwd(), "docs", "FEATURES.md"), "utf8");
  const out: Feature[] = [];
  let group = "";
  for (const line of text.split("\n")) {
    const head = /^### \d+\. (.+)/.exec(line);
    if (head) group = head[1]!.trim();
    if (!/^\| [SE]\d\d \|/.test(line)) continue;
    const c = line.split("|").map((x) => x.trim());
    out.push({ id: c[1]!, name: c[2]!, route: c[4]!.replaceAll("`", ""), priority: c[5]!, status: c[9]!, group });
  }
  return out;
}
