import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { postsTable, commentsTable, likesTable, profilesTable } from "@workspace/db/schema";
import { eq, desc, sql, and } from "drizzle-orm";

const router: IRouter = Router();

async function enrichPost(post: typeof postsTable.$inferSelect, userId?: string) {
  const [author] = await db.select({
    id: profilesTable.id,
    name: profilesTable.name,
    avatarUrl: profilesTable.avatarUrl,
    badge: profilesTable.badge,
    city: profilesTable.city,
    institution: profilesTable.institution,
  }).from(profilesTable).where(eq(profilesTable.id, post.authorId));

  const [{ count: likesCount }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(likesTable)
    .where(eq(likesTable.postId, post.id));

  const liked = userId
    ? (await db.select().from(likesTable).where(and(eq(likesTable.postId, post.id), eq(likesTable.userId, userId)))).length > 0
    : false;

  const comments = await db.select().from(commentsTable).where(eq(commentsTable.postId, post.id)).orderBy(commentsTable.createdAt);
  const enrichedComments = await Promise.all(
    comments.map(async (c) => {
      const [commentAuthor] = await db.select({
        id: profilesTable.id,
        name: profilesTable.name,
        avatarUrl: profilesTable.avatarUrl,
      }).from(profilesTable).where(eq(profilesTable.id, c.authorId));
      return { id: c.id, author: commentAuthor || null, text: c.text, createdAt: c.createdAt };
    })
  );

  return {
    id: post.id,
    author: author || null,
    content: post.content,
    imageUrl: post.imageUrl,
    mediaUrl: (post as any).mediaUrl,
    mediaType: (post as any).mediaType,
    groupId: post.groupId,
    likes: Number(likesCount ?? 0),
    liked,
    comments: enrichedComments,
    createdAt: post.createdAt,
  };
}

router.get("/posts", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 50);
    const offset = Number(req.query.offset) || 0;
    const userId = req.query.userId as string | undefined;
    const authorId = req.query.authorId as string | undefined;
    const groupId = req.query.groupId as string | undefined;

    let query = db.select().from(postsTable).$dynamic();

    if (authorId) {
      query = query.where(eq(postsTable.authorId, authorId));
    } else if (groupId) {
      query = query.where(eq(postsTable.groupId, groupId));
    }

    query = query.orderBy(desc(postsTable.createdAt)).limit(limit).offset(offset);
    const posts = await query;
    const enriched = await Promise.all(posts.map((p) => enrichPost(p, userId)));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/posts", async (req, res) => {
  try {
    const { authorId, content, imageUrl, mediaUrl, mediaType, groupId } = req.body;
    if (!authorId || (!content && !imageUrl && !mediaUrl)) {
      return res.status(400).json({ error: "authorId и контент обязательны" });
    }
    const [post] = await db.insert(postsTable)
      .values({ authorId, content: content || "", imageUrl: imageUrl || mediaUrl || null, groupId })
      .returning();
    const enriched = await enrichPost(post, authorId);

    try {
      const { notifyFriends } = await import("../services/notifications");
      const [author] = await db.select().from(profilesTable).where(eq(profilesTable.id, authorId));
      const preview = (content || "").slice(0, 60);
      await notifyFriends({
        authorId,
        type: "post",
        relatedId: post.id,
        text: `Новый пост от ${author?.name || "друга"}${preview ? `: ${preview}` : ""}`,
      });
    } catch (e) { console.error("[notify post]", e); }

    res.status(201).json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/posts/:id", async (req, res) => {
  try {
    const userId = req.query.userId as string | undefined;
    const [post] = await db.select().from(postsTable).where(eq(postsTable.id, req.params.id));
    if (!post) return res.status(404).json({ error: "Пост не найден" });
    const enriched = await enrichPost(post, userId);
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/posts/:id", async (req, res) => {
  try {
    const { userId } = req.body;
    const [post] = await db.select().from(postsTable).where(eq(postsTable.id, req.params.id));
    if (!post) return res.status(404).json({ error: "Пост не найден" });
    if (userId && post.authorId !== userId) return res.status(403).json({ error: "Нет прав" });
    await db.delete(postsTable).where(eq(postsTable.id, req.params.id));
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/posts/:id/likes", async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "userId обязателен" });
    const inserted = await db.insert(likesTable).values({ postId: req.params.id, userId }).onConflictDoNothing().returning();
    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, req.params.id));
    if (inserted.length > 0) {
      try {
        const { createNotification } = await import("../services/notifications");
        const [post] = await db.select().from(postsTable).where(eq(postsTable.id, req.params.id));
        const [liker] = await db.select().from(profilesTable).where(eq(profilesTable.id, userId));
        if (post) {
          await createNotification({
            userId: post.authorId,
            type: "like",
            fromUserId: userId,
            relatedId: post.id,
            text: `${liker?.name || "Кто-то"} лайкнул ваш пост`,
          });
        }
      } catch (e) { console.error("[notify like]", e); }
    }
    res.json({ likes: Number(count), liked: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/posts/:id/likes", async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "userId обязателен" });
    await db.delete(likesTable).where(and(eq(likesTable.postId, req.params.id), eq(likesTable.userId, userId)));
    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, req.params.id));
    res.json({ likes: Number(count), liked: false });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/posts/:id/comments", async (req, res) => {
  try {
    const comments = await db.select().from(commentsTable).where(eq(commentsTable.postId, req.params.id)).orderBy(commentsTable.createdAt);
    const enriched = await Promise.all(
      comments.map(async (c) => {
        const [author] = await db.select({
          id: profilesTable.id,
          name: profilesTable.name,
          avatarUrl: profilesTable.avatarUrl,
        }).from(profilesTable).where(eq(profilesTable.id, c.authorId));
        return { id: c.id, author: author || null, text: c.text, createdAt: c.createdAt };
      })
    );
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/posts/:id/comments", async (req, res) => {
  try {
    const { authorId, text } = req.body;
    if (!authorId || !text) return res.status(400).json({ error: "authorId и text обязательны" });
    const [comment] = await db.insert(commentsTable).values({ postId: req.params.id, authorId, text }).returning();
    const [author] = await db.select({
      id: profilesTable.id,
      name: profilesTable.name,
      avatarUrl: profilesTable.avatarUrl,
    }).from(profilesTable).where(eq(profilesTable.id, authorId));

    try {
      const { createNotification } = await import("../services/notifications");
      const [post] = await db.select().from(postsTable).where(eq(postsTable.id, req.params.id));
      if (post) {
        const preview = text.length > 50 ? text.slice(0, 50) + "…" : text;
        await createNotification({
          userId: post.authorId,
          type: "comment",
          fromUserId: authorId,
          relatedId: post.id,
          text: `${author?.name || "Кто-то"} прокомментировал ваш пост: ${preview}`,
        });
      }
    } catch (e) { console.error("[notify comment]", e); }

    res.status(201).json({ id: comment.id, author: author || null, text: comment.text, createdAt: comment.createdAt });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
