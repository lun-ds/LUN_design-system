import { useLayoutEffect, useRef, useState } from 'react';
import {
  Checkbox,
  EmptyState,
  StageFrame,
  StageGroup,
  StagePreview,
  StageSection,
  StageSections,
  StageTable,
  type PeekSlot,
  type RailStep,
} from '@lun-ds/ui';
import type { Review } from './lab-review';

/*
 * The Audit Stage of the review layer (RV3): Findings, Report and Project info as equal Rail parts. It reads the review's
 * one report, so the list, the preview and the saved PDF show the same checks. Opening a finding leaves the Stage for its place.
 */
const PARTS = [
  { id: 'findings', label: 'Findings', icon: 'alert-triangle' },
  { id: 'report', label: 'Report', icon: 'report' },
  { id: 'info', label: 'Project info', icon: 'info-circle' },
] as const;
type Part = (typeof PARTS)[number]['id'];

export function useAudit(
  review: Review,
  { title, info }: { title: string; info: readonly { title: string; value: string }[] },
) {
  const [part, setPart] = useState<Part | null>(null);
  const [scope, setScope] = useState(true);
  const position = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (part === 'findings' && list.current) list.current.scrollTop = position.current;
  }, [part]);
  const { report, findings } = review;

  const entry: RailStep = {
    id: 'audit',
    label: 'Audit',
    icon: 'report',
    run: () => setPart('findings'),
  };
  const steps: RailStep[] = PARTS.map((item) => ({
    ...item,
    selected: part === item.id,
    run: () => setPart(item.id),
  }));
  const commit: PeekSlot | null =
    part === 'findings'
      ? { icon: 'refresh', label: report ? 'Check again' : 'Check document', run: review.runChecks }
      : part === 'report' && report
        ? { icon: 'download', label: 'Save PDF', run: () => window.print() }
        : null;

  const stage = part && (
    <StageFrame title={PARTS.find(({ id }) => id === part)!.label}>
      {part === 'findings' && (
        <div
          className="lab-audit-table"
          ref={list}
          onScroll={(event) => {
            position.current = event.currentTarget.scrollTop;
          }}
        >
          <StageTable
            label="Findings"
            shown={
              report
                ? `Checked at ${report.at} · ${findings.length} ${findings.length === 1 ? 'finding' : 'findings'}`
                : undefined
            }
            columns={[
              { id: 'finding', label: 'Finding' },
              { id: 'where', label: 'Where' },
            ]}
            rows={findings.map((finding, index) => ({
              id: String(index),
              cells: [finding.reason, review.labelFor(finding.target)],
            }))}
            onOpen={(id) => {
              setPart(null);
              review.focusFinding(Number(id));
            }}
            empty={
              <EmptyState title={report ? 'No findings in the completed checks' : 'Not checked'}>
                {!report && 'Check document at the foot of the Peek runs the checks.'}
              </EmptyState>
            }
          />
        </div>
      )}
      {part === 'report' &&
        (report ? (
          <StagePreview
            kind="lab-audit"
            previewLabel="Report preview"
            optionsLabel="Report options"
            preview={
              <article className="lab-page lab-report-page">
                <h2>{title} · Audit report</h2>
                <p>Checked at {report.at}</p>
                <StageGroup title="Findings">
                  {findings.length ? (
                    <ul>
                      {findings.map((finding, index) => (
                        <li key={index}>
                          {finding.reason} · {review.labelFor(finding.target)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No findings in the completed checks.</p>
                  )}
                </StageGroup>
                {scope && (
                  <StageGroup title="Scope">
                    <p>{info.map(({ value }) => value).join(' · ')}</p>
                  </StageGroup>
                )}
              </article>
            }
            options={
              <StageGroup title="Report options">
                <Checkbox label="Include scope" checked={scope} onChange={setScope} />
              </StageGroup>
            }
          />
        ) : (
          <EmptyState
            title="Not checked"
            actionLabel="Go to findings"
            onAction={() => setPart('findings')}
          >
            The report shows the last completed check.
          </EmptyState>
        ))}
      {part === 'info' && (
        <StageSections>
          {info.map(({ title: name, value }) => (
            <StageSection key={name} title={name}>
              {value}
            </StageSection>
          ))}
        </StageSections>
      )}
    </StageFrame>
  );

  return {
    entry,
    steps,
    stage,
    commit,
    open: part !== null,
    show: () => setPart('findings'),
    close: () => setPart(null),
  };
}
