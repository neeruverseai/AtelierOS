import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';

export interface SafetyRequest {
  mode: 'caution' | 'delete';
  title: string;
  description: string;
  confirmLabel?: string;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => void;
}

interface TimedSafetyModalProps {
  request: SafetyRequest | null;
  onClose: () => void;
}

export const TimedSafetyModal: React.FC<TimedSafetyModalProps> = ({
  request,
  onClose,
}) => {
  const initialSeconds = request?.mode === 'delete' ? 10 : 4;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!request) return;
    const startSec = request.mode === 'delete' ? 10 : 4;
    setSecondsLeft(startSec);
    setReason('');

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [request]);

  if (!request) return null;

  const isDelete = request.mode === 'delete';
  const locked =
    secondsLeft > 0 || (request.requireReason && !reason.trim());

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    request.onConfirm(request.requireReason ? reason.trim() : undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-sm">
      <div className="modal-surface w-full max-w-md border-[#75b1bd] bg-[#f6f6f6] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#022021]/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isDelete
                  ? 'bg-[#dc2626]/15 text-[#dc2626]'
                  : 'bg-[#d97706]/15 text-[#d97706]'
              }`}
            >
              {isDelete ? (
                <Trash2 className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div>
              <p
                className={`text-xs font-bold tracking-widest uppercase ${
                  isDelete ? 'text-[#dc2626]' : 'text-[#d97706]'
                }`}
              >
                {isDelete
                  ? 'High-Alert Delete Safeguard (10s)'
                  : 'Caution Action Safeguard (4s)'}
              </p>
              <h2 className="font-display text-2xl text-[#022021]">
                {request.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#022021]/50 hover:bg-[#f6f6f6] hover:text-[#022021] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="mt-4 space-y-4 text-xs">
          <p className="text-[#022021]/80 leading-relaxed">
            {request.description}
          </p>

          {request.requireReason && (
            <div>
              <label className="block font-semibold text-[#022021]/80">
                {request.reasonLabel ?? 'Mandatory Audit Reason'}
              </label>
              <textarea
                rows={2}
                required
                placeholder={
                  request.reasonPlaceholder ?? 'Enter reason for audit log...'
                }
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#75b1bd] bg-[#f6f6f6] px-3 py-2 text-xs text-[#022021] focus:border-[#27859a] focus:outline-none"
              />
            </div>
          )}

          {/* Countdown Progress Bar + Subtle Spinner */}
          <div className="font-instruction rounded-xl border border-[#022021]/10 bg-[#f6f6f6] p-3">
            <div className="flex items-center justify-between text-[13px] font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#022021]/80">
                {secondsLeft > 0 ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#15586f]" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 text-[#107C10]" />
                )}
                {secondsLeft > 0
                  ? isDelete
                    ? `Delete unlocks in ${secondsLeft}s...`
                    : `Confirming in ${secondsLeft}s...`
                  : 'Safety delay complete — ready to confirm'}
              </span>
              <span className="tabular-nums font-bold text-[#022021]">
                {secondsLeft}s
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#022021]/10">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  isDelete ? 'bg-[#E81123]' : 'bg-[#D83B01]'
                }`}
                style={{
                  width: `${((initialSeconds - secondsLeft) / initialSeconds) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline px-4 py-2 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={locked}
              className={`rounded-full px-4 py-2 font-semibold text-[#f6f6f6] transition-colors ${
                locked
                  ? 'cursor-not-allowed bg-[#022021]/25 text-[#022021]/60'
                  : isDelete
                  ? 'btn-delete cursor-pointer'
                  : 'btn-accept cursor-pointer'
              }`}
            >
              {secondsLeft > 0
                ? isDelete
                  ? `Delete (${secondsLeft}s)`
                  : `Confirm (${secondsLeft}s)`
                : request.confirmLabel ??
                  (isDelete ? 'Confirm Delete' : 'Confirm & Apply')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
