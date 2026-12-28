import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { Link } from "wouter";
import type { Resource } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ExternalLink,
  Search,
  Users,
  Globe,
  List,
  Video,
  Cpu,
  Server,
  HardDrive,
  Home,
  Shield,
  Layout,
  Book,
  Headphones,
  ArrowUp,
  Star,
  ChevronRight,
  BookOpen,
  AppWindow,
  Monitor,
  Coffee,
} from "lucide-react";

const SECTIONS = [
  {
    id: "communities",
    category: "Communities",
    icon: Users,
    title: "Communities & Forums",
    description: "Connect with fellow homelabbers on Reddit, Discord, forums, and social media. Ask questions, share your setup, and learn from thousands of enthusiasts.",
    color: "from-blue-500/10 to-blue-600/5",
    borderColor: "border-blue-500/20",
    badgeColor: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  },
  {
    id: "directories",
    category: "Directories",
    icon: List,
    title: "Directories & Curated Lists",
    description: "Massive curated lists of self-hosted software, awesome lists, Docker image registries, and discovery platforms to find your next app.",
    color: "from-violet-500/10 to-violet-600/5",
    borderColor: "border-violet-500/20",
    badgeColor: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  {
    id: "operating-systems",
    category: "Operating Systems",
    icon: Monitor,
    title: "Operating Systems & Hypervisors",
    description: "From Proxmox and ESXi to TrueNAS and Unraid — the best operating systems, hypervisors, and container platforms for your homelab.",
    color: "from-green-500/10 to-green-600/5",
    borderColor: "border-green-500/20",
    badgeColor: "bg-green-500/10 text-green-700 dark:text-green-300",
  },
  {
    id: "self-hosted-apps",
    category: "Self-Hosted Apps",
    icon: AppWindow,
    title: "Self-Hosted Applications",
    description: "Directories and catalogs to discover the best self-hosted applications — from media servers and password managers to home automation and more.",
    color: "from-orange-500/10 to-orange-600/5",
    borderColor: "border-orange-500/20",
    badgeColor: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  },
  {
    id: "youtube",
    category: "YouTube",
    icon: Video,
    title: "YouTube Channels",
    description: "The best homelab, self-hosting, networking, and Linux YouTube creators. Tutorials, reviews, build logs, and walkthroughs for every skill level.",
    color: "from-red-500/10 to-red-600/5",
    borderColor: "border-red-500/20",
    badgeColor: "bg-red-500/10 text-red-700 dark:text-red-300",
  },
  {
    id: "podcasts",
    category: "Podcasts",
    icon: Headphones,
    title: "Podcasts",
    description: "Homelab, self-hosting, and Linux podcasts to keep you learning during commutes, workouts, or downtime.",
    color: "from-purple-500/10 to-purple-600/5",
    borderColor: "border-purple-500/20",
    badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  },
  {
    id: "learning",
    category: "Learning",
    icon: Book,
    title: "Learning Resources",
    description: "Courses, tutorials, documentation, certifications, and hands-on labs to build your homelab skills from beginner to expert.",
    color: "from-teal-500/10 to-teal-600/5",
    borderColor: "border-teal-500/20",
    badgeColor: "bg-teal-500/10 text-teal-700 dark:text-teal-300",
  },
  {
    id: "hardware",
    category: "Hardware",
    icon: Cpu,
    title: "Hardware & Vendors",
    description: "Mini PCs, servers, networking gear, storage, and accessories — the best hardware vendors and marketplaces for building your homelab.",
    color: "from-amber-500/10 to-amber-600/5",
    borderColor: "border-amber-500/20",
    badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  {
    id: "review-sites",
    category: "Review Sites",
    icon: Star,
    title: "Review Sites & Blogs",
    description: "In-depth hardware reviews, benchmarks, and buying guides from trusted homelab review sites and tech blogs.",
    color: "from-cyan-500/10 to-cyan-600/5",
    borderColor: "border-cyan-500/20",
    badgeColor: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  },
];

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  users: Users,
  globe: Globe,
  list: List,
  video: Video,
  cpu: Cpu,
  server: Server,
  "hard-drive": HardDrive,
  home: Home,
  shield: Shield,
  layout: Layout,
  book: Book,
  headphones: Headphones,
  search: Search,
  star: Star,
};

function ResourceItem({ resource }: { resource: Resource }) {
  const IconComponent = iconMap[resource.icon || "globe"] || Globe;
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
      data-testid={`link-resource-${resource.id}`}
    >
      <div className="mt-0.5 p-1.5 rounded-md bg-muted shrink-0">
        <IconComponent className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm group-hover:text-primary transition-colors truncate">
            {resource.title}
          </span>
          <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
        {resource.description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{resource.description}</p>
        )}
      </div>
    </a>
  );
}

function Section({
  section,
  resources,
}: {
  section: (typeof SECTIONS)[0];
  resources: Resource[];
}) {
  const Icon = section.icon;
  const subcategories = useMemo(() => {
    const grouped: Record<string, Resource[]> = {};
    resources.forEach((r) => {
      const sub = r.subcategory || "General";
      if (!grouped[sub]) grouped[sub] = [];
      grouped[sub].push(r);
    });
    return Object.entries(grouped).sort(([a], [b]) => {
      if (a === "General") return 1;
      if (b === "General") return -1;
      return a.localeCompare(b);
    });
  }, [resources]);

  const hasSubcategories = subcategories.length > 1 || (subcategories.length === 1 && subcategories[0][0] !== "General");

  return (
    <section id={section.id} className="scroll-mt-24" data-testid={`section-${section.id}`}>
      <div className={`rounded-xl border ${section.borderColor} bg-gradient-to-br ${section.color} p-6 md:p-8`}>
        <div className="flex items-start gap-4 mb-6">
          <div className={`p-3 rounded-xl ${section.badgeColor}`}>
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">{section.title}</h2>
            <p className="text-muted-foreground mt-1">{section.description}</p>
            <Badge variant="outline" className="mt-2">{resources.length} resources</Badge>
          </div>
        </div>

        {hasSubcategories ? (
          <div className="space-y-6">
            {subcategories.map(([subcat, items]) => (
              <div key={subcat}>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2 pl-1">
                  {subcat}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1">
                  {items.map((r) => (
                    <ResourceItem key={r.id} resource={r} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1">
            {resources.map((r) => (
              <ResourceItem key={r.id} resource={r} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function AwesomeHomelab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showBackToTop, setShowBackToTop] = useState(false);

  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ["/api/resources"],
  });


  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return SECTIONS;
    const q = searchQuery.toLowerCase();
    return SECTIONS.filter((s) => {
      const sectionResources = resources.filter((r) => r.category === s.category);
      return (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        sectionResources.some(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            (r.description && r.description.toLowerCase().includes(q))
        )
      );
    });
  }, [searchQuery, resources]);

  const filteredResources = useMemo(() => {
    if (!searchQuery.trim()) return resources;
    const q = searchQuery.toLowerCase();
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        r.category.toLowerCase().includes(q)
    );
  }, [searchQuery, resources]);

  const totalCount = resources.length;

  return (
    <div className="flex-1" data-testid="awesome-homelab-page">
      <div className="bg-gradient-to-b from-primary/5 via-primary/2 to-transparent border-b">
        <div className="container mx-auto px-4 py-16 md:py-24 max-w-5xl text-center">
          <Badge variant="outline" className="mb-4 text-primary border-primary/30">
            <Star className="w-3 h-3 mr-1" />
            {totalCount}+ Curated Resources
          </Badge>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            All Resources
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            The most comprehensive homelab resource directory on the internet.
            Communities, software, hardware, YouTube channels, podcasts, tutorials, and
            everything else you need to build, run, and grow your homelab.
          </p>

          <div className="relative max-w-xl mx-auto mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              data-testid="input-search-awesome"
              placeholder="Search all resources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 text-base rounded-full border-2"
            />
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const count = resources.filter((r) => r.category === s.category).length;
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full bg-muted/50 hover:bg-muted transition-colors"
                  data-testid={`nav-${s.id}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{s.category}</span>
                  <span className="text-muted-foreground">({count})</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="space-y-10">
          {filteredSections.map((section) => {
            const sectionResources = searchQuery.trim()
              ? filteredResources.filter((r) => r.category === section.category)
              : resources.filter((r) => r.category === section.category);

            if (searchQuery.trim() && sectionResources.length === 0) return null;

            return (
              <Section
                key={section.id}
                section={section}
                resources={sectionResources}
              />
            );
          })}
        </div>

        {isLoading && (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">Loading resources...</p>
          </div>
        )}

        <div className="mt-16 rounded-xl border bg-muted/30 p-8 md:p-12 text-center">
          <h2 className="text-2xl font-bold mb-3">Want to contribute?</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
            Know a great homelab resource that's missing from this list? We're always looking to expand
            this directory. Reach out and let us know!
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href="mailto:info@homelabber.info">
              <Button data-testid="button-suggest-resource">
                Suggest a Resource
              </Button>
            </a>
            <Link href="/guides">
              <Button variant="outline" data-testid="button-read-guides">
                <BookOpen className="w-4 h-4 mr-2" />
                Read Our Guides
              </Button>
            </Link>
            <a href="https://buymeacoffee.com/pfyffer" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" data-testid="button-support">
                <Coffee className="w-4 h-4 mr-2" />
                Support Us
              </Button>
            </a>
          </div>
        </div>

        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>
            Last updated: {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })} ·{" "}
            {totalCount} resources across {SECTIONS.length} categories
          </p>
          <p className="mt-1">
            Curated by{" "}
            <a href="https://homelabber.info" className="text-primary hover:underline">
              Homelabber.info
            </a>{" "}
            — The Directory for Homelabbers
          </p>
        </div>
      </div>

      {showBackToTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 p-3 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all z-50"
          data-testid="button-back-to-top"
          aria-label="Back to top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
