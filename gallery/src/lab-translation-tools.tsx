import { useState } from 'react';
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Select,
  StatusList,
  StatusRow,
  Switch,
  TextField,
} from '@lun-ds/ui';
import { checks, MEMORY, score, TERMS, type Term } from './lab-translation-data';
import type { useTranslation } from './lab-translation';

type Translation = ReturnType<typeof useTranslation>;

export function useTranslationTools(translation: Translation) {
  const [terms, setTerms] = useState(TERMS);
  const [query, setQuery] = useState('');
  const [concordance, setConcordance] = useState('');
  const [adding, setAdding] = useState(false);
  const [termSource, setTermSource] = useState('');
  const [termTarget, setTermTarget] = useState('');
  const locale = translation.locale === 'fr' ? 'fr' : 'de';
  const source = translation.active?.source ?? '';
  const word = translation.word?.segment;
  const shownTerms = terms.filter((term) => {
    const key = term.source.toLowerCase();
    return query.trim()
      ? `${key} ${term[locale].toLowerCase()}`.includes(query.trim().toLowerCase())
      : word
        ? key.split(/\s+/).includes(word.toLowerCase())
        : !source || source.toLowerCase().includes(key);
  });
  const memory = new Map(
    MEMORY.map((entry) => [
      entry.source,
      { source: entry.source, target: entry[locale], origin: entry.origin },
    ]),
  );
  for (const [source, target] of Object.entries(translation.recorded))
    memory.set(source, { source, target, origin: 'Approved in Field notes' });
  const suggestions = Array.from(memory.values(), (entry) => ({
    entry,
    score: score(source, entry.source),
  }))
    .filter((match) =>
      concordance.trim()
        ? `${match.entry.source} ${match.entry.target}`
            .toLowerCase()
            .includes(concordance.trim().toLowerCase())
        : match.score >= 65,
    )
    .sort((a, b) => b.score - a.score);
  const signature = JSON.stringify([
    locale,
    translation.rows.map(({ id, target }) => [id, target]),
    terms,
  ]);
  // The shared review layer runs these checks (lab-review.tsx): one Findings section in every Workspace.
  const checkNow = () =>
    translation.rows.flatMap((row) =>
      checks(row.source, row.target, terms, locale).map((reason) => ({ target: row.id, reason })),
    );
  const completed = translation.rows.filter((row) => row.reviewed).length;
  const duplicate = terms.find(
    (term) => term.source.toLowerCase() === termSource.trim().toLowerCase(),
  );
  function addTerm() {
    if (duplicate || !termSource.trim() || !termTarget.trim()) return;
    const term: Term = {
      source: termSource.trim(),
      de: '',
      fr: '',
      note: '',
      approved: false,
      [locale]: termTarget.trim(),
    };
    setTerms([...terms, term]);
    setQuery(term.source);
    setAdding(false);
  }

  return {
    options: (
      <div className="paper-inspector-controls paper-translate-controls">
        <div className="paper-translate-group">
          <StatusList layout="columns">
            <StatusRow label="Source language" value="English" />
            <StatusRow label="Source access" value="Read only" />
          </StatusList>
          <Select
            label="Target language"
            showLabel
            value={translation.locale}
            choices={[
              { id: 'de', label: 'German' },
              { id: 'fr', label: 'French' },
            ]}
            onChange={(id) => {
              setAdding(false);
              translation.setLanguage(id);
            }}
          />
        </div>
        <div className="paper-translate-group">
          <Switch isSelected={translation.autoAdvance} onChange={translation.setAutoAdvance}>
            Advance after approval
          </Switch>
          <div className="paper-progress">
            <p aria-live="polite">
              {completed} of {translation.rows.length} segments approved
            </p>
            <progress
              max={translation.rows.length || 1}
              value={completed}
              aria-label="Translation review progress"
            />
          </div>
        </div>
      </div>
    ),
    segment: (
      <div className="paper-inspector-controls paper-translate-controls">
        {translation.active && (
          <>
            <div className="paper-resource paper-inspector-copy">
              <dl className="paper-sentence-facts">
                <div>
                  <dt>Source</dt>
                  <dd lang="en">{translation.active.source}</dd>
                </div>
                <div>
                  <dt>Target</dt>
                  <dd lang={translation.activeValue ? locale : undefined}>
                    {translation.activeValue || 'No translation yet'}
                  </dd>
                </div>
              </dl>
              <div className="paper-row">
                <span className="paper-chip">
                  {translation.isReviewed
                    ? 'Approved'
                    : translation.activeValue
                      ? 'Draft'
                      : 'Untranslated'}
                </span>
                <small>
                  {translation.active.source.length} source · {translation.activeValue.length}{' '}
                  target characters
                </small>
              </div>
            </div>
            <div
              className="paper-actions"
              role="group"
              aria-label={translation.active.paragraph ? 'Paragraph actions' : 'Sentence actions'}
            >
              {translation.canSelectParagraph && (
                <IconButton
                  icon="text-wrap"
                  label="Select paragraph"
                  onPress={translation.selectParagraph}
                />
              )}
              {!translation.editing && (
                <IconButton icon="pencil" label="Write translation" onPress={translation.begin} />
              )}
              {translation.canShowOriginal && (
                <IconButton
                  icon={translation.original ? 'eye-off' : 'eye'}
                  label={translation.original ? 'Show translation' : 'Show original'}
                  onPress={translation.toggleOriginal}
                />
              )}
              <IconButton
                icon="copy"
                label="Copy source to target"
                onPress={() => translation.apply(translation.active!.source, true)}
              />
              {translation.editing && (
                <IconButton
                  icon="arrow-right"
                  label={translation.active.paragraph ? 'Next passage' : 'Next sentence'}
                  onPress={translation.advance}
                />
              )}
              {translation.canUndo && (
                <IconButton
                  icon="arrow-back-up"
                  label="Undo target edit"
                  onPress={translation.undo}
                />
              )}
            </div>
          </>
        )}
        {!translation.active && (
          <p className="paper-inspector-copy">Select a sentence on the page.</p>
        )}
      </div>
    ),
    glossary: (
      <div className="paper-inspector-controls paper-translate-controls">
        <TextField label="Find a term" showLabel value={query} onChange={setQuery} />
        {shownTerms.length ? (
          shownTerms.map((term) => (
            <div key={term.source} className="paper-resource paper-inspector-copy">
              <div className="paper-resource-heading">
                <h3>{term.source === 'mooring line' ? 'Mooring line' : term.source}</h3>
                <span className="paper-chip">{term.approved ? 'Approved' : 'Draft'}</span>
                {translation.active && term[locale] && (
                  <IconButton
                    icon="arrow-bar-to-right"
                    label={`Insert ${term[locale]}`}
                    onPress={() => translation.apply(term[locale], false)}
                  />
                )}
              </div>
              <p>{term[locale] || 'No target term in this language'}</p>
              {term.note && <p>{term.note}</p>}
            </div>
          ))
        ) : (
          <EmptyState title="No matching terms" />
        )}
        {adding ? (
          <>
            <TextField label="Source term" showLabel value={termSource} onChange={setTermSource} />
            <TextField label="Target term" showLabel value={termTarget} onChange={setTermTarget} />
            {duplicate && <p role="status">This source term already exists.</p>}
            {!duplicate && termSource.trim() && termTarget.trim() && (
              <Button onPress={addTerm}>Save draft term</Button>
            )}
            <Button onPress={() => setAdding(false)}>Cancel</Button>
          </>
        ) : (
          <Button
            className="paper-start-button"
            variant="text"
            onPress={() => {
              setTermSource(word ?? '');
              setTermTarget('');
              setAdding(true);
            }}
          >
            <Icon name="plus" /> {word ? 'Add selected word' : 'Add glossary term'}
          </Button>
        )}
      </div>
    ),
    memory: (
      <div className="paper-inspector-controls paper-translate-controls">
        <TextField
          label="Concordance search"
          showLabel
          value={concordance}
          onChange={setConcordance}
        />
        {suggestions.length ? (
          suggestions.map(({ entry, score: confidence }) => (
            <div key={entry.source} className="paper-resource paper-inspector-copy">
              <div className="paper-resource-heading">
                <small>{entry.origin}</small>
                {!concordance.trim() && <span className="paper-chip">{confidence}%</span>}
                {translation.active && (
                  <IconButton
                    icon="arrow-bar-to-right"
                    label="Apply match"
                    onPress={() => translation.apply(entry.target, true)}
                  />
                )}
              </div>
              <p>{entry.source}</p>
              <p lang={locale}>{entry.target}</p>
            </div>
          ))
        ) : (
          <EmptyState
            title={concordance.trim() ? 'No concordance results' : 'No similar segments'}
          />
        )}
      </div>
    ),
    checkNow,
    signature,
  };
}
