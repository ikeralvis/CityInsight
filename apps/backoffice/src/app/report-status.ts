import type { ReportStatus } from '@cityinsight/shared';
import type { Tone } from '@cityinsight/ui';

export const STATUS_TONES: Record<ReportStatus, Tone> = {
  received: 'neutral',
  in_review: 'warning',
  accepted: 'info',
  resolved: 'success',
  discarded: 'neutral',
};
