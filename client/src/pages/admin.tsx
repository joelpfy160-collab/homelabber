import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { queryClient, apiRequest, getQueryFn, clearAdminToken } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Resource } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, LogOut, Search, Key, FileText, MousePointerClick, TrendingUp, CalendarDays, Globe, BarChart2 } from "lucide-react";
import { Link } from "wouter";

const CATEGORIES = [
  "Communities",
  "Directories",
  "Operating Systems",
  "Self-Hosted Apps",
  "YouTube",
  "Podcasts",
  "Learning",
  "Hardware",
  "Review Sites",
];

const ICONS = ["globe", "server", "cpu", "monitor", "youtube", "podcast", "book", "hard-drive", "star", "link", "users", "code"];

function ResourceForm({
  resource,
  onSave,
  onCancel,
  isPending,
}: {
  resource?: Resource;
  onSave: (data: any) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState(resource?.title || "");
  const [url, setUrl] = useState(resource?.url || "");
  const [description, setDescription] = useState(resource?.description || "");
  const [category, setCategory] = useState(resource?.category || "");
  const [subcategory, setSubcategory] = useState(resource?.subcategory || "");
  const [icon, setIcon] = useState(resource?.icon || "globe");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title,
      url,
      description,
      category,
      subcategory: subcategory || null,
      icon,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="form-title">Title</Label>
        <Input
          id="form-title"
          data-testid="input-resource-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Resource title"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="form-url">URL</Label>
        <Input
          id="form-url"
          data-testid="input-resource-url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="form-description">Description</Label>
        <Textarea
          id="form-description"
          data-testid="input-resource-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of this resource"
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory} required>
            <SelectTrigger data-testid="select-category">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Icon</Label>
          <Select value={icon} onValueChange={setIcon}>
            <SelectTrigger data-testid="select-icon">
              <SelectValue placeholder="Select icon" />
            </SelectTrigger>
            <SelectContent>
              {ICONS.map((ic) => (
                <SelectItem key={ic} value={ic}>
                  {ic}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="form-subcategory">Subcategory (optional)</Label>
        <Input
          id="form-subcategory"
          data-testid="input-resource-subcategory"
          value={subcategory}
          onChange={(e) => setSubcategory(e.target.value)}
          placeholder="e.g. Top 15 for Beginners"
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel">
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || !category} data-testid="button-save-resource">
          {isPending ? "Saving..." : resource ? "Update" : "Add Resource"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function Admin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | undefined>();
  const [deleteConfirm, setDeleteConfirm] = useState<Resource | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [baselineInput, setBaselineInput] = useState("");

  const { data: admin, isLoading: authLoading } = useQuery<{ username: string } | null>({
    queryKey: ["/api/admin/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    staleTime: 0,
  });

  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ["/api/resources"],
    enabled: !!admin,
  });

  const { data: analytics } = useQuery<{ total: number; today: number; thisWeek: number; topPages: { path: string; count: number }[] }>({
    queryKey: ["/api/admin/analytics"],
    enabled: !!admin,
    refetchInterval: 30000,
  });

  const { data: siteStats } = useQuery<{
    guidesTotal: number;
    resourcesTotal: number;
    resourcesByCategory: Record<string, number>;
    ttciVisits: number | null;
    ttciTraffic: {
      daily: { date: string; pageviews: number; visitors: number; zh: number }[];
      totalPageviews: number;
      totalVisitors: number;
      totalZh: number;
    } | null;
  }>({
    queryKey: ["/api/admin/site-stats"],
    enabled: !!admin,
    refetchInterval: 30000,
  });

  const { data: settings } = useQuery<{ baselineHits: number }>({
    queryKey: ["/api/admin/settings"],
    enabled: !!admin,
  });

  const baselineMutation = useMutation({
    mutationFn: (baselineHits: number) => apiRequest("POST", "/api/admin/settings", { baselineHits }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      setBaselineInput("");
      toast({ title: "Baseline hit count saved", description: "The report will now include historical hits." });
    },
    onError: () => {
      toast({ title: "Failed to save baseline", variant: "destructive" });
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/resources", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      setDialogOpen(false);
      toast({ title: "Resource added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add resource", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      apiRequest("PATCH", `/api/admin/resources/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      setDialogOpen(false);
      setEditingResource(undefined);
      toast({ title: "Resource updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update resource", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/resources/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      setDeleteConfirm(null);
      toast({ title: "Resource deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete resource", variant: "destructive" });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      apiRequest("POST", "/api/admin/change-password", data),
    onSuccess: () => {
      setPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      toast({ title: "Password changed successfully" });
    },
    onError: () => {
      toast({ title: "Failed to change password. Check your current password.", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!authLoading && !admin) {
      setLocation("/admin/login");
    }
  }, [authLoading, admin, setLocation]);

  const handleLogout = async () => {
    await apiRequest("POST", "/api/admin/logout");
    clearAdminToken();
    queryClient.invalidateQueries({ queryKey: ["/api/admin/me"] });
    setLocation("/admin/login");
  };

  if (authLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!admin) {
    return null;
  }

  const filteredResources = resources.filter((r) => {
    const matchesSearch =
      !searchQuery ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.url.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === "all" || r.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryCounts = resources.reduce(
    (acc, r) => {
      acc[r.category] = (acc[r.category] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl" data-testid="admin-dashboard">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Manage your resource listings — {resources.length} total resources
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/stats.html" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" data-testid="link-view-report">
              <BarChart2 className="w-4 h-4 mr-2" />
              Report
            </Button>
          </a>
          <Link href="/admin/guides">
            <Button variant="outline" size="sm" data-testid="link-manage-guides">
              <FileText className="w-4 h-4 mr-2" />
              Guides
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => setPasswordDialogOpen(true)} data-testid="button-change-password">
            <Key className="w-4 h-4 mr-2" />
            Password
          </Button>
          <Button variant="outline" size="sm" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      <div className="mb-6 space-y-4" data-testid="analytics-panel">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="sm:col-span-1 border-primary/30 bg-primary/5">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/15">
                <MousePointerClick className="w-7 h-7 text-primary" />
              </div>
              <div>
                <p className="text-4xl font-bold">{analytics?.total?.toLocaleString() ?? "—"}</p>
                <p className="text-sm text-muted-foreground mt-0.5">All-Time Page Views</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-green-500/10">
                <CalendarDays className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-3xl font-bold">{analytics?.today?.toLocaleString() ?? "—"}</p>
                <p className="text-sm text-muted-foreground mt-0.5">Views Today</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-blue-500/10">
                <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-3xl font-bold">{analytics?.thisWeek?.toLocaleString() ?? "—"}</p>
                <p className="text-sm text-muted-foreground mt-0.5">Views This Week</p>
              </div>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Top Pages — All Time
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            {analytics?.topPages?.length ? (
              <div className="space-y-2">
                {analytics.topPages.map((p, i) => {
                  const max = analytics.topPages[0].count;
                  const pct = Math.round((p.count / max) * 100);
                  return (
                    <div key={p.path} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-4 shrink-0">{i + 1}</span>
                      <span className="text-sm truncate flex-1">{p.path || "/"}</span>
                      <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden shrink-0">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-sm font-semibold w-12 text-right shrink-0">{p.count.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No page views recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <div data-testid="site-stats-panel">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-orange-500/10">
                  <FileText className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{siteStats?.guidesTotal?.toLocaleString() ?? "—"}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">Guides</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-purple-500/10">
                  <Globe className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{siteStats?.resourcesTotal?.toLocaleString() ?? "—"}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">Resource Listings</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-teal-500/10">
                  <MousePointerClick className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{siteStats?.ttciVisits?.toLocaleString() ?? "—"}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">Mini-PC Buying Guide Visits</p>
                </div>
              </CardContent>
            </Card>
          </div>
          {siteStats?.resourcesByCategory && (
            <Card className="mt-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Resources by Category
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
                  {Object.entries(siteStats.resourcesByCategory)
                    .sort((a, b) => b[1] - a[1])
                    .map(([category, count]) => (
                      <div key={category} className="flex items-center justify-between gap-3">
                        <span className="text-sm truncate">{category}</span>
                        <span className="text-sm font-semibold">{count.toLocaleString()}</span>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>


        <Card data-testid="tinypc-traffic-panel">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Mini-PC Buying Guide — Daily Traffic (tinypc.homelabber.info)
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            {siteStats?.ttciTraffic ? (
              <>
                <div className="flex flex-wrap gap-x-8 gap-y-2 mb-4">
                  <div>
                    <p className="text-3xl font-bold">{siteStats.ttciVisits?.toLocaleString() ?? "—"}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">Total Visits (counter, all-time)</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold">{siteStats.ttciTraffic.totalPageviews.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">Pageviews (Umami, since Dec 12)</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold">{siteStats.ttciTraffic.totalVisitors.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">Visitors (Umami)</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold">{siteStats.ttciTraffic.totalZh.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">中文 Pageviews</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {[...siteStats.ttciTraffic.daily].reverse().map((d) => {
                    const max = Math.max(1, ...siteStats.ttciTraffic!.daily.map((x) => x.pageviews));
                    const pct = Math.round((d.pageviews / max) * 100);
                    const label = new Date(d.date + "T12:00:00").toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    });
                    return (
                      <div key={d.date} className="flex items-center gap-3">
                        <span className="text-sm w-28 shrink-0">{label}</span>
                        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-teal-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-sm font-semibold w-16 text-right shrink-0">
                          {d.pageviews.toLocaleString()} views
                        </span>
                        <span className="text-xs text-muted-foreground w-28 text-right shrink-0">
                          {d.visitors.toLocaleString()} visitors{d.zh ? ` · ${d.zh} 中文` : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Daily counts from Umami (America/New_York), EN + 中文 combined. Umami tracking started Dec 12, 2026; the counter total above goes back further.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Traffic data unavailable right now.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-2">
              <MousePointerClick className="w-4 h-4" />
              Historical Baseline Hit Count
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <p className="text-xs text-muted-foreground mb-3">
              Set this to your known all-time visit count from before this tracker was installed.
              The report will add this number to all newly tracked hits automatically.
            </p>
            <div className="flex items-center gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Current baseline</p>
                <p className="text-2xl font-bold">{settings?.baselineHits?.toLocaleString() ?? "0"}</p>
              </div>
              <div className="flex-1 flex gap-2">
                <Input
                  type="number"
                  min={0}
                  placeholder="e.g. 800"
                  value={baselineInput}
                  onChange={(e) => setBaselineInput(e.target.value)}
                  data-testid="input-baseline-hits"
                  className="flex-1"
                />
                <Button
                  onClick={() => {
                    const val = parseInt(baselineInput, 10);
                    if (!isNaN(val) && val >= 0) baselineMutation.mutate(val);
                  }}
                  disabled={baselineMutation.isPending || !baselineInput}
                  data-testid="button-save-baseline"
                >
                  {baselineMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3 mb-6">
        {CATEGORIES.map((cat) => (
          <Card
            key={cat}
            className={`cursor-pointer transition-colors ${filterCategory === cat ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}
            onClick={() => setFilterCategory(filterCategory === cat ? "all" : cat)}
          >
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold">{categoryCounts[cat] || 0}</p>
              <p className="text-xs text-muted-foreground truncate">{cat}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search"
            placeholder="Search resources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[200px]" data-testid="select-filter-category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat} ({categoryCounts[cat] || 0})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          onClick={() => {
            setEditingResource(undefined);
            setDialogOpen(true);
          }}
          data-testid="button-add-resource"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Resource
        </Button>
      </div>

      {isLoading ? (
        <p className="text-center text-muted-foreground py-12">Loading resources...</p>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">URL</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="hidden lg:table-cell">Subcategory</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredResources.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No resources found
                  </TableCell>
                </TableRow>
              ) : (
                filteredResources.map((resource) => (
                  <TableRow key={resource.id} data-testid={`row-resource-${resource.id}`}>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {resource.title}
                    </TableCell>
                    <TableCell className="hidden md:table-cell max-w-[250px] truncate text-muted-foreground">
                      {resource.url}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{resource.category}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {resource.subcategory || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingResource(resource);
                            setDialogOpen(true);
                          }}
                          data-testid={`button-edit-${resource.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm(resource)}
                          data-testid={`button-delete-${resource.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingResource ? "Edit Resource" : "Add New Resource"}
            </DialogTitle>
          </DialogHeader>
          <ResourceForm
            resource={editingResource}
            onSave={(data) => {
              if (editingResource) {
                updateMutation.mutate({ id: editingResource.id, data });
              } else {
                createMutation.mutate(data);
              }
            }}
            onCancel={() => {
              setDialogOpen(false);
              setEditingResource(undefined);
            }}
            isPending={createMutation.isPending || updateMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Resource</DialogTitle>
          </DialogHeader>
          <p>
            Are you sure you want to delete <strong>{deleteConfirm?.title}</strong>? This action
            cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)} data-testid="button-cancel-delete">
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              changePasswordMutation.mutate({ currentPassword, newPassword });
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="current-pw">Current Password</Label>
              <Input
                id="current-pw"
                data-testid="input-current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-pw">New Password</Label>
              <Input
                id="new-pw"
                data-testid="input-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPasswordDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={changePasswordMutation.isPending}>
                {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
