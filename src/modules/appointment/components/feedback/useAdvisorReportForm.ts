// State, queries, and unified submit mutation for AdvisorReportRatingForm.

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  appointmentService,
  type AppointmentActionItem,
  type AppointmentRatingInput,
} from '../../services/appointmentService';

const EMPTY_RATING: AppointmentRatingInput = {
  overall: 0,
  criterion1: 0,
  criterion2: 0,
  criterion3: 0,
  comment: '',
};

export function useAdvisorReportForm(appointmentId: string) {
  const qc = useQueryClient();
  const report = useQuery({
    queryKey: ['appointment-report', appointmentId, 'advisor'],
    queryFn: () => appointmentService.getReport(appointmentId, 'advisor'),
  });
  const revisions = useQuery({
    queryKey: ['appointment-report-revisions', appointmentId],
    queryFn: () => appointmentService.getReportRevisions(appointmentId),
  });
  const ratings = useQuery({
    queryKey: ['appointment-rating', appointmentId, 'advisor'],
    queryFn: () => appointmentService.getRatings(appointmentId, 'advisor'),
  });

  const [summary, setSummary] = useState('');
  const [outcome, setOutcome] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [items, setItems] = useState<AppointmentActionItem[]>([]);
  const [rating, setRating] = useState<AppointmentRatingInput>(EMPTY_RATING);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  useEffect(() => {
    if (!report.data) return;
    setSummary(report.data.summary ?? '');
    setOutcome(report.data.outcome ?? '');
    setInternalNote(report.data.internalNote ?? '');
    setItems(report.data.actionItems ?? []);
  }, [report.data]);

  const alreadyRated = ratingSubmitted || Boolean(ratings.data?.myRating);
  const scores = [rating.overall, rating.criterion1, rating.criterion2, rating.criterion3];
  const allScores = scores.every((s) => s >= 1);
  const partialRating = !alreadyRated && scores.some((s) => s > 0) && !allScores;

  const submit = useMutation({
    mutationFn: async () => {
      const saved = await appointmentService.saveReport(appointmentId, {
        summary,
        outcome,
        internalNote,
        actionItems: items,
      });
      let rated = false;
      if (!alreadyRated && allScores) {
        await appointmentService.submitRating(appointmentId, 'advisor', rating);
        rated = true;
      }
      return { saved, rated };
    },
    onSuccess: ({ saved, rated }) => {
      qc.setQueryData(['appointment-report', appointmentId, 'advisor'], saved);
      qc.invalidateQueries({ queryKey: ['appointment-report-revisions', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
      if (rated) {
        setRatingSubmitted(true);
        qc.invalidateQueries({ queryKey: ['appointment-rating', appointmentId] });
      }
      toast.success(rated ? 'Consultation report and rating submitted.' : 'Consultation report saved.');
    },
    onError: () => toast.error('Could not submit the consultation report.'),
  });

  const counterpart = ratings.data?.counterpartRating;
  const counterpartSummary = counterpart
    ? `Student feedback: ${counterpart.overall}/5${counterpart.comment ? ` · ${counterpart.comment}` : ''}`
    : null;

  return {
    summary, setSummary,
    outcome, setOutcome,
    internalNote, setInternalNote,
    items, setItems,
    rating, setRating,
    alreadyRated,
    partialRating,
    counterpartSummary,
    isLoading: report.isLoading,
    revisions: revisions.data ?? [],
    isSubmitting: submit.isPending,
    submitReport: () => submit.mutate(),
  };
}
