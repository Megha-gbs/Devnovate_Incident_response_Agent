import type { Post_Mortem } from '@/types';

interface PostmortemViewProps {
  postMortem: Post_Mortem;
}

export default function PostmortemView({ postMortem }: PostmortemViewProps) {
  const authoredAt = new Date(postMortem.authoredAt);
  return (
    <div className="space-y-4">
      <section>
        <h3 className="mb-1 text-xs text-brand-muted">Root cause</h3>
        <p className="rounded-control border border-brand-border bg-brand-base p-3 font-mono text-sm leading-relaxed text-primary">{postMortem.rootCause}</p>
      </section>
      <section>
        <h3 className="mb-1 text-xs text-brand-muted">Customer and service impact</h3>
        <p className="text-sm leading-relaxed text-brand-secondary">{postMortem.impact}</p>
      </section>
      <section>
        <h3 className="mb-1 text-xs text-brand-muted">Incident timeline</h3>
        <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded-control border border-brand-border bg-brand-base p-3 font-mono text-xs leading-relaxed text-brand-secondary">{postMortem.timeline}</pre>
      </section>
      {postMortem.actionItems.length > 0 && <section>
        <h3 className="mb-2 text-xs text-brand-muted">Follow-up actions</h3>
        <ul className="space-y-2">{postMortem.actionItems.map((item, index) => <li key={`${item}-${index}`} className="rounded-control border border-brand-border bg-brand-surface-2 p-3 text-sm text-primary">{item}</li>)}</ul>
      </section>}
      <p className="border-t border-brand-border pt-3 font-mono text-xs tabular-nums text-brand-muted">
        Recorded {Number.isNaN(authoredAt.getTime()) ? 'at an unknown time' : <time dateTime={postMortem.authoredAt}>{authoredAt.toLocaleString()}</time>}
      </p>
    </div>
  );
}
