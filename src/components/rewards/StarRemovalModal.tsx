import React, { useEffect } from 'react';
import { Star } from 'lucide-react';

interface StarRemovalModalProps {
  childName: string;
  taskTitle: string;
  dateStr: string;
  starsDeducted?: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export const StarRemovalModal: React.FC<StarRemovalModalProps> = ({
  childName,
  taskTitle,
  dateStr,
  starsDeducted = 1,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Remove Star"
      onClick={onCancel}
    >
      <div
        className="hig-sheet-surface hig-sheet-enter w-full max-w-sm rounded-[24px] p-6 flex flex-col items-center text-center text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-400/15 border border-rose-300/25 flex items-center justify-center text-rose-300 mb-3.5">
          <Star className="w-5 h-5 fill-rose-400 text-rose-400" />
        </div>

        <h3 className="text-lg font-semibold text-white tracking-tight">Remove Star?</h3>

        <p className="text-sm text-white/75 mt-2 leading-relaxed">
          Remove the star for <strong className="text-white font-semibold">{childName}</strong> on{' '}
          <strong className="text-amber-300 font-semibold">{taskTitle}</strong> ({' '}
          <span className="hig-tabular text-white/90">{dateStr}</span>)?
        </p>

        <p className="text-xs text-white/50 mt-1.5 mb-6 hig-tabular">
          Deducts {starsDeducted} {starsDeducted === 1 ? 'star' : 'stars'} from their Star Bank.
        </p>

        <div className="flex items-center gap-2.5 w-full">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] flex-1 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white font-medium text-sm transition-colors cursor-pointer"
          >
            Keep Star
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] flex-1 rounded-full bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Remove Star
          </button>
        </div>
      </div>
    </div>
  );
};
