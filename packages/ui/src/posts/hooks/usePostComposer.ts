'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rpcErrorMessage } from '../../molecules/rpcError';
import { usePostsContext } from '../PostsProvider';
import { useCreatePost, usePostingStatus, useUpdatePost } from './postsApi';
import { POST_ERRORS } from '../schema/copy';
import {
  DEFAULT_MEDIA_LIMITS,
  POST_MAX_BODY,
  POST_MAX_MEDIA,
  draftKey,
  mediaProblem,
  readImageMeta,
  readVideoMeta,
} from '../schema/media';
import type { DraftMedia, Post, PostAuthor, PostIdentity } from '../types';

export type ComposerMode =
  | { kind: 'new' }
  | { kind: 'quote'; post: Post }
  | { kind: 'edit'; post: Post };

const EMBED_RE = /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)\//i;

/**
 * Everything the composer holds: who is posting, the words, the files, an
 * optional YouTube/Vimeo link and category, and the submit. Files are checked
 * in the browser first (type, size, video length) so nobody waits for a
 * 100 MB upload to be told it was too long.
 */
export function usePostComposer({
  open,
  mode,
  onDone,
}: {
  open: boolean;
  mode: ComposerMode;
  onDone: (post: Post) => void;
}) {
  const { portal, defaultIdentity, notify } = usePostsContext();
  const status = usePostingStatus();
  const create = useCreatePost();
  const update = useUpdatePost();

  const editing = mode.kind === 'edit' ? mode.post : null;
  const [identity, setIdentity] = useState<PostIdentity>(defaultIdentity);
  const [body, setBody] = useState('');
  const [media, setMedia] = useState<DraftMedia[]>([]);
  const [embedUrl, setEmbedUrl] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [problem, setProblem] = useState<string | null>(null);
  const mediaRef = useRef<DraftMedia[]>([]);
  mediaRef.current = media;

  // Reset whenever the dialog opens. Keyed on the post's id, not the object:
  // a like landing while someone edits re-renders the post, and must not wipe
  // what they have typed.
  const editingRef = useRef(editing);
  editingRef.current = editing;
  const editingId = editing?.id ?? null;
  useEffect(() => {
    if (!open) return;
    const post = editingRef.current;
    setIdentity(post ? post.author.kind : defaultIdentity);
    setBody(post?.body ?? '');
    setEmbedUrl(post?.embed_url ?? '');
    setCategoryId(post?.category?.id ?? '');
    setMedia([]);
    setProblem(null);
  }, [open, editingId, defaultIdentity]);

  // Free the preview blobs when files leave the composer.
  useEffect(
    () => () => {
      for (const m of mediaRef.current) URL.revokeObjectURL(m.previewUrl);
    },
    [],
  );

  const identities: PostAuthor[] = useMemo(() => {
    const all = status.data?.identities ?? [];
    const allowed: PostIdentity[] =
      portal === 'admin' ? ['sinnapi'] : portal === 'vendor' ? ['vendor', 'person'] : ['person'];
    return all.filter((a) => allowed.includes(a.kind));
  }, [status.data, portal]);

  const limits = status.data ?? DEFAULT_MEDIA_LIMITS;
  const restriction = status.data?.restriction ?? null;
  const restricted = !!restriction && restriction.scope !== 'comments';
  const atLimit =
    !!status.data &&
    identity !== 'sinnapi' &&
    mode.kind !== 'edit' &&
    status.data.posts_today >= status.data.posts_limit;

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      const room = POST_MAX_MEDIA - mediaRef.current.length;
      if (list.length > room)
        setProblem(`You can add up to ${POST_MAX_MEDIA} photos and videos to one post.`);
      const accepted: DraftMedia[] = [];
      for (const file of list.slice(0, Math.max(room, 0))) {
        const previewUrl = URL.createObjectURL(file);
        const isVideo = file.type.startsWith('video/');
        const meta = isVideo
          ? await readVideoMeta(previewUrl)
          : { ...(await readImageMeta(previewUrl)), duration: null };
        const why = mediaProblem(file, meta.duration, limits);
        if (why) {
          URL.revokeObjectURL(previewUrl);
          setProblem(why);
          continue;
        }
        accepted.push({
          key: draftKey(),
          file,
          type: isVideo ? 'video' : 'image',
          previewUrl,
          duration: meta.duration,
          width: meta.width,
          height: meta.height,
          alt: '',
        });
      }
      if (accepted.length) setMedia((prev) => [...prev, ...accepted]);
    },
    [limits],
  );

  const removeMedia = useCallback((key: string) => {
    setMedia((prev) => {
      const gone = prev.find((m) => m.key === key);
      if (gone) URL.revokeObjectURL(gone.previewUrl);
      return prev.filter((m) => m.key !== key);
    });
  }, []);

  const setAlt = useCallback((key: string, alt: string) => {
    setMedia((prev) => prev.map((m) => (m.key === key ? { ...m, alt: alt.slice(0, 300) } : m)));
  }, []);

  const trimmed = body.trim();
  const embed = embedUrl.trim();
  const embedInvalid = embed !== '' && !EMBED_RE.test(embed);
  const hasVideo = media.some((m) => m.type === 'video') || embed !== '';
  const empty =
    mode.kind === 'quote'
      ? trimmed === ''
      : trimmed === '' &&
        media.length === 0 &&
        embed === '' &&
        !(editing && editing.media.length > 0);
  const pending = create.isPending || update.isPending;
  const canSubmit =
    !empty && !embedInvalid && body.length <= POST_MAX_BODY && !pending && !restricted && !atLimit;

  const submit = useCallback(() => {
    setProblem(null);
    const onError = (e: unknown) => setProblem(rpcErrorMessage(e, POST_ERRORS));
    const onSuccess = (post: Post) => {
      if (post.status === 'held') {
        notify.info('Posted. It will appear for everyone once Sinnapi has checked it.');
      } else {
        notify.success(editing ? 'Post updated.' : 'Posted.');
      }
      onDone(post);
    };
    if (editing) {
      update.mutate(
        { id: editing.id, body: trimmed, embedUrl: embed || null, categoryId: categoryId || null },
        { onSuccess, onError },
      );
    } else {
      create.mutate(
        {
          as: identity,
          body: trimmed,
          media,
          embedUrl: embed || null,
          categoryId: categoryId || null,
          quoteOf: mode.kind === 'quote' ? mode.post.id : null,
        },
        { onSuccess, onError },
      );
    }
  }, [editing, update, create, trimmed, embed, categoryId, identity, media, mode, notify, onDone]);

  return {
    status,
    identities,
    identity,
    setIdentity,
    body,
    setBody,
    media,
    addFiles,
    removeMedia,
    setAlt,
    embedUrl,
    setEmbedUrl,
    embedInvalid,
    categoryId,
    setCategoryId,
    problem,
    setProblem,
    restriction,
    restricted,
    atLimit,
    hasVideo,
    pending,
    canSubmit,
    submit,
    editing,
  };
}
