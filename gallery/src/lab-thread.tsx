import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { flushSync } from 'react-dom';
import {
  CommentComposer,
  CommentThread,
  Icon,
  IconButton,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Select,
} from '@lun-ds/ui';
import { Button as AriaButton } from 'react-aria-components';
import { disclose } from './lab-ask-bar';

/*
 * One grammar for a conversation, in a chat and in the comments: a proposal of the Lab (docs/OPEN.md). Who wrote stands at
 * the left, what follows is joined by the line of a flow (LUN-11.64), no bubbles and no sides. The package's thread is
 * unchanged; this one takes the same props, so that the Lab can show either.
 */

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2);

/** Who wrote: a person's initials, inverted for oneself; the assistant's sign stands bare. */
export function Author({
  from,
  me,
  name,
}: {
  from: string | null;
  me: string;
  name: (author: string) => string;
}) {
  return (
    <span
      className="lab-ask-author"
      data-person={from === null ? undefined : from === me ? 'me' : 'other'}
      aria-hidden="true"
    >
      {from === null ? <Icon name="ai" /> : initials(name(from))}
    </span>
  );
}

export function FlowThread({
  thread,
  me,
  name,
  open,
  onOpen,
  onClose,
  onResolve,
  onReply,
  onDelete,
  onMove,
  moveTargets = [],
  labels,
}: ComponentProps<typeof CommentThread>) {
  const box = useRef<HTMLElement>(null);
  const [text, setText] = useState('');
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!open) {
      setText('');
      setMoving(false);
    }
  }, [open]);
  const toggle = () => {
    const height = box.current!.offsetHeight;
    flushSync(open ? onClose : onOpen);
    disclose(box.current!, height);
  };
  const messages = open ? [thread, ...thread.replies] : [thread];
  const last = thread.replies.at(-1);
  const done = thread.resolved && !open;
  return (
    <article
      ref={box}
      role="listitem"
      className="lab-flow-thread"
      data-thread={thread.id}
      data-open={open || undefined}
      data-folded={!open || undefined}
      data-replies={thread.replies.length || undefined}
      data-resolved={thread.resolved || undefined}
      aria-label={labels.thread(name(thread.author))}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) onClose();
      }}
    >
      {messages.map((message, index) => (
        <div key={message.id} className="lab-ask-turn">
          <div className="lab-ask-lane">
            {done ? (
              <span className="lab-ask-author">
                <Icon name="circle-check" />
              </span>
            ) : (
              <Author from={message.author} me={me} name={name} />
            )}
            {index < messages.length - 1 && (
              <span className="flow-line" aria-hidden="true" data-filled>
                <span className="flow-line-fill" />
              </span>
            )}
          </div>
          <div className="lab-ask-body">
            <div className="lab-flow-top">
              {index === 0 ? (
                <AriaButton className="lab-flow-head" aria-expanded={open} onPress={toggle}>
                  <span className="ui-visually-hidden">
                    {message.author === me ? labels.you : name(message.author)}:{' '}
                  </span>
                  {message.text}
                </AriaButton>
              ) : (
                <p>
                  <span className="ui-visually-hidden">
                    {message.author === me ? labels.you : name(message.author)}:{' '}
                  </span>
                  {message.text}
                </p>
              )}
              {/* Open, the first time goes under the words, which need the width. */}
              {message.at && !(open && index === 0) && (
                <span className="lab-ask-when">{message.at}</span>
              )}
              {index === 0 && open && (onDelete || onMove) && (
                <MenuTrigger>
                  <IconButton icon="dots" label={labels.actions} variant="text" />
                  <Popover placement="bottom end">
                    <Menu
                      aria-label={labels.actions}
                      onAction={(key) => (key === 'delete' ? onDelete?.() : setMoving(true))}
                    >
                      {onMove && <MenuItem id="move">{labels.move}</MenuItem>}
                      {onDelete && <MenuItem id="delete">{labels.delete}</MenuItem>}
                    </Menu>
                  </Popover>
                </MenuTrigger>
              )}
              {index === 0 && !done && (
                <IconButton
                  icon={thread.resolved ? 'circle-check' : 'check'}
                  label={thread.resolved ? labels.reopen : labels.resolve}
                  variant="text"
                  aria-pressed={thread.resolved}
                  onPress={onResolve}
                />
              )}
            </div>
            {/* Others are named, as in a chat. */}
            {open && (index === 0 || message.author !== me) && (
              <small className="lab-ask-when">
                {[message.author !== me && name(message.author), index === 0 && message.at]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            )}
            {!open && !thread.resolved && last && (
              <p className="lab-ask-gist" onClick={toggle}>
                {labels.count(thread.replies.length)} · {last.text}
              </p>
            )}
          </div>
        </div>
      ))}
      {open && (
        <div className="lab-flow-reply">
          {moving && onMove && (
            <div className="ui-composer">
              <Select
                label={labels.moveTo}
                placeholder={labels.moveTo}
                value=""
                choices={moveTargets.filter(({ id }) => id !== thread.target)}
                onChange={(id) => {
                  setMoving(false);
                  onMove(id);
                }}
              />
              <IconButton
                icon="x"
                label={labels.cancelMove}
                variant="text"
                onPress={() => setMoving(false)}
              />
            </div>
          )}
          {!thread.resolved && onReply && (
            <CommentComposer
              label={labels.reply(name(thread.author), thread.author === me)}
              value={text}
              onChange={setText}
              onSend={() => {
                const value = text.trim();
                if (!value) return;
                onReply(value);
                setText('');
              }}
              onCancel={onClose}
              sendLabel={labels.send}
            />
          )}
        </div>
      )}
    </article>
  );
}
