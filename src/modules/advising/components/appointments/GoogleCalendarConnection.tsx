import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, LinkSimple, ArrowSquareOut } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { appointmentService } from '../../../appointment/services/appointmentService';

const KEY = ['advisor', 'google-calendar'] as const;

export function GoogleCalendarConnection() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: appointmentService.getGoogleCalendarStatus });
  const connect = useMutation({
    mutationFn: appointmentService.connectGoogleCalendar,
    onSuccess: ({ authUrl }) => { window.location.assign(authUrl); },
    onError: () => toast.error('Google Calendar is unavailable. You can still paste a Meet link when confirming.'),
  });
  const disconnect = useMutation({
    mutationFn: appointmentService.disconnectGoogleCalendar,
    onSuccess: () => { void client.invalidateQueries({ queryKey: KEY }); toast.success('Google Calendar disconnected.'); },
    onError: () => toast.error('Could not disconnect Google Calendar.'),
  });

  if (query.isLoading || query.isError) return null;
  if (!query.data?.configured) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <span>Google Calendar is not configured. Paste a Meet link when confirming.</span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand"><CalendarCheck className="size-4" aria-hidden /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-primary">Google Calendar</p>
          <p className="truncate text-xs text-ink-muted">
            {query.data.connected
              ? `Connected as ${query.data.googleEmail}`
              : query.data.fallbackAvailable
                ? 'System Google Calendar fallback is active. Connect your own account to host on your calendar.'
                : 'Connect to create Meet links when confirming bookings.'}
          </p>
        </div>
      </div>
      {query.data.connected ? (
        <button type="button" onClick={() => disconnect.mutate()} disabled={disconnect.isPending} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-semibold text-ink-secondary hover:bg-surface-hover disabled:opacity-50"><LinkSimple className="size-3.5" />{disconnect.isPending ? 'Disconnecting…' : 'Disconnect'}</button>
      ) : (
        <button type="button" onClick={() => connect.mutate()} disabled={connect.isPending} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"><ArrowSquareOut className="size-3.5" />{connect.isPending ? 'Connecting…' : 'Connect Google Calendar'}</button>
      )}
    </div>
  );
}
