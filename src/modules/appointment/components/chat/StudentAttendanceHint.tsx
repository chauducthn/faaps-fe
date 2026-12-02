// One-line attendance note for the advisor ("joined 12 min late" / "has not joined") based on the chat log.

import { useQuery } from '@tanstack/react-query';
import { Clock } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/utils';
import { appointmentService } from '../../services/appointmentService';
import { appointmentChatKey } from '../../hooks/useAppointmentChannel';
import { studentAttendance } from '../../utils/chatAttendance';

export function StudentAttendanceHint({
  appointmentId,
  startTime,
  className,
}: {
  appointmentId: string;
  startTime: string;
  className?: string;
}) {
  // Same key as the chat panel, so an open chat shares its cached messages instead of refetching.
  const messages = useQuery({
    queryKey: appointmentChatKey(appointmentId),
    queryFn: () => appointmentService.getChatMessages(appointmentId, 'advisor'),
  });
  if (!messages.data) return null;

  const attendance = studentAttendance(messages.data, startTime);
  const text = !attendance.joined
    ? 'The student has not written in the chat.'
    : attendance.lateMinutes > 0
      ? `The student joined ${attendance.lateMinutes} min late.`
      : 'The student joined on time.';

  return (
    <p
      className={cn(
        'inline-flex items-center gap-1.5 text-xs',
        attendance.joined && attendance.lateMinutes === 0 ? 'text-ink-muted' : 'text-amber-600',
        className,
      )}
    >
      <Clock className="size-3.5 shrink-0" aria-hidden />
      {text}
    </p>
  );
}
