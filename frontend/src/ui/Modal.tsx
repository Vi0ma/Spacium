import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function Modal({ label, onClose, children, className = '' }: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className={`furniture-modal ${className}`} aria-label={label} onCancel={event => {
    event.preventDefault();
    onClose();
  }}>{children}</dialog>;
}
