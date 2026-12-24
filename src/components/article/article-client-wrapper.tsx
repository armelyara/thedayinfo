'use client';

import { useEffect, useState } from 'react';
import { PublicCommentsSection } from '@/components/article/public-comments-section';
import type { Comment } from '@/lib/data-types';

interface ArticleClientWrapperProps {
  articleSlug: string;
  initialComments: Comment[];
}

export function ArticleClientWrapper({
  articleSlug,
  initialComments,
}: ArticleClientWrapperProps) {
  const [comments, setComments] = useState(initialComments);
  // Verified email is read from the signed VISITOR_COOKIE through /api/me
  // on mount. Done client-side so the parent article page can stay ISR'd:
  // reading cookies in a server component would force it dynamic.
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/me', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { email: string | null };
        if (!cancelled) setVerifiedEmail(data.email);
      } catch { /* silent: default remains "not verified" */ }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mt-12 border-t pt-8">
      <PublicCommentsSection
        articleSlug={articleSlug}
        comments={comments}
        onCommentsUpdate={setComments}
        verifiedEmail={verifiedEmail}
      />
    </div>
  );
}
