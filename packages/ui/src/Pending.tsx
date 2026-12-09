import { useEffect, useState } from 'react';

/** Content that is not coming for a while is named, not framed empty (rule 7): shown only once the wait passes this. */
export const PENDING_MS = 300;

/**
 * A placeholder that names what is on its way ("Reading the plugins …"), in the place the content will take. It stays out of the
 * way for a fast answer: nothing shows until `active` has lasted `PENDING_MS`, and nothing shows once it ends.
 */
export function Pending({ active, label }: { active: boolean; label: string }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!active) {
      setLate(false);
      return;
    }
    const timer = setTimeout(() => setLate(true), PENDING_MS);
    return () => clearTimeout(timer);
  }, [active]);
  if (!active || !late) return null;
  return (
    <p className="ui-pending" role="status">
      {label}
    </p>
  );
}
