import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { Dialog } from '../overlays';

/**
 * One answer. `tone` is neutral by default; `danger` names an answer that loses something (Don't save). There is no Volcano
 * tone: a Dialog never uses it (LUN-11.11, A31). `run` may do work first and answers null when it worked, or a message.
 */
export type DialogAnswer = {
  id: string;
  label: string;
  tone?: 'neutral' | 'danger';
  run?: () => Promise<string | null>;
};
/**
 * A Dialog asks one question (A31). It may offer more than two answers when the task needs them, as closing with unsaved work
 * does: Cancel (always there, text), then `answers`, exactly one of them `emphasised` (solid, drawn last by convention).
 */
export type DialogRequest = {
  title: string;
  body: ReactNode;
  cancelLabel: string;
  /** Shown when an answer's `run` fails without a message of its own. */
  failureMessage: string;
  answers: readonly DialogAnswer[];
  /** The id of the one answer that is the call to action. */
  emphasised: string;
};
/** `id` of the chosen answer, `cancel`, or `busy` when a Dialog was already open. */
export type DialogChoice = string;
type DialogApi = {
  open: boolean;
  /** The place over the open Dialog's scrim where the shell's global commands stand (LUN-12.39); null while no Dialog is open. */
  over: HTMLElement | null;
  show: (request: DialogRequest) => Promise<DialogChoice>;
  cancel: () => void;
};
const Context = createContext<DialogApi | null>(null);
/** The host's API, or null outside a `DialogHost`. */
export const useShellDialogs = () => useContext(Context);

/**
 * Shows the one Dialog the shell may have: `show` answers with the chosen id. Esc cancels it first of all (the top of the order in
 * `useShellEsc`). Focus goes to Cancel and returns to where it came from.
 */
export function DialogHost({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState<HTMLElement | null>(null);
  const pending = useRef<{ resolve: (choice: DialogChoice) => void; busy: boolean } | null>(null);
  const alive = useRef(true);
  const finish = useCallback((choice: DialogChoice) => {
    const ticket = pending.current;
    if (!ticket || ticket.busy) return;
    pending.current = null;
    setRequest(null);
    setError(null);
    ticket.resolve(choice);
  }, []);
  const cancel = useCallback(() => finish('cancel'), [finish]);
  const show = useCallback((value: DialogRequest): Promise<DialogChoice> => {
    if (!value.answers.some((answer) => answer.id === value.emphasised))
      throw new Error(
        'A Dialog has exactly one emphasised answer, and it must be one of its answers.',
      );
    if (!alive.current || pending.current) return Promise.resolve('busy');
    return new Promise((resolve) => {
      pending.current = { resolve, busy: false };
      setRequest(value);
      setError(null);
    });
  }, []);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      pending.current?.resolve('cancel');
      pending.current = null;
    };
  }, []);
  const run = async (answer: DialogAnswer) => {
    const ticket = pending.current;
    if (!ticket || ticket.busy || !request) return;
    ticket.busy = true;
    setBusy(true);
    setError(null);
    let failure: string | null = null;
    try {
      if (answer.run) {
        const result = await answer.run();
        if (result !== null)
          failure = typeof result === 'string' && result.trim() ? result : request.failureMessage;
      }
    } catch {
      failure = request.failureMessage;
    }
    if (pending.current !== ticket) return;
    ticket.busy = false;
    setBusy(false);
    if (failure !== null) setError(failure);
    else finish(answer.id);
  };
  return (
    <Context.Provider value={{ open: request !== null, over, show, cancel }}>
      {children}
      {request && (
        <Dialog
          title={request.title}
          cancelLabel={request.cancelLabel}
          cancelDisabled={busy}
          isOpen
          isDismissable={!busy}
          over={<div ref={setOver} className="ui-dialog-over" data-over />}
          onOpenChange={(open) => {
            if (!open) cancel();
          }}
          action={() =>
            request.answers.map((answer) => (
              <Button
                key={answer.id}
                variant={
                  answer.id === request.emphasised
                    ? 'solid'
                    : answer.tone === 'danger'
                      ? 'danger'
                      : 'ghost'
                }
                isDisabled={busy}
                onPress={() => {
                  void run(answer);
                }}
              >
                {answer.label}
              </Button>
            ))
          }
        >
          {request.body}
          {error && <Alert variant="danger" title={error} />}
        </Dialog>
      )}
    </Context.Provider>
  );
}
