import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Clock, User, Loader2, Send } from "lucide-react";
import { Link } from "wouter";
import type { ForumPost, ForumReply } from "@shared/schema";
import { z } from "zod";

const replySchema = z.object({
  author: z.string().min(1, "Name is required"),
  content: z.string().min(1, "Reply content is required"),
});

export default function ForumPostPage({ id }: { id: string }) {
  const { toast } = useToast();

  const { data, isLoading } = useQuery<{ post: ForumPost; replies: ForumReply[] }>({
    queryKey: ["/api/forum/posts", id],
    queryFn: async () => {
      const res = await fetch(`/api/forum/posts/${id}`);
      if (!res.ok) throw new Error("Post not found");
      return res.json();
    },
  });

  const form = useForm<z.infer<typeof replySchema>>({
    resolver: zodResolver(replySchema),
    defaultValues: { author: "", content: "" },
  });

  const createReply = useMutation({
    mutationFn: async (values: z.infer<typeof replySchema>) => {
      const res = await apiRequest("POST", `/api/forum/posts/${id}/replies`, values);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/posts", id] });
      form.reset();
      toast({ title: "Reply posted!" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to post reply." });
    },
  });

  function formatDate(date: string | Date | null) {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  if (isLoading) {
    return (
      <div className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-8">
          <Skeleton className="h-8 w-48 mb-6" />
          <Skeleton className="h-6 w-3/4 mb-4" />
          <Skeleton className="h-32 w-full mb-4" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-8 text-center">
          <p className="text-muted-foreground mb-4" data-testid="text-post-not-found">Post not found.</p>
          <Link href="/forum">
            <Button variant="outline" data-testid="button-back-to-forum">Back to Forum</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { post, replies } = data;

  return (
    <div className="flex-1">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link href="/forum">
          <Button variant="ghost" size="sm" className="mb-6" data-testid="button-back-to-forum">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Forum
          </Button>
        </Link>

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <Badge variant="secondary">{post.category}</Badge>
            </div>
            <h1 className="text-2xl font-bold mb-4" data-testid="text-post-title">{post.title}</h1>
            <p className="whitespace-pre-wrap mb-4" data-testid="text-post-content">{post.content}</p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1" data-testid="text-post-author">
                <User className="h-3.5 w-3.5" />
                {post.author}
              </span>
              <span className="flex items-center gap-1" data-testid="text-post-date">
                <Clock className="h-3.5 w-3.5" />
                {formatDate(post.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>

        <h2 className="text-lg font-semibold mb-4" data-testid="text-replies-heading">
          Replies ({replies.length})
        </h2>

        {replies.length > 0 ? (
          <div className="space-y-3 mb-8">
            {replies.map((reply) => (
              <Card key={reply.id} data-testid={`card-reply-${reply.id}`}>
                <CardContent className="p-5">
                  <p className="mb-3 whitespace-pre-wrap" data-testid={`text-reply-content-${reply.id}`}>{reply.content}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {reply.author}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(reply.createdAt)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm mb-8" data-testid="text-no-replies">No replies yet. Be the first to respond!</p>
        )}

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Post a Reply</h3>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => createReply.mutate(data))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="author"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Name</FormLabel>
                      <FormControl>
                        <Input placeholder="HomelabFan" {...field} data-testid="input-reply-author" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reply</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Share your thoughts..."
                          className="min-h-[100px]"
                          {...field}
                          data-testid="textarea-reply-content"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={createReply.isPending} data-testid="button-submit-reply">
                  {createReply.isPending ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Posting...</>
                  ) : (
                    <><Send className="h-4 w-4 mr-2" /> Post Reply</>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
