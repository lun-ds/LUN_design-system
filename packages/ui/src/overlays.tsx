import type { ReactNode } from 'react';
import {
  Dialog as AriaDialog,
  Heading,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  Modal,
  ModalOverlay,
  Popover as AriaPopover,
  type MenuProps,
  type MenuItemProps,
  type ModalOverlayProps,
  type PopoverProps,
} from 'react-aria-components';
import { Button } from './Button';

export { DialogTrigger, MenuTrigger } from 'react-aria-components';

type DialogProps = Omit<ModalOverlayProps, 'children' | 'className'> & {
  title: string;
  cancelLabel: string;
  children: ReactNode;
  cancelDisabled?: boolean;
  action?: (close: () => void) => ReactNode;
  /**
   * What stands over the scrim, outside the dialog's card (the shell's global commands, LUN-12.39). It must sit inside the Modal, or
   * React Aria hides it with everything else. It is part of the dialog's Tab ring, after the dialog, and a press on it does not dismiss the dialog.
   */
  over?: ReactNode;
};

export function Dialog({
  title,
  cancelLabel,
  cancelDisabled = false,
  children,
  action,
  over,
  ...props
}: DialogProps) {
  return (
    <ModalOverlay
      isDismissable
      shouldCloseOnInteractOutside={(element) => !element.closest('[data-over]')}
      {...props}
      className="ui-dialog-overlay"
    >
      <Modal className="ui-modal">
        <AriaDialog className="ui-dialog">
          {({ close }) => (
            <>
              <Heading slot="title" className="ui-heading">
                {title}
              </Heading>
              <div className="ui-dialog-body">{children}</div>
              <div className="ui-actions">
                <Button variant="text" autoFocus isDisabled={cancelDisabled} onPress={close}>
                  {cancelLabel}
                </Button>
                {action?.(close)}
              </div>
            </>
          )}
        </AriaDialog>
        {over}
      </Modal>
    </ModalOverlay>
  );
}

export function Popover(props: Omit<PopoverProps, 'className'>) {
  return <AriaPopover {...props} className="ui-popover" />;
}

export function Menu<T extends object>(props: Omit<MenuProps<T>, 'className'>) {
  return <AriaMenu {...props} className="ui-menu" />;
}

export function MenuItem<T extends object>(props: Omit<MenuItemProps<T>, 'className'>) {
  return <AriaMenuItem {...props} className="ui-menu-item" />;
}
