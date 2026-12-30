import React, { useState, useEffect, useCallback } from 'react';
import { Lock, Delete } from 'lucide-react';
import { playErrorBuzzer } from '../../utils/soundEffects';

interface ParentPinModalProps {
  title?: string;
  description?: string;
  expectedPin: string;
  parentNames?: string[];
  activeParent?: string;
  onSuccess: (approvedByParent?: string) => void;
  onCancel: () => void;
}

export const ParentPinModal: React.FC<ParentPinModalProps> = ({
  title = 'Parent Approval Required',
  description = 'Enter your 4-digit Parent PIN to approve this action.',
  expectedPin,
  parentNames = ['Mom', 'Dad'],
  activeParent,
  onSuccess,
  onCancel,
}) => {
  const [pin, setPin] = useState<string>('');
  const [errorShake, setErrorShake] = useState<boolean>(false);
  const [selectedParent, setSelectedParent] = useState<string>(activeParent || parentNames[0] || 'Mom');

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= 4) return;
      const newPin = pin + digit;
      setPin(newPin);

      if (newPin.length === 4) {
        if (newPin === (expectedPin || '1234')) {
          setTimeout(() => onSuccess(selectedParent), 150);
        } else {
          playErrorBuzzer();
          setErrorShake(true);
          setTimeout(() => {
            setPin('');
            setErrorShake(false);
          }, 600);
        }
      }
    },
    [pin, expectedPin, onSuccess, selectedParent]
  );

  const handleDelete = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setPin('');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      } else if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, handleDigit, handleDelete]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className={`hig-sheet-surface hig-sheet-enter w-full max-w-sm rounded-[24px] p-6 flex flex-col items-center text-center text-white ${
          errorShake ? 'animate-shake' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-sky-400/15 border border-sky-300/25 flex items-center justify-center text-sky-300 mb-3.5">
          <Lock className="w-5 h-5" />
        </div>

        <h3 className="text-lg font-semibold text-white tracking-tight">{title}</h3>
        <p className="text-xs sm:text-sm text-white/60 mt-1 max-w-xs leading-relaxed">{description}</p>

        {/* Approving Parent Selector */}
        {parentNames && parentNames.length > 0 && (
          <div className="flex items-center gap-1 mt-4 p-1 rounded-full bg-white/[0.06] border border-white/[0.09]">
            {parentNames.map((pName) => {
              const isSelected = selectedParent === pName;
              return (
                <button
                  key={pName}
                  type="button"
                  onClick={() => setSelectedParent(pName)}
                  className={`min-h-[34px] px-3.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-950 font-semibold'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {pName}
                </button>
              );
            })}
          </div>
        )}

        {/* PIN Indicators */}
        <div className="flex items-center gap-4 my-5" aria-label={`${pin.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map((idx) => {
            const isFilled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  isFilled
                    ? 'bg-white scale-110'
                    : 'bg-transparent border border-white/40'
                }`}
              />
            );
          })}
        </div>

        {/* Apple Circular Touch Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 justify-items-center w-full max-w-[244px] mb-5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="w-16 h-16 rounded-full bg-white/[0.09] hover:bg-white/[0.17] active:bg-white/[0.26] text-white font-medium text-2xl hig-tabular flex items-center justify-center transition-all cursor-pointer active:scale-95"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="w-16 h-16 rounded-full hover:bg-white/[0.08] text-white/60 hover:text-white text-xs font-medium flex items-center justify-center transition-all cursor-pointer active:scale-95"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="w-16 h-16 rounded-full bg-white/[0.09] hover:bg-white/[0.17] active:bg-white/[0.26] text-white font-medium text-2xl hig-tabular flex items-center justify-center transition-all cursor-pointer active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="w-16 h-16 rounded-full hover:bg-white/[0.08] text-white/70 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Backspace"
            title="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Cancel Button */}
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] w-full rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/85 hover:text-white font-medium text-sm transition-colors cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
