import fs from "node:fs/promises";
const [base, output] = process.argv.slice(2);
if (!base || !output) throw new Error("Usage: node script/audit-canonicals.mjs BASE_URL OUTPUT.json");
const origin = "https://homelabber.info";
const localMap = await fs.readFile("client/public/sitemap.xml", "utf8");
const remoteMap = await (await fetch(`${base}/sitemap.xml`)).text();
const paths = new Set(["/", "/resources", "/awesome-homelab", "/guides",
  "/stats.html", "/report.html", "/index.html", "/weekly", "/weekly/",
  "/forum", "/merch", "/nonexistent-canonical-audit", "/guides/nonexistent-canonical-audit",
  "/resources/nonexistent-canonical-audit", "/guides/proxmox-vs-unraid/",
  "/guides/proxmox-vs-unraid?utm_source=audit"]);
for (const xml of [localMap, remoteMap]) for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
  const url = new URL(match[1].replaceAll("&amp;", "&"));
  paths.add(url.pathname + url.search);
}
const guides = await (await fetch(`${base}/api/guides`)).json();
for (const g of guides) paths.add(`/guides/${g.slug}`);
const known = new Set(["/", "/resources", "/awesome-homelab", "/guides", ...guides.map(g => `/guides/${g.slug}`)]);
const categories = {"Communities":"communities","Directories":"directories","Operating Systems":"operating-systems","Self-Hosted Apps":"self-hosted-apps","YouTube":"youtube","Podcasts":"podcasts","Learning":"learning","Hardware":"hardware","Review Sites":"review-sites"};
for (const [name, slug] of Object.entries(categories)) {
  known.add(`/resources/${slug}`);
  paths.add(`/resources/${slug}`);
  paths.add(`/resources?category=${encodeURIComponent(name)}`);
}
const results = [];
for (const path of paths) {
  const initial = await fetch(base + path, { redirect: "manual" });
  const res = initial.status >= 300 && initial.status < 400 ? await fetch(base + path) : initial;
  const html = await res.text();
  const canonicals = [...html.matchAll(/<link\b[^>]*>/gi)].filter(m => /rel=["']canonical["']/i.test(m[0]))
    .map(m => m[0].match(/href=["']([^"']*)/i)?.[1]);
  const robots = html.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)/i)?.[1] || "";
  const clean = new URL(path, origin).pathname.replace(/\/+$/, "") || "/";
  const expectedStatus = known.has(clean) || ["/stats.html", "/report.html", "/index.html"].includes(clean) ? 200 : clean === "/weekly" ? 410 : 404;
  const categorySlug = categories[new URL(path, origin).searchParams.get("category")];
  const expectedCanonical = categorySlug && clean === "/resources" ? `${origin}/resources/${categorySlug}` : clean === "/index.html" ? origin + "/" : origin + clean;
  const problems = [];
  if (path === "/index.html" && initial.status !== 301) problems.push("Expected permanent redirect to /");
  if (res.status !== expectedStatus) problems.push(`HTTP ${res.status}, expected ${expectedStatus}`);
  const normalized = canonicals[0] === origin ? origin + "/" : canonicals[0];
  if (expectedStatus === 200 && !/noindex/i.test(robots) && (canonicals.length !== 1 || normalized !== expectedCanonical)) problems.push("Incorrect/missing/duplicate canonical");
  if (expectedStatus >= 400 && !/noindex/i.test(robots)) problems.push("Missing noindex on error page");
  if (expectedStatus >= 400 && (canonicals.includes(origin) || canonicals.includes(origin + "/"))) problems.push("Error page canonicalizes to homepage");
  results.push({path,status:res.status,initialStatus:initial.status,finalUrl:res.url,canonicals,robots,problems});
}
const report = {base,checkedAt:new Date().toISOString(),count:results.length,failed:results.filter(r=>r.problems.length).length,results};
await fs.mkdir(new URL(".", `file://${process.cwd()}/${output}`).pathname,{recursive:true});
await fs.writeFile(output,JSON.stringify(report,null,2));
console.log(JSON.stringify({base,count:report.count,failed:report.failed,failures:results.filter(r=>r.problems.length)},null,2));
