export const resourceCategories: Record<string, string> = {
  communities: "Communities",
  directories: "Directories",
  "operating-systems": "Operating Systems",
  "self-hosted-apps": "Self-Hosted Apps",
  youtube: "YouTube",
  podcasts: "Podcasts",
  learning: "Learning",
  hardware: "Hardware",
  "review-sites": "Review Sites",
};
export function categoryPath(name: string) {
  const slug = Object.keys(resourceCategories).find(key => resourceCategories[key] === name);
  return slug ? `/resources/${slug}` : "/resources";
}
