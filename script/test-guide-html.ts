import assert from "node:assert/strict";
import { guideMarkdown } from "../server/guide-html";

assert(guideMarkdown("## Heading\n\nText **bold** and *italic*.").includes("<h2>Heading</h2>"));
assert(guideMarkdown("- one\n- two\n\n1. three").includes("<ul><li>one</li><li>two</li></ul>"));
assert(guideMarkdown("```\n<script>alert(1)</script>\n```").includes("&lt;script&gt;"));
assert(!guideMarkdown('<img src=x onerror="alert(1)">').includes("<img"));
assert(!guideMarkdown("[unsafe](javascript:alert)").includes("<a"));
assert(!guideMarkdown("[unsafe](//evil.example)").includes("<a"));
assert(guideMarkdown("[safe](/guides)").includes('href="/guides"'));
assert(guideMarkdown("`**literal**`").includes("<code>**literal**</code>"));
assert(guideMarkdown("| A | B |\n| --- | --- |\n| x | y |").includes("<td>y</td>"));
console.log("Markdown safety/formatting checks passed");

const base = process.argv[2];
if (base) {
  const guides = await (await fetch(`${base}/api/guides`)).json();
  for (const guide of guides) {
    const response = await fetch(`${base}/guides/${guide.slug}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert(html.includes(`<article data-server-guide="${guide.slug}">`));
    // Checks the complete rendered body, not just text in metadata or a JSON payload.
    assert(html.includes(guideMarkdown(guide.content)));
    const data = html.match(/<script id="initial-guide" type="application\/json">([\s\S]*?)<\/script>/);
    assert(data);
    assert.equal(JSON.parse(data[1]).content, guide.content);
    assert.equal((html.match(/<article /g) || []).length, 1);
  }
  const missing = await fetch(`${base}/guides/not-a-real-guide`);
  assert.equal(missing.status, 404);
  assert(!(await missing.text()).includes("data-server-guide"));
  console.log(`All ${guides.length} guide bodies present in initial HTML; invalid guide remains 404`);
}
