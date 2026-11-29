import { Link } from 'react-router';
import { BookOpen, ChartLineUp, Compass, GraduationCap, Sparkle as Sparkles, UploadSimple } from '@phosphor-icons/react';
/** What the chat knows about the student's academic data, for the missing-data hints. */
export interface StudentContextSummary {
  majorCode?: string | null; cohort?: string | null; gpa?: number | null; creditsEarned?: number | null;
  hasCurriculum: boolean; hasTranscript: boolean; isLoading: boolean;
}
import { InlineAlert } from '@/shared/components/ui/InlineAlert';

const STARTER_PROMPTS = [
  {
    icon: ChartLineUp,
    title: 'Strengths & weaknesses',
    description: 'Read your transcript to find your strong and weak courses and how to improve.',
    prompt: 'Read my academic records, tell me which courses I am strong and weak in, and suggest how to raise my GPA.',
  },
  {
    icon: Compass,
    title: 'Next term courses',
    description: 'Which courses to take next, prerequisite order and a balanced credit load.',
    prompt: 'Which courses should I register for next term according to my curriculum, which prerequisites should I watch, and how should I study them?',
  },
  {
    icon: BookOpen,
    title: 'Study hard courses',
    description: 'Exam strategy, time planning and how to pass major courses.',
    prompt: 'Advise me on study methods and an effective revision plan for the hard major courses this term.',
  },
  {
    icon: GraduationCap,
    title: 'Graduation progress',
    description: 'Credits earned, academic warnings and a plan to graduate on time.',
    prompt: 'Review my credit progress and current academic standing, and advise me on a plan to graduate on time.',
  },
] as const;

export function ChatWelcomeState({
  userName,
  studentContext,
  disabled,
  onSelectPrompt,
}: {
  userName?: string | null;
  studentContext: StudentContextSummary;
  disabled: boolean;
  onSelectPrompt: (prompt: string) => void;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center py-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg bg-brand-soft text-brand-ink ring-1 ring-inset ring-brand/20">
        <Sparkles className="size-6" weight="fill" />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink-primary">
        Hi{userName ? `, ${userName}` : ''}! I'm your AI Advisor
      </h2>
      <p className="mt-1 max-w-lg text-[13px] text-ink-muted">
        Ask me about your study direction, how to approach major courses, strengths and weaknesses in your transcript, or a plan to graduate.
      </p>

      {!studentContext.isLoading && (!studentContext.hasTranscript || !studentContext.hasCurriculum) && (
        <InlineAlert tone="warning" role="status" className="mt-4 w-full items-center justify-between text-xs">
          <span>
            Your transcript or curriculum is missing. Upload it for an accurate analysis, or type your grades into the chat.
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {!studentContext.hasTranscript && (
              <Link
                to="/student/curriculum?drawer=import"
                className="inline-flex items-center gap-1 rounded-md bg-brand px-2.5 py-1.5 font-semibold text-white transition-colors hover:bg-brand-hover"
              >
                <UploadSimple className="size-3.5" /> Upload transcript
              </Link>
            )}
            {!studentContext.hasCurriculum && (
              <Link
                to="/student/curriculum-goals"
                className="inline-flex items-center gap-1 rounded-md border border-amber-600/20 bg-white px-2.5 py-1.5 font-semibold text-amber-900 transition-colors hover:bg-amber-50"
              >
                Choose major
              </Link>
            )}
          </div>
        </InlineAlert>
      )}

      <div className="mt-6 grid w-full gap-2.5 text-left sm:grid-cols-2">
        {STARTER_PROMPTS.map(({ icon: Icon, title, description, prompt }) => (
          <button
            key={title}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPrompt(prompt)}
            className="group flex items-start gap-3 rounded-lg border border-line bg-white p-3.5 text-left transition-colors hover:border-brand/50 hover:bg-brand-soft/30 disabled:opacity-50"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-ink transition-colors group-hover:bg-brand group-hover:text-white">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-primary">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
