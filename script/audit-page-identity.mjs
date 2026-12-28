import assert from "node:assert/strict";
const base = process.argv[2];
if (!base) throw new Error("Pass the server URL");
const guides = await (await fetch(base + "/api/guides")).json();
const pages = [
  ["/", "Homelab Resources & Self-Hosted Tools", 200, "website"],
  ["/resources", "Homelab Resource Directory", 200, "website"],
  ["/awesome-homelab", "All Homelab Resources", 200, "website"],
  ["/guides", "Homelab Guides & Comparisons", 200, "website"],
  ...guides.map(g => ["/guides/" + g.slug, g.title, 200, "article", g.metaDescription]),
  ["/identity-audit-missing", "Page Not Found", 404, "website"],
  ["/guides/identity-audit-missing", "Page Not Found", 404, "website"],
  ["/weekly", "Page Removed", 410, "website"],
];
const escape = s => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
let failures = 0;
for (const [path, title, status, type, description] of pages) {
  try {
    const res = await fetch(base + path);
    const html = await res.text();
    assert.equal(res.status, status);
    const fullTitle = escape(`${title} | Homelabber.info`);
    assert.deepEqual([...html.matchAll(/<title>(.*?)<\/title>/g)].map(m => m[1]), [fullTitle]);
    for (const key of ['property="og:title"', 'name="twitter:title"']) {
      assert.equal(html.split(key).length - 1, 1);
      assert(html.includes(`${key} content="${fullTitle}"`));
    }
    assert(html.includes(`property="og:type" content="${type}"`));
    assert(html.includes(`property="og:url" content="https://homelabber.info${path}"`));
    if (description) {
      for (const key of ['name="description"', 'property="og:description"', 'name="twitter:description"'])
        assert(html.includes(`${key} content="${escape(description)}"`));
    }
    if (status >= 400) assert(html.includes('name="robots" content="noindex, follow"'));
    console.log("PASS", path);
  } catch (error) {
    failures++;
    console.error("FAIL", path, error.message);
  }
}
console.log(`${pages.length} pages checked; ${failures} failures.`);
process.exitCode = failures ? 1 : 0;
