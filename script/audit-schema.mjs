import assert from "node:assert/strict";
const base = process.argv[2];
if (!base) throw new Error("Usage: node script/audit-schema.mjs SERVER_URL");
const get = async path => (await fetch(base + path)).json();
const [guides, resources] = await Promise.all([get("/api/guides"), get("/api/resources")]);
const categories = {"communities":"Communities","directories":"Directories","operating-systems":"Operating Systems","self-hosted-apps":"Self-Hosted Apps","youtube":"YouTube","podcasts":"Podcasts","learning":"Learning","hardware":"Hardware","review-sites":"Review Sites"};
const cases = [
  {path:"/",type:"WebSite"},
  ...guides.map(g => ({path:`/guides/${g.slug}`,type:"Article",guide:g})),
  {path:"/guides",type:"ItemList",items:guides.map(g=>({name:g.title,url:`https://homelabber.info/guides/${g.slug}`}))},
  ...["/resources","/awesome-homelab"].map(path=>({path,type:"ItemList",items:resources.map(r=>({name:r.title,url:r.url}))})),
  ...Object.entries(categories).map(([slug,name])=>({path:`/resources/${slug}`,type:"ItemList",items:resources.filter(r=>r.category===name).map(r=>({name:r.title,url:r.url}))})),
];
let failed = 0;
for (const c of cases) {
  try {
    const response = await fetch(base+c.path);
    assert.equal(response.status,200);
    const html = await response.text();
    const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length,1,"Expected exactly one JSON-LD block");
    const schema = JSON.parse(scripts[0][1]);
    assert.equal(schema["@type"],c.type);
    assert.equal(schema.url,"https://homelabber.info"+c.path);
    assert(!JSON.stringify(schema).includes("SearchAction"),"Misleading SearchAction");
    if (c.guide) {
      assert.equal(schema.headline,c.guide.title);
      assert.equal(schema.description,c.guide.metaDescription);
      assert.equal(schema.mainEntityOfPage,schema.url);
      assert(Number.isFinite(Date.parse(schema.datePublished)));
      assert(Number.isFinite(Date.parse(schema.dateModified)));
      assert(schema.image && schema.publisher.name);
    }
    if (c.items) {
      assert.equal(schema.numberOfItems,c.items.length);
      assert.deepEqual(schema.itemListElement,c.items.map((item,i)=>({"@type":"ListItem",position:i+1,...item})));
    }
    console.log("PASS",c.path,c.type,c.items ? `${c.items.length} items` : "");
  } catch (error) { failed++; console.error("FAIL",c.path,error.message); }
}
console.log(`${cases.length} pages checked; ${failed} failures.`);
process.exitCode = failed ? 1 : 0;
