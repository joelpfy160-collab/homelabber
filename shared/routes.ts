import { z } from 'zod';
import { insertForumPostSchema, insertForumReplySchema, resources, forumPosts, forumReplies, merchItems } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  resources: {
    list: {
      method: 'GET' as const,
      path: '/api/resources' as const,
      responses: {
        200: z.array(z.custom<typeof resources.$inferSelect>()),
      },
    },
  },
  forumPosts: {
    list: {
      method: 'GET' as const,
      path: '/api/forum/posts' as const,
      responses: {
        200: z.array(z.custom<typeof forumPosts.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/forum/posts/:id' as const,
      responses: {
        200: z.object({
          post: z.custom<typeof forumPosts.$inferSelect>(),
          replies: z.array(z.custom<typeof forumReplies.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/forum/posts' as const,
      input: insertForumPostSchema,
      responses: {
        201: z.custom<typeof forumPosts.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  forumReplies: {
    create: {
      method: 'POST' as const,
      path: '/api/forum/posts/:id/replies' as const,
      input: insertForumReplySchema.omit({ postId: true }),
      responses: {
        201: z.custom<typeof forumReplies.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  merch: {
    list: {
      method: 'GET' as const,
      path: '/api/merch' as const,
      responses: {
        200: z.array(z.custom<typeof merchItems.$inferSelect>()),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ForumPostInput = z.infer<typeof api.forumPosts.create.input>;
export type ForumReplyInput = z.infer<typeof api.forumReplies.create.input>;
