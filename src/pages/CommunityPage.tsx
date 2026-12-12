import React, { useCallback, useEffect, useState } from 'react';
import { Flag, MessageSquare, Send } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CommunityCommentRecord, CommunityPostRecord } from '../types';

export const CommunityPage: React.FC = () => {
  const { user, role, profile, signInWithGoogle } = useAuth();
  const { language } = useLanguage();
  const isOnline = useOnlineStatus();

  const [posts, setPosts] = useState<CommunityPostRecord[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommunityCommentRecord[]>>({});
  const [cropFilter, setCropFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [cropCategory, setCropCategory] = useState(PRIORITY_CROP_NAMES[0]);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [flagMsg, setFlagMsg] = useState<string | null>(null);

  const loadCommunity = useCallback(async () => {
    if (!isOnline) return;
    try {
      const pq = query(
        collection(db, 'community_posts'),
        where('isHidden', '==', false),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const pSnap = await getDocs(pq);
      const loadedPosts: CommunityPostRecord[] = pSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: data.authorId,
          authorName: data.authorName,
          authorRole: data.authorRole,
          cropCategory: data.cropCategory,
          title: data.title,
          body: data.body,
          language: data.language || 'en',
          isHidden: Boolean(data.isHidden),
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        };
      });
      setPosts(loadedPosts);

      const cq = query(
        collection(db, 'community_comments'),
        where('isHidden', '==', false),
        orderBy('createdAt', 'asc'),
        limit(100)
      );
      const cSnap = await getDocs(cq);
      const grouped: Record<string, CommunityCommentRecord[]> = {};
      for (const docSnap of cSnap.docs) {
        const data = docSnap.data();
        const rec: CommunityCommentRecord = {
          id: docSnap.id,
          postId: data.postId,
          authorId: data.authorId,
          authorName: data.authorName,
          authorRole: data.authorRole,
          body: data.body,
          isHidden: Boolean(data.isHidden),
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        };
        if (!grouped[rec.postId]) grouped[rec.postId] = [];
        grouped[rec.postId].push(rec);
      }
      setCommentsByPost(grouped);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'community_posts');
    }
  }, [isOnline]);

  useEffect(() => {
    loadCommunity();
  }, [loadCommunity]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified || !title.trim() || !body.trim()) return;
    setPosting(true);
    const postId = `post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'community_posts', postId), {
        id: postId,
        authorId: user.uid,
        authorName: (profile?.displayName || user.displayName || 'Farmer').slice(0, 100),
        authorRole: role,
        cropCategory,
        title: title.trim().slice(0, 180),
        body: body.trim().slice(0, 3000),
        language,
        isHidden: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setBody('');
      await loadCommunity();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `community_posts/${postId}`);
    } finally {
      setPosting(false);
    }
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!user || !user.emailVerified || !text) return;
    const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'community_comments', commentId), {
        id: commentId,
        postId,
        authorId: user.uid,
        authorName: (profile?.displayName || user.displayName || 'Farmer').slice(0, 100),
        authorRole: role,
        body: text.slice(0, 1500),
        isHidden: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      await loadCommunity();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `community_comments/${commentId}`);
    }
  };

  const handleReportContent = async (targetType: 'post' | 'comment', targetId: string) => {
    if (!user || !user.emailVerified) {
      setFlagMsg('Please sign in to report inappropriate community content.');
      return;
    }
    const reportId = `cflag_${Date.now()}`;
    try {
      await setDoc(doc(db, 'content_reports', reportId), {
        id: reportId,
        targetType,
        targetId,
        reporterId: user.uid,
        reason: 'Flagged by community member for moderator review',
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFlagMsg('Thank you. The item has been flagged for moderator review.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `content_reports/${reportId}`);
    }
  };

  const visiblePosts = posts.filter(
    (p) => cropFilter === 'All' || p.cropCategory.toLowerCase() === cropFilter.toLowerCase()
  );

  return (
    <DashboardLayout
      title="Farmer Community"
      subtitle="Ask agricultural questions, share field lessons, and connect across West Africa without exposing private contact details"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* New Post Form */}
        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#111C15]">Start a Discussion</h2>
          {!user ? (
            <div className="space-y-3">
              <p className="text-xs text-stone-600 leading-relaxed">
                Sign in with Google to ask questions, comment on fellow farmers’ posts, or flag spam. Only your display name is shared publicly.
              </p>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="w-full py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreatePost} className="space-y-3">
              <div>
                <label htmlFor="post-crop" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Crop Category
                </label>
                <select
                  id="post-crop"
                  value={cropCategory}
                  onChange={(e) => setCropCategory(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  {PRIORITY_CROP_NAMES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="General Farming">General Farming</option>
                </select>
              </div>
              <div>
                <label htmlFor="post-title" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Question or Topic Title
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Best spacing for intercropping cassava and cowpea?"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="post-body" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Experience or Question Details
                </label>
                <textarea
                  id="post-body"
                  rows={4}
                  required
                  minLength={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Describe your farm context or lessons learned..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={posting || !isOnline}
                className="w-full py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
              >
                {posting ? 'Publishing...' : 'Publish Discussion'}
              </button>
            </form>
          )}
        </div>

        {/* Feed */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              aria-label="Filter discussions by crop"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="All">All Crop Discussions</option>
              {PRIORITY_CROP_NAMES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="General Farming">General Farming</option>
            </select>

            {flagMsg && <span className="text-xs font-medium text-[#14532D]">{flagMsg}</span>}
          </div>

          {visiblePosts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <MessageSquare className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-stone-700">No community posts yet</p>
              <p className="mt-1 text-xs text-stone-500">
                Be the first farmer or extension officer to start a discussion.
              </p>
            </div>
          ) : (
            visiblePosts.map((post) => {
              const postComments = commentsByPost[post.id] || [];
              return (
                <article key={post.id} className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-stone-500">
                        {post.cropCategory} · {post.authorName} ({post.authorRole.replace('_', ' ')}) ·{' '}
                        {new Date(post.createdAt).toLocaleDateString()}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#111C15]">{post.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReportContent('post', post.id)}
                      className="p-2 text-stone-400 hover:text-amber-700 cursor-pointer"
                      title="Report inappropriate content"
                      aria-label="Report post"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">{post.body}</p>

                  {/* Comments */}
                  <div className="pt-4 border-t border-stone-100 space-y-3">
                    {postComments.map((c) => (
                      <div key={c.id} className="p-3 rounded-lg bg-[#FAFBF8] border border-stone-200 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#111C15]">
                            {c.authorName}{' '}
                            <span className="font-normal text-stone-500">
                              ({c.authorRole.replace('_', ' ')}) · {new Date(c.createdAt).toLocaleDateString()}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-stone-700">{c.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleReportContent('comment', c.id)}
                          className="text-stone-400 hover:text-amber-700 p-1 cursor-pointer"
                          aria-label="Report comment"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    {user && isOnline && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Write a helpful reply..."
                          className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddComment(post.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> Reply
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
