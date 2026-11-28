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
    title: 'Phân tích điểm mạnh & yếu',
    description: 'Đọc bảng điểm hiện tại để chỉ ra môn mạnh, môn yếu và cách cải thiện.',
    prompt: 'Hãy đọc dữ liệu học tập của mình, phân tích mình đang mạnh và yếu ở những môn nào và gợi ý cách cải thiện GPA.',
  },
  {
    icon: Compass,
    title: 'Định hướng môn học kỳ tới',
    description: 'Gợi ý môn nên học kỳ sau, thứ tự tiên quyết và cách cân bằng tín chỉ.',
    prompt: 'Kỳ tới mình nên đăng ký những môn nào theo khung chương trình, cần lưu ý môn tiên quyết gì và nên học như thế nào?',
  },
  {
    icon: BookOpen,
    title: 'Phương pháp học môn khó',
    description: 'Chiến lược ôn thi, phân bổ thời gian và cách qua các môn chuyên ngành.',
    prompt: 'Tư vấn cho mình phương pháp học và lộ trình ôn tập hiệu quả cho các môn chuyên ngành khó trong kỳ này.',
  },
  {
    icon: GraduationCap,
    title: 'Kiểm tra tiến độ tốt nghiệp',
    description: 'Đánh giá tín chỉ tích lũy, cảnh báo học vụ và kế hoạch ra trường đúng hạn.',
    prompt: 'Đánh giá tiến độ tín chỉ và tình trạng học tập hiện tại của mình, tư vấn kế hoạch để tốt nghiệp đúng hạn.',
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
        Xin chào{userName ? `, ${userName}` : ''}! Mình là AI Advisor của bạn
      </h2>
      <p className="mt-1 max-w-lg text-[13px] text-ink-muted">
        Hỏi mình về định hướng học tập, cách học các môn chuyên ngành, phân tích điểm mạnh/yếu từ bảng điểm hoặc lập lộ trình tốt nghiệp.
      </p>

      {!studentContext.isLoading && (!studentContext.hasTranscript || !studentContext.hasCurriculum) && (
        <InlineAlert tone="warning" role="status" className="mt-4 w-full items-center justify-between text-xs">
          <span>
            Bạn chưa có đủ dữ liệu bảng điểm/khung chương trình — hãy tải lên để AI phân tích chính xác, hoặc nhập trực tiếp điểm các môn vào khung chat.
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {!studentContext.hasTranscript && (
              <Link
                to="/student/curriculum"
                className="inline-flex items-center gap-1 rounded-md bg-brand px-2.5 py-1.5 font-semibold text-white transition-colors hover:bg-brand-hover"
              >
                <UploadSimple className="size-3.5" /> Tải bảng điểm
              </Link>
            )}
            {!studentContext.hasCurriculum && (
              <Link
                to="/student/curriculum-goals"
                className="inline-flex items-center gap-1 rounded-md border border-amber-600/20 bg-white px-2.5 py-1.5 font-semibold text-amber-900 transition-colors hover:bg-amber-50"
              >
                Chọn ngành/khóa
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
