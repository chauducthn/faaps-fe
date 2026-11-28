// Links the AI advisor attached to an answer: FLM syllabus, learning-plan resources, documents,
// FAAPS pages and external pages found with Google Search. Grouped as compact cards under the reply.
import { Link } from 'react-router';
import {
  ArrowSquareOut,
  BookOpen,
  FileText,
  Globe,
  ListChecks,
  MagnifyingGlass,
  SquaresFour,
  type Icon,
} from '@phosphor-icons/react';
import type { AiChatAttachment } from '../types/ai-student';

const KIND_META: Record<string, { label: string; icon: Icon }> = {
  SYLLABUS: { label: 'Syllabus', icon: BookOpen },
  LEARNING_PLAN: { label: 'Your learning plan', icon: ListChecks },
  DOCUMENT: { label: 'Document', icon: FileText },
  PAGE: { label: 'FAAPS', icon: SquaresFour },
  WEB: { label: 'Web', icon: Globe },
  SEARCH: { label: 'Google search', icon: MagnifyingGlass },
};

const isInternal = (url: string) => url.startsWith('/') && !url.startsWith('//');
const isSafe = (url: string) => isInternal(url) || /^https?:\/\//i.test(url);

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function AttachmentCard({ attachment }: { attachment: AiChatAttachment }) {
  const meta = KIND_META[attachment.kind] ?? { label: 'Link', icon: Globe };
  const Icon = meta.icon;
  const internal = isInternal(attachment.url);
  // Grounding links go through a Google redirect, so the page title (usually its domain) says more than the host.
  const subtitle = internal
    ? attachment.description
    : attachment.kind === 'WEB' || attachment.kind === 'SEARCH'
      ? meta.label
      : hostOf(attachment.url) || attachment.description;
  const body = (
    <>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-ink">
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-medium text-ink-primary">{attachment.title}</span>
        {subtitle && <span className="block truncate text-[11px] text-ink-subtle">{subtitle}</span>}
      </span>
      {!internal && <ArrowSquareOut className="size-3.5 shrink-0 text-ink-subtle" />}
    </>
  );
  const className =
    'flex min-w-0 items-center gap-2.5 rounded-md border border-line bg-white px-2.5 py-2 transition-colors hover:border-brand/40 hover:bg-surface-hover';
  return internal ? (
    <Link to={attachment.url} className={className} title={attachment.description ?? attachment.title}>
      {body}
    </Link>
  ) : (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer noopener"
      className={className}
      title={attachment.description ?? attachment.title}
    >
      {body}
    </a>
  );
}

export function ChatAttachments({ attachments }: { attachments?: AiChatAttachment[] | null }) {
  const safe = (attachments ?? []).filter((a) => a.url && isSafe(a.url));
  if (safe.length === 0) return null;
  const fromFaaps = safe.filter((a) => a.kind !== 'WEB' && a.kind !== 'SEARCH');
  const fromWeb = safe.filter((a) => a.kind === 'WEB' || a.kind === 'SEARCH');
  return (
    <div className="mt-3 space-y-2.5 border-t border-line pt-2.5">
      {[
        { title: 'Course resources', items: fromFaaps },
        { title: 'Found on the web', items: fromWeb },
      ]
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">{group.title}</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {group.items.map((a, i) => (
                <AttachmentCard key={`${a.kind}-${a.url}-${i}`} attachment={a} />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
