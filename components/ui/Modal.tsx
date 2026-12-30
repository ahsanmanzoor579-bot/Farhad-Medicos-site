'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/** Native <dialog>: focus trap, Escape and backdrop come from the browser. */
export default function Modal({
  title,
  description,
  onClose,
  footer,
  wide = false,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Default focus is the dialog itself, so a barcode scanner's Enter cannot press a button.
    (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog).focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      onCancel={e => { e.preventDefault(); onClose(); }}
      className={`m-auto w-[calc(100%-2rem)] rounded-lg border border-line bg-paper p-0 text-ink ${wide ? 'max-w-2xl' : 'max-w-md'}`}
    >
      <div className="flex max-h-[85vh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 id={titleId} className="text-xl font-bold">{title}</h2>
            {description && <p className="hint mt-0.5">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className="btn btn-icon" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  );
}
