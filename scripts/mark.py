"""Usage: python3 scripts/mark.py "evidence" ID ID=status ... Updates docs/FEATURES.md and its totals."""
import re, sys
P = "docs/FEATURES.md"
text = open(P, encoding="utf-8").read()
evidence = sys.argv[1]
for item in sys.argv[2:]:
    fid, _, status = item.partition("=")
    row = next(l for l in text.split("\n") if l.startswith(f"| {fid} |"))
    cells = row.split("|")
    cells[9], cells[10] = f" {status.replace('_', ' ') or 'working'} ", f" {evidence} "
    text = text.replace(row, "|".join(cells))
rows = [l.split("|")[9].strip() for l in text.split("\n") if re.match(r"\| [SE]\d\d \|", l)]
assert len(rows) == 90
n = {s: rows.count(s) for s in ("planned", "in progress", "working", "simulated", "blocked")}
text = re.sub(r"- Owner A 36, B 29, C 25\..*", f"- Owner A 36, B 29, C 25. Now: {n['working']} working, {n['simulated']} simulated, {n['in progress']} in progress, {n['planned']} planned, {n['blocked']} blocked.", text)
open(P, "w", encoding="utf-8").write(text)
print(n)
