import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';

/**
 * Hülle für grosse Diagramme mit Maximieren-Knopf. Vollbild als Overlay; Esc schliesst.
 * children erhält `expanded`, damit das Diagramm im Vollbild höher gezeichnet werden kann.
 */
export function Expandable(props: { title: string; children: (expanded: boolean) => React.ReactNode; toolbar?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const opener = openerRef.current;
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = '';
      opener?.focus();
    };
  }, [open]);

  return (
    <div className="relative">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">{props.toolbar}</div>
        <button
          ref={openerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="no-print inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
          aria-label={`${props.title} maximieren`}
          title="Maximieren"
        >
          <Maximize2 size={14} strokeWidth={1.6} aria-hidden />
          <span className="hidden sm:inline">Maximieren</span>
        </button>
      </div>
      {!open && props.children(false)}
      {open && <div className="flex h-40 items-center justify-center text-sm text-slate-500">Im Vollbild geöffnet</div>}
      {open &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={props.title} className="fixed inset-0 z-[100] flex flex-col bg-white p-3 sm:p-6 dark:bg-black">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">{props.title}</h3>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm ring-1 ring-slate-200 hover:bg-slate-50 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
              >
                <X size={16} strokeWidth={1.6} aria-hidden /> Schliessen <kbd className="ml-1 rounded bg-slate-100 px-1 text-[10px] dark:bg-slate-800">Esc</kbd>
              </button>
            </div>
            {props.toolbar && <div className="mb-2 flex flex-wrap items-center gap-2">{props.toolbar}</div>}
            <div className="min-h-0 flex-1 overflow-auto">{props.children(true)}</div>
          </div>,
          document.body,
        )}
    </div>
  );
}
