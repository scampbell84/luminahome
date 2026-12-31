import React, { useState, useEffect } from 'react';
import { AppConfig, ChecklistItem } from '../../types/config';
import { Quote, StickyNote, CheckSquare, Sparkles, Plus, Check, X } from 'lucide-react';
import { JEWEL_TONES } from '../../utils/iconTones';

interface NotesWidgetProps {
  config: AppConfig['notes'];
  onChecklistChanged?: (items: ChecklistItem[]) => void;
}

export const NotesWidget: React.FC<NotesWidgetProps> = ({ config, onChecklistChanged }) => {
  const [dailyQuote, setDailyQuote] = useState<{ text: string; author: string } | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>(config.checklist || []);
  const [isAdding, setIsAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setItems(config.checklist || []);
  }, [config.checklist]);

  useEffect(() => {
    if (config.mode === 'quote') {
      fetch(`/api/quotes?category=${config.quoteCategory || 'inspirational'}`)
        .then((res) => res.json())
        .then((data) => setDailyQuote(data))
        .catch(() => {
          setDailyQuote({
            text: "The journey of a thousand miles begins with a single step.",
            author: "Lao Tzu",
          });
        });
    }
  }, [config.mode, config.quoteCategory]);

  const handleToggleItem = async (itemId: string) => {
    // Optimistic UI update
    const updated = items.map(item =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    setItems(updated);
    onChecklistChanged?.(updated);

    try {
      const res = await fetch('/api/notes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.checklist) {
          setItems(data.checklist);
        }
      }
    } catch (err) {
      console.warn('Failed to toggle note item:', err);
    }
  };

  const handleAddNewTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim() || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/notes/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newText.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.checklist) {
          setItems(data.checklist);
          onChecklistChanged?.(data.checklist);
        }
        setNewText('');
        setIsAdding(false);
      }
    } catch (err) {
      console.warn('Failed to add note item:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hig-content-surface p-4 md:p-5 h-full min-h-0 flex flex-col text-white select-none text-kiosk-shadow">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          {config.mode === 'quote' && (
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.violet.badge}`}>
              <Quote className="w-3.5 h-3.5" />
            </div>
          )}
          {config.mode === 'custom_note' && (
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.amber.badge}`}>
              <StickyNote className="w-3.5 h-3.5" />
            </div>
          )}
          {config.mode === 'checklist' && (
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
              <CheckSquare className="w-3.5 h-3.5" />
            </div>
          )}
          <span className="text-[15px] font-semibold tracking-[-0.015em] text-white">
            {config.mode === 'quote' && 'Daily Inspiration'}
            {config.mode === 'custom_note' && 'Family Notes'}
            {config.mode === 'checklist' && 'Reminders'}
          </span>
        </div>

        {config.mode === 'checklist' && (
          <button
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="min-h-[38px] px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-sky-300 hover:text-sky-200 flex items-center gap-1.5 text-[12px] font-medium active:scale-[0.97] transition-[background-color,color,transform] duration-150 cursor-pointer"
            title={isAdding ? 'Cancel adding reminder' : 'Add reminder to list'}
          >
            {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isAdding ? 'Cancel' : 'Add'}</span>
          </button>
        )}
      </div>

      {/* Quote Mode */}
      {config.mode === 'quote' && dailyQuote && (
        <div className="py-1">
          <p className="text-[15px] italic font-serif leading-relaxed text-white/90">
            “{dailyQuote.text}”
          </p>
          <p className="text-[12px] font-medium text-white/55 mt-2 text-right">
            — {dailyQuote.author}
          </p>
        </div>
      )}

      {/* Custom Note Mode */}
      {config.mode === 'custom_note' && (
        <div className="text-[14px] text-white/85 whitespace-pre-line leading-relaxed">
          {config.customNote || 'No notes added yet.'}
        </div>
      )}

      {/* Checklist Mode — Apple Reminders circular checkboxes & 44px touch rows */}
      {config.mode === 'checklist' && (
        <div className="flex-1 min-h-0 flex flex-col space-y-2">
          {isAdding && (
            <form onSubmit={handleAddNewTask} className="flex items-center gap-2 pb-1.5 shrink-0">
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="New reminder…"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-white placeholder-white/40 text-[13px] focus:outline-none focus:border-sky-400"
                autoFocus
              />
              <button
                type="submit"
                disabled={submitting || !newText.trim()}
                className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold flex items-center justify-center active:scale-[0.96] transition-[background-color,transform] duration-150 disabled:opacity-40 cursor-pointer"
                aria-label="Save reminder"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>
          )}

          {items.length === 0 ? (
            <p className="text-[13px] text-white/50 py-2">All reminders completed</p>
          ) : (
            <div className="flex-1 min-h-0 divide-y divide-white/[0.07] overflow-y-auto agenda-scroll pr-1">
              {items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleToggleItem(item.id)}
                  className="w-full text-left min-h-[44px] flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-[background-color,transform] duration-150 active:scale-[0.99] group cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                      item.completed
                        ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                        : 'border-white/35 group-hover:border-sky-300'
                    }`}
                  >
                    {item.completed && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span
                    className={`text-[14px] leading-snug transition-colors break-words ${
                      item.completed ? 'line-through text-white/40' : 'text-white/90'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
