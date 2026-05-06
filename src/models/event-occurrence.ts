export type OccurrenceStatus =
  | 'pending'
  | 'fired'
  | 'sent'
  | 'sent_late'
  | 'skipped'
  | 'failed_after_retries'
  | 'missed';

export interface EventOccurrence {
  id: number;
  event_id: number;
  occurrence_date: string;
  scheduled_fire_at: string;
  status: OccurrenceStatus;
  fired_at: string | null;
  created_at: string;
  updated_at: string;
}

export const TERMINAL_STATUSES: OccurrenceStatus[] = [
  'sent',
  'sent_late',
  'skipped',
  'failed_after_retries',
  'missed',
];
