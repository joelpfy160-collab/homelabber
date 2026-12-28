import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { queryClient, apiRequest, getQueryFn } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Guide } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Plus, Pencil, Trash2, ArrowLeft, Search, ExternalLink } from "lucide-react";

const GUIDE_CATEGORIES = ["Comparison", "Budget Build", "Hardware Guide", "Getting Started"];

function GuideForm({
  guide,
  onSave,
  onCancel,
  isPending,
}: {
  guide?: Guide;
  onSave: (data: any) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState(guide?.title || "");
  const [slug, setSlug] = useState(guide?.slug || "");
  const [metaDescription, setMetaDescription] = useState(guide?.metaDescription || "");
  const [category, setCategory] = useState(guide?.category || "");
  const [content, setContent] = useState(guide?.content || "");

  const autoSlug = (t: string) => {
    return t
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title, slug, metaDescription, category, content });
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="guide-title">Title</Label>
        <Input
          id="guide-title"
          data-testid="input-guide-title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!guide) setSlug(autoSlug(e.target.value));
          }}
          placeholder="Guide title"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="guide-slug">URL Slug</Label>
        <Input
          id="guide-slug"
          data-testid="input-guide-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="guide-url-slug"
          required
        />
        <p className="text-xs text-muted-foreground">/guides/{slug || "..."}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="guide-category">Category</Label>
        <Input
          id="guide-category"
          data-testid="input-guide-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g. Comparison, Budget Build, Getting Started"
          list="guide-categories"
          required
        />
        <datalist id="guide-categories">
          {GUIDE_CATEGORIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <div className="space-y-2">
        <Label htmlFor="guide-meta">Meta Description (SEO)</Label>
        <Textarea
          id="guide-meta"
          data-testid="input-guide-meta"
          value={metaDescription}
          onChange={(e) => setMetaDescription(e.target.value)}
          placeholder="Brief description for search engines (150-160 characters)"
          rows={2}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="guide-content">Content (Markdown)</Label>
        <Textarea
          id="guide-content"
          data-testid="input-guide-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your guide content in Markdown..."
          rows={15}
          className="font-mono text-sm"
          required
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-guide">
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || !category || !slug} data-testid="button-save-guide">
          {isPending ? "Saving..." : guide ? "Update" : "Add Guide"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function AdminGuides() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGuide, setEditingGuide] = useState<Guide | undefined>();
  const [deleteConfirm, setDeleteConfirm] = useState<Guide | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: admin, isLoading: authLoading } = useQuery<{ username: string } | null>({
    queryKey: ["/api/admin/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    staleTime: 0,
  });

  const { data: guides = [], isLoading } = useQuery<Guide[]>({
    queryKey: ["/api/guides"],
    enabled: !!admin,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/guides", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/guides"] });
      setDialogOpen(false);
      toast({ title: "Guide created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create guide", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      apiRequest("PATCH", `/api/admin/guides/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/guides"] });
      setDialogOpen(false);
      setEditingGuide(undefined);
      toast({ title: "Guide updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update guide", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/guides/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/guides"] });
      setDeleteConfirm(null);
      toast({ title: "Guide deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete guide", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!authLoading && !admin) {
      setLocation("/admin/login");
    }
  }, [authLoading, admin, setLocation]);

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

  const filteredGuides = guides.filter(
    (g) =>
      !searchQuery ||
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl" data-testid="admin-guides-page">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/admin")} data-testid="link-back-admin">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Dashboard
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">Manage Guides</h1>
          <p className="text-muted-foreground mt-1">{guides.length} guides published</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search-guides"
            placeholder="Search guides..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          onClick={() => {
            setEditingGuide(undefined);
            setDialogOpen(true);
          }}
          data-testid="button-add-guide"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Guide
        </Button>
      </div>

      {isLoading ? (
        <p className="text-center text-muted-foreground py-12">Loading guides...</p>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredGuides.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                    No guides found
                  </TableCell>
                </TableRow>
              ) : (
                filteredGuides.map((guide) => (
                  <TableRow key={guide.id} data-testid={`row-guide-${guide.id}`}>
                    <TableCell className="font-medium max-w-[250px] truncate">{guide.title}</TableCell>
                    <TableCell className="text-muted-foreground">/guides/{guide.slug}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{guide.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <a href={`/guides/${guide.slug}`} target="_blank" rel="noreferrer">
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </a>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingGuide(guide);
                            setDialogOpen(true);
                          }}
                          data-testid={`button-edit-guide-${guide.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm(guide)}
                          data-testid={`button-delete-guide-${guide.id}`}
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingGuide ? "Edit Guide" : "Add New Guide"}</DialogTitle>
          </DialogHeader>
          <GuideForm
            guide={editingGuide}
            onSave={(data) => {
              if (editingGuide) {
                updateMutation.mutate({ id: editingGuide.id, data });
              } else {
                createMutation.mutate(data);
              }
            }}
            onCancel={() => {
              setDialogOpen(false);
              setEditingGuide(undefined);
            }}
            isPending={createMutation.isPending || updateMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Guide</DialogTitle>
          </DialogHeader>
          <p>
            Are you sure you want to delete <strong>{deleteConfirm?.title}</strong>? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete-guide"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
