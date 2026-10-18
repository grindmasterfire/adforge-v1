import React, { useState } from 'react';
import { gembotSentinel } from '../../logic/sentinel';

interface CreateThreadModalProps {
  /** Triggers when form submission is initiated with validated fields */
  onSubmit: (title: string, classification: 'TOP_SECRET' | 'ALLIANCE_INTEL' | 'UNIT_AUDIT', initialMsg: string) => Promise<boolean>;
  /** Triggers when user clicks cancel or close */
  onClose: () => void;
  /** External/parent error states to display */
  parentError?: string | null;
}

/**
 * CreateThreadModal Component
 * 
 * An overlay form that captures, sanitizes, and submits a request to establish
 * a new alliance collaboration thread.
 * 
 * Features:
 * - Runs inputs through Gembot sentinel rules in real-time
 * - Fully stylized form controls tailored to our high-contrast retro console theme
 * - Zero bracket labels (e.g., Close, Cancel instead of [ CLOSE ], [ CANCEL ])
 * - Optimized sizing for mobile-first 375px display constraint
 */
export const CreateThreadModal: React.FC<CreateThreadModalProps> = ({
  onSubmit,
  onClose,
  parentError
}) => {
  const [title, setTitle] = useState('');
  const [classification, setClassification] = useState<'TOP_SECRET' | 'ALLIANCE_INTEL' | 'UNIT_AUDIT'>('ALLIANCE_INTEL');
  const [initialMsg, setInitialMsg] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const displayError = localError || parentError;

  /**
   * Validates and submits the form
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !initialMsg.trim() || isSubmitting) return;

    setLocalError(null);
    setIsSubmitting(true);

    // Run inputs through the safety filter before any Firestore writes
    const sentinelTitle = gembotSentinel(title, 'PRIVATE');
    const sentinelMsg = gembotSentinel(initialMsg, 'PRIVATE');

    if (!sentinelTitle.allowed || !sentinelMsg.allowed) {
      setLocalError(sentinelTitle.reason || sentinelMsg.reason || 'Blocked by security protocol');
      setIsSubmitting(false);
      return;
    }

    try {
      // Pass clean, filtered values back to parent orchestrator
      const success = await onSubmit(
        sentinelTitle.filtered.toUpperCase(),
        classification,
        sentinelMsg.filtered
      );

      if (success) {
        setTitle('');
        setInitialMsg('');
        onClose();
      }
    } catch (err) {
      setLocalError('Strategic ledger connection write failure');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-sm bg-[#16161E] border border-white/10 rounded-[12px] p-5 shadow-2xl font-mono text-white animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-4">
          <h3 className="text-[10px] font-black uppercase tracking-wider text-[#FFD600]">
            Create Alliance Thread
          </h3>
          <button 
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white text-[10px] font-black uppercase tracking-wide transition-colors"
          >
            Close
          </button>
        </div>

        {/* Security Error Banner */}
        {displayError && (
          <div className="bg-[#D32F2F]/15 text-[#D32F2F] border border-[#D32F2F]/30 p-2.5 rounded-[4px] text-[8px] font-black uppercase tracking-wider mb-4 leading-normal">
            Refusal: {displayError}
          </div>
        )}

        {/* Form Controls */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[8px] font-black uppercase tracking-wider text-white/65">
              Classification
            </label>
            <select 
              value={classification}
              onChange={e => setClassification(e.target.value as any)}
              className="bg-black/50 border border-white/10 rounded-[6px] p-2 text-xs text-[#FFD600] focus:border-[#FFD600] outline-none"
            >
              <option value="ALLIANCE_INTEL">ALLIANCE INTEL</option>
              <option value="TOP_SECRET">TOP SECRET</option>
              <option value="UNIT_AUDIT">UNIT AUDIT</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[8px] font-black uppercase tracking-wider text-white/65">
              Thread Title
            </label>
            <input 
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="E.G. REVENUE ALLOCATION PLAN"
              className="bg-black/50 border border-white/10 rounded-[6px] p-2 text-xs text-white placeholder-white/20 uppercase focus:border-[#FFD600] outline-none"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[8px] font-black uppercase tracking-wider text-white/65">
              Initial Briefing
            </label>
            <textarea 
              value={initialMsg}
              onChange={e => setInitialMsg(e.target.value)}
              placeholder="SPECIFY INITIAL BREIFING PLAN HERE..."
              className="bg-black/50 border border-white/10 rounded-[6px] p-2 text-xs text-white placeholder-white/20 h-20 uppercase resize-none focus:border-[#FFD600] outline-none"
              required
            />
          </div>

          {/* Action Row */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5">
            <button 
              type="button"
              onClick={onClose}
              className="bg-white/5 hover:bg-white/10 text-white/75 hover:text-white px-4 py-2 rounded-[6px] text-[8px] font-black uppercase tracking-wide transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={!title.trim() || !initialMsg.trim() || isSubmitting}
              className="bg-[#D32F2F] hover:bg-red-700 disabled:bg-red-950/40 text-white disabled:text-white/60 px-5 py-2 rounded-[6px] text-[8px] font-black uppercase tracking-wider transition-all border-b-2 border-red-900/60"
            >
              {isSubmitting ? 'TRANSMITTING...' : 'TRANSMIT THREAD'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
