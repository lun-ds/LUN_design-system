import type { ComponentProps } from 'react';
import { Heading } from 'react-aria-components';

export function SectionHeading(props: Omit<ComponentProps<typeof Heading>, 'className'>) {
  return <Heading {...props} className="ui-heading" />;
}
