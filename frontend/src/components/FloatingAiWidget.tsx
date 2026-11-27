import { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { AiChatExperience } from './AiChatExperience';

export function FloatingAiWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40">
      {open ? (
        <div className="w-[calc(100vw-2rem)] max-w-md shadow-2xl rounded-xl">
          <div className="flex justify-end mb-1.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant widget"
              className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-3 py-1 text-xs font-medium text-white shadow hover:bg-navy-800"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
          <AiChatExperience compact />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Admissions Assistant"
          className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-3 text-sm font-medium text-white shadow-lg hover:bg-navy-800 transition-colors border border-navy-700"
        >
          <MessageCircle className="h-4 w-4 text-amber-300" />
          <span>Ask Admissions Desk</span>
        </button>
      )}
    </div>
  );
}
