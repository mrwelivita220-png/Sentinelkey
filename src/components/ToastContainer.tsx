import { AlertCircle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import type { ToastMessage } from '../types/security';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#32D583]" aria-hidden="true" />,
          warning: <AlertCircle className="h-4.5 w-4.5 shrink-0 text-[#F5B942]" aria-hidden="true" />,
          critical: <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-[#F15B72]" aria-hidden="true" />,
          info: <Info className="h-4.5 w-4.5 shrink-0 text-[#19D7E7]" aria-hidden="true" />,
        };
        const borderMap = {
          success: 'border-[#32D583]/40',
          warning: 'border-[#F5B942]/40',
          critical: 'border-[#F15B72]/40',
          info: 'border-[#19D7E7]/40',
        };

        return (
          <div
            key={toast.id}
            className={`sk-view-enter flex items-start gap-3 rounded-xl border bg-[#142238] px-4 py-3 text-sm text-[#EEF4FC] ${borderMap[toast.tone]}`}
          >
            <div className="mt-0.5">{iconMap[toast.tone]}</div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[#EEF4FC]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#8EA3C0]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded p-1 text-[#8EA3C0] transition-colors hover:text-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
