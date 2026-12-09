import type { CSSProperties, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type JobState = 'running' | 'waiting' | 'done' | 'failed';

/** One job of the queue. The host owns the jobs: their state, their figures and every word. */
export type JobItem = {
  id: string;
  /** The icon of the kind of job. */
  icon: IconName;
  name: string;
  /** What it does and where, for example `Export PDF · Documents / Reports`. */
  detail?: string;
  /** When it started or ends, or why it stopped. */
  time: string;
  state: JobState;
  /** 0 to 100; `null` while a running job has no reliable figure. A failed job keeps the figure it stopped at. */
  value: number | null;
  /** The value in words, for a screen reader and at the end of a running row (`72 %`, `Running`, `Failed at 38 %`). */
  valueText: string;
};

/**
 * The queue of background jobs (LP2, LUN-12.47): one row per job on the block surface, the kind's icon in a well, the name above what
 * it does and when, and one slot at the end for the job's action (cancel, open, retry: the host's). The row's lower edge is the
 * progress line of LUN-12.22 across the whole row: measured, dashed while the job runs without a figure, and in the danger colour
 * where a failed job stopped. The order is the host's.
 */
export function JobQueue({
  label,
  jobs,
  renderAction,
  progressLabel,
}: {
  /** The name of the list for a screen reader. */
  label: string;
  jobs: readonly JobItem[];
  /** The action at the end of a row: a button whose words and effect the host gives. */
  renderAction?: (job: JobItem) => ReactNode;
  /** The name of a row's progress bar, for example `${name} progress`. */
  progressLabel: (job: JobItem) => string;
}) {
  return (
    <ol className="ui-job-list" aria-label={label}>
      {jobs.map((job) => (
        <li className="ui-job" key={job.id} data-state={job.state}>
          <span className="ui-job-icon">
            <Icon name={job.icon} />
          </span>
          <span className="ui-job-text">
            <strong>{job.name}</strong>
            {job.detail && <span>{job.detail}</span>}
            <span>{job.time}</span>
          </span>
          <span className="ui-job-end">
            {job.state === 'running' && job.value !== null && (
              <span className="ui-job-percent">{job.valueText}</span>
            )}
            {renderAction?.(job)}
          </span>
          <span
            className="ui-job-line"
            role="progressbar"
            aria-label={progressLabel(job)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={job.value ?? undefined}
            aria-valuetext={job.valueText}
            data-indeterminate={job.value === null || undefined}
            style={{ '--job-progress': `${job.value ?? 100}%` } as CSSProperties}
          />
        </li>
      ))}
    </ol>
  );
}
