import React, { useState } from 'react';
import { Lock, ShieldAlert, X } from 'lucide-react';
import { Order, Role } from '../types/domain';
import {
  canOverrideDispatchLock,
  maskClientName,
  maskFinancial,
} from '../utils/rbac';

interface DispatchLockModalProps {
  order: Order | null;
  clientName: string;
  activeRole: Role;
  onClose: () => void;
  onOverrideDispatch: (orderId: string, reason: string) => void;
}

export const DispatchLockModal: React.FC<DispatchLockModalProps> = ({
  order,
  clientName,
  activeRole,
  onClose,
  onOverrideDispatch,
}) => {
  const [reason, setReason] = useState(
    'VIP client approved for post-delivery NEFT settlement'
  );

  if (!order) return null;

  const allowedToOverride = canOverrideDispatchLock(activeRole);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowedToOverride || !reason.trim()) return;
    onOverrideDispatch(order.id, reason.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/50 p-4 backdrop-blur-[2px]">
      <div className="modal-surface w-full max-w-md border-[#15586f]/30 bg-[#f6f6f6] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#022021]/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#75b1bd]/30 text-[#15586f]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="label text-xs font-bold tracking-widest text-[#15586f]">
                Split-Payment Dispatch Lock
              </p>
              <h2 className="font-display text-2xl text-[#022021]">
                Dispatch Blocked · {order.orderCode}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#022021]/50 hover:text-[#022021] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <p className="text-[#022021]/80">
            This garment cannot be marked <strong>Dispatched</strong> while an
            unpaid balance remains on the order.
          </p>

          <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3.5 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#022021]/60">Client</span>
              <span className="font-semibold text-[#022021]">
                {maskClientName(activeRole, clientName)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#022021]/60">Total Order Value</span>
              <span className="tabular-nums font-medium">
                {maskFinancial(activeRole, order.totalValue)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#022021]/60">Advance / Paid</span>
              <span className="tabular-nums font-medium">
                {maskFinancial(activeRole, order.advancePaid)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#022021]/10 pt-1.5 text-sm font-bold text-[#15586f]">
              <span>Balance Due</span>
              <span className="tabular-nums">
                {maskFinancial(activeRole, order.balanceDue)}
              </span>
            </div>
          </div>

          {allowedToOverride ? (
            <form onSubmit={handleConfirm} className="space-y-3 pt-2">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#15586f]">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>
                  {activeRole} Override Authority Active
                </span>
              </div>
              <div>
                <label className="block font-semibold text-[#022021]/75">
                  Override Audit Reason
                </label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-xs focus:border-[#27859a] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-[#022021]/20 px-4 py-2 font-medium text-[#022021] cursor-pointer"
                >
                  Keep Locked
                </button>
                <button
                  type="submit"
                  className="btn btn-caution px-4 py-2 font-semibold"
                >
                  Override Lock &amp; Dispatch
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3 pt-2">
              <div className="rounded-xl border border-[#27859a] bg-[#75b1bd]/20 p-3 text-[#022021]">
                <strong>Policy Enforcement:</strong> Your current role (
                <strong>{activeRole}</strong>) cannot override payment locks.
                Collect the balance in <em>Master Sales</em> or request an{' '}
                <strong>Owner</strong> / <strong>Sales Manager</strong>{' '}
                override.
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn btn-outline px-4 py-2 font-medium"
                >
                  Acknowledge
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
