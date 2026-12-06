import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Expand,
  Lock,
  Upload,
  X,
} from 'lucide-react';
import {
  Client,
  Order,
  PaymentMethod,
  PaymentRecord,
  ProductMaster,
  Role,
} from '../types/domain';
import { formatINR } from '../utils/rbac';
import { ProductIdentityStrip } from './ProductIdentityStrip';
import {
  GlassCard,
  PageShell,
  PillButton,
} from './ui/AtelierPrimitives';

interface TransactionHistoryViewProps {
  order: Order;
  client?: Client;
  product?: ProductMaster;
  payments: PaymentRecord[];
  activeRole: Role;
  onBack: () => void;
  onRecordPayment: (payment: PaymentRecord) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'UPI',
  'Bank Transfer (NEFT/RTGS/IMPS)',
  'Card',
  'Online Net Banking',
];

function getNowLocalDatetime(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const TransactionHistoryView: React.FC<TransactionHistoryViewProps> = ({
  order,
  client,
  product,
  payments,
  activeRole,
  onBack,
  onRecordPayment,
}) => {
  const [showPayModal, setShowPayModal] = useState(false);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [payRef, setPayRef] = useState('');
  const [payAmount, setPayAmount] = useState<number>(order.balanceDue);
  const [payTimestamp, setPayTimestamp] = useState<string>(getNowLocalDatetime());
  const [isBackdated, setIsBackdated] = useState(false);
  const [proofUrl, setProofUrl] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null);

  const orderPayments = useMemo(
    () =>
      payments
        .filter((p) => p.orderId === order.id)
        .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt)),
    [order.id, payments]
  );

  const isFullyPaid = order.balanceDue === 0;
  const lastPaidAmount = orderPayments[0]?.amount ?? order.advancePaid;

  const openModal = () => {
    setPayMethod('UPI');
    setPayRef('');
    setPayAmount(order.balanceDue);
    setPayTimestamp(getNowLocalDatetime());
    setIsBackdated(false);
    setProofUrl('');
    setProofFileName('');
    setShowPayModal(true);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProofUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const isFormValid =
    payRef.trim().length > 0 &&
    proofUrl.length > 0 &&
    payAmount > 0 &&
    payTimestamp.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    onRecordPayment({
      id: `pay-${Date.now()}`,
      orderId: order.id,
      orderCode: order.orderCode,
      method: payMethod,
      referenceNumber: payRef.trim(),
      amount: payAmount,
      collectedAt: payTimestamp,
      isBackdated,
      proofImageUrl: proofUrl,
      proofFileName,
      recordedBy: activeRole,
    });
    setShowPayModal(false);
  };

  return (
    <PageShell
      eyebrow={`/orders/${order.orderCode}/transactions`}
      title={`Transaction History · ${order.orderCode}`}
      rightSlot={
        <div className="flex items-center gap-2">
          <PillButton type="button" variant="secondary" onClick={onBack}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sales
          </PillButton>
          {!isFullyPaid && (
            <PillButton type="button" variant="accept" onClick={openModal}>
              <CreditCard className="h-4 w-4" />
              Record Payment
            </PillButton>
          )}
        </div>
      }
    >

      {/* Product Identity */}
      <div className="glass-card p-4">
        <ProductIdentityStrip
          product={product}
          shadeTone={order.shadeTone}
          shadeHex={order.shadeHex}
          thumbnailUrl={order.images[0]?.dataUrl ?? product?.images[0]?.dataUrl}
          clientName={client?.name}
          repName={order.assignedRepName}
          activeRole={activeRole}
          compact
        />
      </div>

      {/* Conditional Summary Card */}
      {isFullyPaid ? (
        <div className="card-hero flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="label text-[13px] tracking-widest text-[#f6f6f6]">
              Total Order Value
            </p>
            <p className="heading mt-1 text-4xl tabular-nums text-[#f6f6f6]">
              {formatINR(order.totalValue)}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#f6f6f6] px-4 py-2 text-sm font-bold text-[#15586f]">
            <CheckCircle2 className="h-4 w-4 text-[#15586f]" />
            Paid in Full ✓
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="label text-xs tracking-widest text-[#022021]/65">
              Total Amount
            </p>
            <p className="heading mt-1 text-3xl tabular-nums text-[#022021]">
              {formatINR(order.totalValue)}
            </p>
          </div>
          <div className="card p-5">
            <p className="label text-xs tracking-widest text-[#15586f]">
              Last Paid Amount
            </p>
            <p className="heading mt-1 text-3xl tabular-nums text-[#15586f]">
              {formatINR(lastPaidAmount)}
            </p>
          </div>
          <div className="card-accent p-5">
            <p className="label text-xs tracking-widest text-[#022021]">
              Remaining Balance
            </p>
            <p className="heading mt-1 text-3xl tabular-nums text-[#022021]">
              {formatINR(order.balanceDue)}
            </p>
          </div>
        </div>
      )}

      {/* Chronological Payment Ledger (shown when balance > 0 or payments exist) */}
      {(!isFullyPaid || orderPayments.length > 0) && (
        <div className="glass-card p-6">
          <h2 className="font-display text-2xl text-[#022021]">
            Chronological Payment Ledger ({orderPayments.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#022021]/10 text-xs font-semibold uppercase tracking-wider text-[#022021]/60">
                  <th className="py-2 pr-3">Payment Date &amp; Time</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Reference / UTR #</th>
                  <th className="py-2 pr-3">Recorded By</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 text-right">Receipt Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#022021]/8">
                {orderPayments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[#022021]/55">
                      No installment receipts uploaded yet.
                    </td>
                  </tr>
                ) : (
                  orderPayments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-3 pr-3 tabular-nums">
                        <span>{pay.collectedAt.replace('T', ' ')}</span>
                        {pay.isBackdated && (
                          <span className="tag ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-bold">
                            <Clock className="h-2.5 w-2.5" />
                            Edited Timestamp
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-medium">{pay.method}</td>
                      <td className="py-3 pr-3 font-mono text-[13px] text-[#15586f]">
                        {pay.referenceNumber}
                      </td>
                      <td className="py-3 pr-3">{pay.recordedBy}</td>
                      <td className="py-3 pr-3 text-right tabular-nums font-bold text-[#15586f]">
                        {formatINR(pay.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setPreviewProofUrl(pay.proofImageUrl)}
                          className="inline-flex items-center gap-1 border border-[#022021]/20 bg-[#f6f6f6] p-1 hover:border-[#15586f] cursor-pointer"
                        >
                          <img
                            src={pay.proofImageUrl}
                            alt={pay.proofFileName}
                            className="h-8 w-12 object-cover"
                          />
                          <Expand className="h-3 w-3 text-[#15586f]" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Strict Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/50 p-4 backdrop-blur-[2px]">
          <div className="modal-surface max-h-[92vh] w-full max-w-md overflow-y-auto border-[#75b1bd] bg-[#f6f6f6] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">
                Record Payment · {order.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold">Payment Method *</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="mt-1 w-full border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold">Reference / UTR # *</label>
                <input
                  type="text"
                  required
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold">Amount Collected (INR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={order.balanceDue}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="mt-1 w-full tabular-nums border border-[#022021]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Date &amp; Timestamp *</label>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15586f]">
                    <Lock className="h-3 w-3" />
                    {isBackdated ? 'Unlocked' : 'Auto-Locked'}
                  </span>
                </div>
                <input
                  type="datetime-local"
                  required
                  readOnly={!isBackdated}
                  value={payTimestamp}
                  onChange={(e) => setPayTimestamp(e.target.value)}
                  className="w-full tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm"
                />
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBackdated}
                    onChange={(e) => {
                      const c = e.target.checked;
                      setIsBackdated(c);
                      if (!c) setPayTimestamp(getNowLocalDatetime());
                    }}
                  />
                  <span>Backdated Payment</span>
                </label>
              </div>
              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3 space-y-2">
                <label className="block font-semibold">
                  Uploaded Receipt Screenshot *
                </label>
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#15586f] bg-[#f6f6f6] py-3 text-xs font-medium text-[#15586f] cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>{proofFileName || 'Upload Receipt Screenshot'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProofUpload}
                    className="hidden"
                  />
                </label>
                {proofUrl && (
                  <img
                    src={proofUrl}
                    alt="Proof"
                    className="h-20 w-full object-contain bg-[#f6f6f6]"
                  />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="btn btn-outline px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isFormValid}
                  className={`rounded-full px-4 py-2 font-semibold ${
                    isFormValid
                      ? 'btn-accept cursor-pointer'
                      : 'bg-[#022021]/25 text-[#022021]/60 cursor-not-allowed'
                  }`}
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proof Lightbox */}
      {previewProofUrl && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#022021]/60 p-4 backdrop-blur-sm"
          onClick={() => setPreviewProofUrl(null)}
        >
          <GlassCard
            className="max-w-md p-4 shadow-2xl"
            onClick={() => {}}
          >
            <img
              src={previewProofUrl}
              alt="Payment proof"
              className="max-h-[65vh] w-full rounded-xl object-contain"
            />
          </GlassCard>
        </div>
      )}
    </PageShell>
  );
};
