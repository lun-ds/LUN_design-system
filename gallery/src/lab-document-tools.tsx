import type { ComponentProps } from 'react';
import { Button, EmptyState, Icon, IconButton, Select, type IconName } from '@lun-ds/ui';
import { htmlText, PARAGRAPH_OPTIONS, type ParagraphOption, type PaperPoint } from './lab-paper';
import type { useWriting } from './lab-writing';

type Writing = ReturnType<typeof useWriting>;
type Choices = ComponentProps<typeof Select>['choices'];
const option = (id: string, label: string) => ({ id, label });
type Field = Exclude<ParagraphOption, 'align' | 'list'>;
const LABELS: Record<Field, string> = {
  family: 'Typeface',
  size: 'Font size',
  leading: 'Line spacing',
  space: 'Space after',
  indent: 'Indentation',
};
const options: Record<Field, Choices> = {
  family: [option('default', 'DINish'), option('serif', 'Serif'), option('mono', 'Monospace')],
  size: [
    option('default', 'Default'),
    ...PARAGRAPH_OPTIONS.size.slice(1).map((id) => option(id, `${id} pt`)),
  ],
  leading: [
    option('default', 'Default'),
    option('1', 'Single'),
    option('1.5', '1.5 lines'),
    option('2', 'Double'),
  ],
  space: [
    option('default', 'Default'),
    option('0', 'None'),
    option('0.5', '0.5 em'),
    option('1.25', '1.25 em'),
    option('2', '2 em'),
  ],
  indent: [
    option('default', 'None'),
    option('1', 'Level 1'),
    option('2', 'Level 2'),
    option('3', 'Level 3'),
  ],
};

const emphasis = [
  { id: 'bold', label: 'Bold' },
  { id: 'italic', label: 'Italic' },
  { id: 'underline', label: 'Underline' },
] as const;

const alignments: readonly { id: string; label: string; icon: IconName }[] = [
  { id: 'default', label: 'Align left', icon: 'align-left' },
  { id: 'center', label: 'Align center', icon: 'align-center' },
  { id: 'end', label: 'Align right', icon: 'align-right' },
  { id: 'justify', label: 'Justify', icon: 'align-left-justified' },
];

const lists = [
  { id: 'bullet', label: 'Bulleted list', icon: 'list' },
  { id: 'number', label: 'Numbered list', icon: 'list-numbers' },
] as const;

export function TypeTools({ writing }: { writing: Writing }) {
  return (
    <div className="paper-inspector-controls">
      <div className="paper-typography">
        {(['family', 'size'] as const).map((key) => (
          <Select
            key={key}
            label={LABELS[key]}
            showLabel
            choices={options[key]}
            value={writing.inlineType[key] ?? writing.selected?.format?.[key] ?? 'default'}
            onChange={(id) => writing.setTypeface(key, id)}
          />
        ))}
      </div>
      <div className="paper-actions" role="group" aria-label="Emphasis">
        {emphasis.map(({ id, label }) => (
          <IconButton
            key={id}
            icon={id}
            label={label}
            variant={writing.marks[id] ? 'solid' : 'ghost'}
            aria-pressed={writing.marks[id]}
            onPress={() => writing.format(id)}
          />
        ))}
      </div>
    </div>
  );
}

export function ParagraphTools({ writing }: { writing: Writing }) {
  const format = writing.selected?.format;
  return (
    <div className="paper-inspector-controls">
      <Select
        label="Paragraph style"
        showLabel
        value={writing.selected?.tag ?? 'p'}
        choices={[option('p', 'Body'), option('h2', 'Heading'), option('h3', 'Subheading')]}
        onChange={(id) => writing.setParagraph('tag', id)}
      />
      <div className="paper-paragraph-actions">
        <div className="paper-actions" role="group" aria-label="Alignment">
          {alignments.map(({ id, label, icon }) => {
            const pressed = (format?.align ?? 'default') === id;
            return (
              <IconButton
                key={id}
                icon={icon}
                label={label}
                variant={pressed ? 'solid' : 'ghost'}
                aria-pressed={pressed}
                onPress={() => writing.setParagraph('align', id)}
              />
            );
          })}
        </div>
        <div className="paper-actions" role="group" aria-label="Lists">
          {lists.map(({ id, label, icon }) => {
            const pressed = format?.list === id;
            return (
              <IconButton
                key={id}
                icon={icon}
                label={label}
                variant={pressed ? 'solid' : 'ghost'}
                aria-pressed={pressed}
                onPress={() => writing.setParagraph('list', pressed ? 'default' : id)}
              />
            );
          })}
        </div>
      </div>
      <div className="paper-fields">
        {(['leading', 'space'] as const).map((key) => (
          <Select
            key={key}
            label={LABELS[key]}
            showLabel
            choices={options[key]}
            value={format?.[key] ?? 'default'}
            onChange={(id) => writing.setParagraph(key, id)}
          />
        ))}
      </div>
      <div className="paper-fields">
        <Select
          label={LABELS.indent}
          showLabel
          choices={options.indent}
          value={format?.indent ?? 'default'}
          onChange={(id) => writing.setParagraph('indent', id)}
        />
        <Button
          className="paper-start-button"
          variant="text"
          onPress={() => writing.format('break')}
        >
          <Icon name="page-break" /> Page break
        </Button>
      </div>
    </div>
  );
}

export function Outline({
  writing,
  jump,
}: {
  writing: Writing;
  jump: (point: PaperPoint, length?: number) => void;
}) {
  const headings = writing.blocks.filter(
    ({ tag, html }) => (tag === 'h2' || tag === 'h3') && htmlText(html).trim(),
  );
  return (
    <div className="paper-inspector-controls">
      {headings.length ? (
        headings.map(({ id, tag, html }) => (
          <Button
            key={id}
            variant="text"
            className={`paper-start-button${tag === 'h3' ? ' paper-outline-sub' : ''}`}
            onPress={() => jump({ id, offset: 0 })}
          >
            {htmlText(html)}
          </Button>
        ))
      ) : (
        <EmptyState title="No headings" />
      )}
      <small>
        {
          writing.blocks
            .map(({ html }) => htmlText(html))
            .join(' ')
            .trim()
            .split(/\s+/)
            .filter(Boolean).length
        }{' '}
        words
      </small>
    </div>
  );
}
