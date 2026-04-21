import { useState } from "react";
import { Heart, MessageCircle, Trash2, Loader2 } from "lucide-react";
import type { Post } from "@/types";
import UserBadge from "./UserBadge";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

interface PostCardProps {
  post: Post;
  onDelete?: (id: string) => void;
}

function getAvatar(p: any) {
  return p?.avatarUrl || p?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.name || "user"}`;
}

const PostCard = ({ post, onDelete }: PostCardProps) => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [liked, setLiked] = useState(post.liked);
  const [likesCount, setLikesCount] = useState(post.likes);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleLike = async () => {
    if (!user) return;
    const prev = liked;
    setLiked(!liked);
    setLikesCount(c => liked ? c - 1 : c + 1);
    try {
      if (prev) {
        const res = await api.posts.unlike(post.id, user.id);
        setLikesCount(res.likes);
      } else {
        const res = await api.posts.like(post.id, user.id);
        setLikesCount(res.likes);
      }
    } catch {
      setLiked(prev);
      setLikesCount(c => prev ? c + 1 : c - 1);
    }
  };

  const handleComment = async () => {
    if (!user || !newComment.trim() || submitting) return;
    setSubmitting(true);
    try {
      const comment = await api.posts.addComment(post.id, { authorId: user.id, text: newComment.trim() });
      setComments(c => [...c, comment]);
      setNewComment("");
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!user || deleting) return;
    setDeleting(true);
    try {
      await api.posts.delete(post.id);
      onDelete?.(post.id);
    } catch (e) {
      console.error(e);
      setDeleting(false);
    }
  };

  const goToProfile = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (post.author?.id) navigate(`/user/${post.author.id}`);
  };

  const image = (post as any).imageUrl || (post as any).image || (post as any).mediaUrl;
  const isVideo =
    (post as any).mediaType?.startsWith("video") ||
    (typeof image === "string" && /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(image));
  const isOwn = user?.id === post.author?.id;

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3 mb-3">
        <button onClick={goToProfile} className="flex-shrink-0">
          <img src={getAvatar(post.author)} alt={post.author?.name} className="h-10 w-10 rounded-full bg-muted object-cover hover:ring-2 hover:ring-primary transition-all" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <button onClick={goToProfile} className="font-display font-semibold text-sm text-card-foreground truncate hover:text-primary transition-colors">
              {post.author?.name}
            </button>
            {post.author?.badge && <UserBadge type={post.author.badge} />}
          </div>
          <span className="text-xs text-muted-foreground">
            {new Date(post.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        {isOwn && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-muted-foreground hover:text-destructive transition-colors p-1 flex-shrink-0"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        )}
      </div>

      {post.content && (
        <p className="text-sm text-card-foreground mb-3 leading-relaxed whitespace-pre-wrap">{post.content}</p>
      )}

      {image && (
        <div className="mb-3 overflow-hidden rounded-xl border border-border">
          {isVideo ? (
            <video src={image} className="w-full max-h-72 object-cover bg-muted" controls playsInline />
          ) : (
            <img src={image} alt="" className="w-full max-h-72 object-cover bg-muted" loading="lazy" />
          )}
        </div>
      )}

      <div className="flex items-center gap-4 pt-2 border-t border-border">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm transition-colors ${liked ? "text-red-500" : "text-muted-foreground hover:text-red-400"}`}
        >
          <Heart className="h-4 w-4" fill={liked ? "currentColor" : "none"} />
          <span>{likesCount}</span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{comments.length}</span>
        </button>
      </div>

      {showComments && (
        <div className="mt-3 space-y-2 pt-2 border-t border-border">
          {comments.map((comment: any) => (
            <div key={comment.id} className="flex items-start gap-2">
              <button onClick={() => comment.author?.id && navigate(`/user/${comment.author.id}`)}>
                <img src={getAvatar(comment.author)} alt="" className="h-6 w-6 rounded-full bg-muted mt-0.5 object-cover" />
              </button>
              <div>
                <button onClick={() => comment.author?.id && navigate(`/user/${comment.author.id}`)} className="text-xs font-semibold text-card-foreground hover:text-primary">
                  {comment.author?.name}
                </button>
                <p className="text-xs text-muted-foreground">{comment.text}</p>
              </div>
            </div>
          ))}
          {user && (
            <div className="flex gap-2 mt-2">
              <img src={getAvatar(user)} alt="" className="h-6 w-6 rounded-full bg-muted object-cover flex-shrink-0" />
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleComment()}
                placeholder="Написать комментарий..."
                className="flex-1 text-xs bg-secondary rounded-lg px-3 py-1.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                onClick={handleComment}
                disabled={!newComment.trim() || submitting}
                className="text-xs text-primary font-semibold disabled:opacity-40"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "ОК"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PostCard;
