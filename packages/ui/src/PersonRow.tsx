import { Button } from './Button';

/** A square sign with a person's initials, or their image: as high as a control. Not exported: it belongs to the row. */
function Initials({ name, image }: { name: string; image?: string }) {
  const letters = name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
  return (
    <span className="ui-initials" aria-hidden="true">
      {image ? <img src={image} alt="" /> : letters}
    </span>
  );
}

/**
 * A person in a list (PS1, LUN-11.102): initials or image, the name and the role in one row that can be pressed. The current one is
 * inverted and says so with `aria-current`. The host supplies the list, what a role means and what a press does.
 */
export function PersonRow({
  name,
  role,
  image,
  selected = false,
  onPress,
}: {
  name: string;
  role?: string;
  /** The person's picture; without it the initials stand. */
  image?: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant={selected ? 'solid' : 'text'}
      aria-current={selected ? 'true' : undefined}
      onPress={onPress}
    >
      <Initials name={name} image={image} />
      <span className="ui-person-text">
        <span>{name}</span>
        {role && <span className="ui-person-role">{role}</span>}
      </span>
    </Button>
  );
}
