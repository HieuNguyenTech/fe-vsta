export type PublishingType = 'blog' | 'event';
export type PublishingStatus = 'pending' | 'processing' | 'done' | 'failed' | 'cancelled';

/** The planned publishing of one record, as a list shows it beside the record. */
export type RecordSchedule = {
  id: string;
  runAt: string;
  status: PublishingStatus;
  lastError: string;
};

/** What the dialog asks for: an ISO time, or `null` to have none. */
export type ScheduleChange = {
  type: PublishingType;
  targetId: string;
  /** Members go through the portal, which checks that the record is theirs and approved. */
  portal: boolean;
  current: RecordSchedule | null;
  runAt: string | null;
};
