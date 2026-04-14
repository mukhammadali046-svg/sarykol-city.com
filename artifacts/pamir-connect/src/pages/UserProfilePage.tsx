import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Loader2, UserPlus, UserCheck, UserMinus, MapPin, Building, MessageCircle, Trophy, FileText } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import PostCard from "@/components/PostCard";

function getAvatar(p: any) {
  return p?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.name || "user"}`;
}

const UserProfilePage = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [, params] = useRoute("/user/:id");
  const userId = params?.id;

  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [friendship, setFriendship] = useState<{ status: string; id?: string; isRequester?: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!userId) return;
    if (userId === user?.id) { navigate("/profile"); return; }

    const load = async () => {
      setLoading(true);
      try {
        const [prof, ps, st, fr] = await Promise.all([
          api.profiles.get(userId),
          api.posts.listByAuthor(userId, user?.id),
          api.profiles.stats(userId),
          user ? api.friends.status(user.id, userId) : Promise.resolve(null),
        ]);
        setProfile(prof);
        setPosts(ps);
        setStats(st);
        setFriendship(fr);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId, user?.id]);

  const handleAddFriend = async () => {
    if (!user || !userId) return;
    setActionLoading(true);
    try {
      await api.friends.sendRequest(user.id, userId);
      setFriendship({ status: "pending", isRequester: true });
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveFriend = async () => {
    if (!friendship?.id) return;
    setActionLoading(true);
    try {
      await api.friends.remove(friendship.id, user!.id);
      setFriendship({ status: "none" });
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMessage = async () => {
    if (!user || !userId) return;
    try {
      await api.threads.create({ user1Id: user.id, user2Id: userId });
      navigate("/messages");
    } catch {
      navigate("/messages");
    }
  };

  const handleDeletePost = (postId: string) => {
    setPosts(ps => ps.filter(p => p.id !== postId));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-lg">
        <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
          <button onClick={() => navigate(-1 as any)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
        </header>
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-lg">
        <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
          <button onClick={() => navigate(-1 as any)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
        </header>
        <div className="flex flex-col items-center py-20 text-muted-foreground">
          <p>Пользователь не найден</p>
        </div>
      </div>
    );
  }

  const isFriend = friendship?.status === "accepted";
  const isPending = friendship?.status === "pending";

  return (
    <div className="mx-auto max-w-lg">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1 as any)} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <img src={getAvatar(profile)} alt={profile.name} className="h-8 w-8 rounded-full bg-muted object-cover" />
          <span className="font-display font-semibold text-sm truncate">{profile.name}</span>
        </div>
      </header>

      <div className="p-4 space-y-4">
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="h-20 bg-gradient-to-br from-primary/20 via-primary/5 to-accent/15" />
          <div className="px-5 pb-5">
            <div className="flex items-end justify-between -mt-10 mb-3">
              <img src={getAvatar(profile)} alt={profile.name} className="h-20 w-20 rounded-2xl bg-muted object-cover ring-4 ring-card shadow-md" />
              <div className="flex gap-2">
                {user && (
                  <button
                    onClick={handleMessage}
                    className="flex items-center gap-1.5 rounded-xl bg-secondary border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Написать
                  </button>
                )}
                {user && !isFriend && !isPending && (
                  <button
                    onClick={handleAddFriend}
                    disabled={actionLoading}
                    className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 transition-opacity"
                  >
                    {actionLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                    Добавить
                  </button>
                )}
                {isPending && (
                  <span className="flex items-center gap-1.5 rounded-xl bg-secondary border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    <UserMinus className="h-3.5 w-3.5" /> Запрос отправлен
                  </span>
                )}
                {isFriend && friendship?.id && (
                  <button
                    onClick={handleRemoveFriend}
                    disabled={actionLoading}
                    className="flex items-center gap-1.5 rounded-xl bg-primary/10 border border-primary/20 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-destructive/10 hover:text-destructive hover:border-destructive/20 transition-colors"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> В друзьях
                  </button>
                )}
              </div>
            </div>

            <h2 className="font-display text-xl font-bold text-card-foreground">{profile.name}</h2>

            <div className="mt-1.5 space-y-1">
              {profile.institution && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Building className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{profile.institution}</span>
                </div>
              )}
              {profile.city && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{profile.city}</span>
                </div>
              )}
            </div>

            {profile.bio && <p className="text-sm text-muted-foreground mt-2.5 leading-relaxed">{profile.bio}</p>}

            <div className="mt-3 flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-amber-600 bg-amber-50 rounded-xl px-3 py-1.5">
                <Trophy className="h-3.5 w-3.5" />
                <span className="font-display font-bold text-xs">{profile.rating || 0} очков</span>
              </div>
              {stats && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  <span className="text-xs">{stats.posts} постов</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-display font-semibold text-sm text-foreground mb-3">Публикации</h3>
          {posts.length === 0 ? (
            <div className="text-center py-10 rounded-xl border border-dashed border-border text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Нет публикаций</p>
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map(post => (
                <PostCard key={post.id} post={post} onDelete={handleDeletePost} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfilePage;
