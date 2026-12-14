import { useEffect, useId, useRef, useState } from 'react';
import type { Compartment } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

/** The languages a `CodeField` knows. Each is its own optional package; `none` needs only the editor's core. */
export type CodeLanguage = 'none' | 'javascript' | 'python' | 'json';

/** What the editor is made of, loaded when a field first shows (a product that never shows one never loads it). */
async function load(language: CodeLanguage) {
  const [{ EditorView, drawSelection, keymap }, state, commands, lang, { tags }] =
    await Promise.all([
      import('@codemirror/view'),
      import('@codemirror/state'),
      import('@codemirror/commands'),
      import('@codemirror/language'),
      import('@lezer/highlight'),
    ]);
  const highlight = lang.HighlightStyle.define([
    { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword], class: 'ui-code-keyword' },
    { tag: [tags.string, tags.special(tags.string)], class: 'ui-code-string' },
    { tag: [tags.number, tags.bool, tags.null], class: 'ui-code-number' },
    {
      tag: [tags.definition(tags.variableName), tags.function(tags.variableName), tags.typeName],
      class: 'ui-code-name',
    },
    { tag: [tags.comment], class: 'ui-code-comment' },
  ]);
  const mode =
    language === 'javascript'
      ? (await import('@codemirror/lang-javascript')).javascript()
      : language === 'python'
        ? (await import('@codemirror/lang-python')).python()
        : language === 'json'
          ? (await import('@codemirror/lang-json')).json()
          : [];
  const { EditorState, Compartment } = state;
  return {
    EditorView,
    EditorState,
    Compartment,
    drawSelection,
    keymap,
    commands,
    lang,
    highlight,
    mode,
  };
}

/**
 * A field for code (alpha, LUN-11.115): the editor does what code needs (indentation that follows the line before, brackets that close,
 * undo) on the field's recessed box in the mono face, and stays calm: the text is in the text colour, and only while the field has the
 * focus do keywords, strings, numbers and names take the colours of the categories. Tab is NOT taken: it leaves the field, and
 * Mod+] and Mod+[ indent (a keyboard trap fails WCAG 2.1.2). Controlled by `value` and `onChange`. The editor (`@codemirror/*`,
 * optional peer packages) is loaded when the field shows; the text is readable at once.
 * @alpha
 */
export function CodeField({
  label,
  value,
  onChange,
  language = 'none',
  description,
  rows = 8,
  isInvalid = false,
  isReadOnly = false,
  'aria-describedby': describedBy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  language?: CodeLanguage;
  /** A quiet line under the field that says what is wanted (LUN-11.4). */
  description?: string;
  /** The lines the box shows before it scrolls. */
  rows?: number;
  isInvalid?: boolean;
  isReadOnly?: boolean;
  /** The system's message that says what is wrong, linked to the field (LUN-11.4). */
  'aria-describedby'?: string;
}) {
  const names = useId();
  const labelId = `${names}-label`;
  const hintId = `${names}-hint`;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const parts = useRef<Awaited<ReturnType<typeof load>> | null>(null);
  const access = useRef<Compartment | null>(null);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  const [ready, setReady] = useState(false);
  const described = [description ? hintId : null, describedBy].filter(Boolean).join(' ');
  // What the editor says about itself and whether it may be written in; it changes without making the editor again, so that an error
  // that comes while a person types leaves their place and their undo alone.
  const accessOf = () => {
    const loaded = parts.current!;
    return [
      loaded.EditorState.readOnly.of(isReadOnly),
      loaded.EditorView.editable.of(!isReadOnly),
      loaded.EditorView.contentAttributes.of({
        'aria-labelledby': labelId,
        'aria-multiline': 'true',
        spellcheck: 'false',
        ...(described ? { 'aria-describedby': described } : {}),
        ...(isInvalid ? { 'aria-invalid': 'true' } : {}),
      }),
    ];
  };
  useEffect(() => {
    let gone = false;
    let editor: EditorView | null = null;
    load(language).then((loaded) => {
      if (gone || !host.current) return;
      parts.current = loaded;
      access.current = new loaded.Compartment();
      editor = new loaded.EditorView({
        parent: host.current,
        state: loaded.EditorState.create({
          doc: latest.current.value,
          extensions: [
            loaded.commands.history(),
            loaded.drawSelection(),
            loaded.lang.indentOnInput(),
            loaded.lang.bracketMatching(),
            loaded.keymap.of([...loaded.commands.defaultKeymap, ...loaded.commands.historyKeymap]),
            loaded.lang.syntaxHighlighting(loaded.highlight),
            loaded.mode,
            access.current.of(accessOf()),
            loaded.EditorView.updateListener.of((update) => {
              if (update.docChanged) latest.current.onChange(update.state.doc.toString());
            }),
          ],
        }),
      });
      view.current = editor;
      setReady(true);
    });
    return () => {
      gone = true;
      editor?.destroy();
      view.current = null;
      setReady(false);
    };
    // The editor is made again only for another language.
  }, [language]);
  useEffect(() => {
    if (ready && view.current && access.current)
      view.current.dispatch({ effects: access.current.reconfigure(accessOf()) });
  }, [ready, isReadOnly, isInvalid, described]);
  // Controlled: a value that is not what the editor holds (undo in the product, a reset) replaces it.
  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value)
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value, ready]);
  return (
    <div
      className="ui-code"
      data-invalid={isInvalid || undefined}
      style={{ '--code-rows': rows } as React.CSSProperties}
    >
      <span id={labelId} className="ui-label ui-code-label">
        {label}
      </span>
      <div className="ui-code-box">
        <div ref={host} className="ui-code-host" />
        {!ready && (
          <pre className="ui-code-plain" aria-hidden="true">
            {value}
          </pre>
        )}
      </div>
      {description && (
        <p id={hintId} className="ui-description ui-code-hint">
          {description}
        </p>
      )}
    </div>
  );
}
