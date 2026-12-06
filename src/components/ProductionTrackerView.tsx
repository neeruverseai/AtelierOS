import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Expand,
  Lock,
  RotateCcw,
  Ruler,
  Undo2,
  Wrench,
  X,
} from 'lucide-react';
import {
  Client,
  MediaAttachment,
  Order,
  ProductMaster,
  ProductionStage,
  Role,
} from '../types/domain';
import { getNextStage, getPreviousStage } from '../utils/pipeline';
import { ACTIVE_SALES_REP_ID, maskClientName } from '../utils/rbac';
import { MultiImageUploader } from './MultiImageUploader';
import { SafetyRequest } from './TimedSafetyModal';
import {
  GlassCard,
  PageShell,
  PillButton,
  PillToggle,
  StagePill,
  UnifiedTag,
} from './ui/AtelierPrimitives';

interface ProductionTrackerViewProps {
  activeRole: Role;
  orders: Order[];
  clients: Client[];
  products: ProductMaster[];
  focusedOrderId?: string | null;
  onClearFocus?: () => void;
  onAdvanceStage: (orderId: string) => void;
  onRevertStage: (orderId: string, reason: string) => void;
  onTriggerRefinish: (orderId: string, notes: string) => void;
  onClearRefinish: (orderId: string) => void;
  onUpdateOrderImages: (orderId: string, images: MediaAttachment[]) => void;
  onRequestDispatch: (order: Order) => void;
  onLogAlteration: (
    orderId: string,
    notes: string,
    routedTo: 'Stitching' | 'Embroidery'
  ) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

export const ProductionTrackerView: React.FC<ProductionTrackerViewProps> = ({
  activeRole,
  orders,
  clients,
  products,
  focusedOrderId,
  onClearFocus,
  onAdvanceStage,
  onRevertStage,
  onTriggerRefinish,
  onClearRefinish,
  onUpdateOrderImages,
  onRequestDispatch,
  onLogAlteration,
  onRequestSafety,
}) => {
  const [stageFilter, setStageFilter] = useState<'All' | ProductionStage>('All');
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [alteringOrder, setAlteringOrder] = useState<Order | null>(null);
  const [altNotes, setAltNotes] = useState('');
  const [altRoute, setAltRoute] = useState<'Stitching' | 'Embroidery'>('Stitching');

  const scopedOrders = useMemo(() => {
    const base =
      activeRole === 'Sales Rep'
        ? orders.filter((o) => o.assignedRepId === ACTIVE_SALES_REP_ID)
        : orders;

    if (focusedOrderId) {
      return base.filter((o) => o.id === focusedOrderId);
    }
    if (stageFilter === 'All') return base;
    return base.filter((o) => o.currentStage === stageFilter);
  }, [activeRole, focusedOrderId, orders, stageFilter]);

  const toggleExpand = (orderId: string) => {
    setExpandedOrderIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const handleAlterationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alteringOrder || !altNotes.trim()) return;
    const targetOrder = alteringOrder;
    const notesCopy = altNotes.trim();
    const routeCopy = altRoute;
    setAlteringOrder(null);

    onRequestSafety({
      mode: 'caution',
      title: `Confirm Trial Alteration · ${targetOrder.orderCode}`,
      description: `Re-routing from Trial back to ${routeCopy} preserves completed early stages and increments the rework counter.`,
      confirmLabel: 'Route for Alteration',
      onConfirm: () => onLogAlteration(targetOrder.id, notesCopy, routeCopy),
    });
  };

  const stageTabs: ('All' | ProductionStage)[] = [
    'All',
    'Sourcing',
    'Fabric Cutting',
    'Dyeing',
    'Printing',
    'Embroidery',
    'Stitching',
    'Fitting',
    'Trial',
    'Order Completion',
    'Dispatched',
  ];

  return (
    <PageShell
      eyebrow="Compact Floor Tracker · 3-Stage Window"
      title="Manufacturing & Operations"
      rightSlot={
        focusedOrderId && onClearFocus ? (
          <PillButton type="button" variant="soft" onClick={onClearFocus}>
            <X className="h-3.5 w-3.5" />
            Focused Garment — Show All
          </PillButton>
        ) : (
          <UnifiedTag variant="channel">
            Garment-first hierarchy · 7 stage colors
          </UnifiedTag>
        )
      }
    >
      {/* Unified PillToggle Stage Filter Bar */}
      {!focusedOrderId && (
        <PillToggle
          options={stageTabs.map((st) => ({ value: st, label: st }))}
          value={stageFilter}
          onChange={setStageFilter}
        />
      )}

      {/* Compact GlassCard Garment Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {scopedOrders.map((order) => {
          const client = clients.find((c) => c.id === order.clientId);
          const product = products.find((p) => p.id === order.productId);
          const measurement = client?.measurements.find(
            (m) => m.id === order.measurementSnapshotId
          );
          const nextStage = getNextStage(order.stages, order.currentStage);
          const prevStage = getPreviousStage(order.stages, order.currentStage);
          const isTrial = order.currentStage === 'Trial';
          const isNextDispatch = nextStage === 'Dispatched';
          const isExpanded = Boolean(expandedOrderIds[order.id]);
          const thumb = order.images[0]?.dataUrl ?? product?.images[0]?.dataUrl;

          return (
            <GlassCard
              key={order.id}
              className={`p-5 ${
                order.refinishFlagged ? 'ring-2 ring-[#27859a]/60' : ''
              }`}
            >
              {/* Top Garment-First Row */}
              <div className="flex items-start gap-4">
                <button
                  type="button"
                  onClick={() => thumb && setPreviewImg(thumb)}
                  className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#75b1bd]/50 bg-[#f6f6f6] cursor-pointer"
                >
                  {thumb && (
                    <>
                      <img
                        src={thumb}
                        alt={product?.name ?? order.orderCode}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-[#022021]/40 opacity-0 transition-opacity group-hover:opacity-100">
                        <Expand className="h-4 w-4 text-[#f6f6f6]" />
                      </span>
                    </>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <UnifiedTag variant="article">
                        {product?.articleNumber ?? order.orderCode}
                      </UnifiedTag>
                      <UnifiedTag variant="color" colorHex={order.shadeHex}>
                        {order.shadeTone}
                      </UnifiedTag>
                      {order.reworkCount > 0 && (
                        <UnifiedTag variant="vip">
                          Rework: {order.reworkCount}
                        </UnifiedTag>
                      )}
                    </div>
                    <span className="tabular-nums text-[13px] font-semibold text-[#15586f]">
                      {order.orderCode}
                    </span>
                  </div>

                  <h2 className="mt-1.5 truncate text-lg font-semibold text-[#022021]">
                    {product?.name ?? 'Custom Garment'}
                  </h2>

                  <p className="text-[13px] text-[#15586f]">
                    Client: {maskClientName(activeRole, client?.name ?? 'Unknown')} · Rep:{' '}
                    {activeRole === 'Admin' ? '***MASKED***' : order.assignedRepName}
                  </p>

                  {/* 4 Major Data Points */}
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#75b1bd]/40 pt-2.5 text-[13px] sm:grid-cols-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#15586f]/70">
                        Order Date
                      </span>
                      <p className="tabular-nums font-semibold text-[#022021]">
                        {order.createdAt}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#15586f]/70">
                        Delivery Deadline
                      </span>
                      <p className="tabular-nums font-semibold text-[#022021]">
                        {order.dueDate}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#15586f]/70">
                        Required Fabrics
                      </span>
                      <p className="truncate font-semibold text-[#022021]" title={order.swatchLabel}>
                        {order.swatchLabel}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#15586f]/70">
                        Current Stage
                      </span>
                      <div className="mt-0.5">
                        <StagePill stage={order.currentStage} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3-Stage Window: [Previous] -> [Current] -> [Next] */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#75b1bd]/40 pt-3 text-[13px]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#15586f]/70 mr-1">
                  3-Stage Window:
                </span>
                {prevStage ? (
                  <StagePill stage={prevStage} className="opacity-75" />
                ) : (
                  <UnifiedTag variant="color">Start</UnifiedTag>
                )}
                <span className="text-[#15586f]/70">→</span>
                <StagePill stage={order.currentStage} active />
                <span className="text-[#15586f]/70">→</span>
                {nextStage ? (
                  <StagePill stage={nextStage} className="opacity-75" />
                ) : (
                  <UnifiedTag variant="color">Complete</UnifiedTag>
                )}
              </div>

              {/* Controls Row (100% PillButtons) */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#75b1bd]/40 pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {prevStage && (
                    <PillButton
                      type="button"
                      variant="caution"
                      onClick={() =>
                        onRequestSafety({
                          mode: 'caution',
                          title: `Revert ${order.orderCode} to ${prevStage}?`,
                          description: `Stepping backward from ${order.currentStage} to ${prevStage} logs a failure reason and notifies the floor lead.`,
                          confirmLabel: `Revert to ${prevStage}`,
                          requireReason: true,
                          reasonLabel: 'Failure / Revert Reason',
                          onConfirm: (reason) =>
                            onRevertStage(order.id, reason ?? 'Stage reverted'),
                        })
                      }
                      className="px-3 py-1 text-[13px]"
                    >
                      <Undo2 className="h-3 w-3" />
                      {isTrial ? 'Revert to Trial Finish' : `Revert (${prevStage})`}
                    </PillButton>
                  )}

                  {!order.refinishFlagged ? (
                    <PillButton
                      type="button"
                      variant="caution"
                      onClick={() =>
                        onRequestSafety({
                          mode: 'caution',
                          title: `Refinish / Alter on ${order.currentStage}?`,
                          description: `Flags ${order.orderCode} for refinishing in ${order.currentStage} and increments rework count.`,
                          confirmLabel: 'Flag Refinish',
                          requireReason: true,
                          reasonLabel: 'Refinish Notes',
                          onConfirm: (notes) =>
                            onTriggerRefinish(order.id, notes ?? 'Refinish'),
                        })
                      }
                      className="px-3 py-1 text-[13px]"
                    >
                      <Wrench className="h-3 w-3" />
                      Refinish
                    </PillButton>
                  ) : (
                    <PillButton
                      type="button"
                      variant="accept"
                      onClick={() => onClearRefinish(order.id)}
                      className="px-3 py-1 text-[13px]"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Clear Refinish
                    </PillButton>
                  )}

                  {isTrial && (
                    <PillButton
                      type="button"
                      variant="caution"
                      onClick={() => {
                        setAlteringOrder(order);
                        setAltNotes('');
                        setAltRoute('Stitching');
                      }}
                      className="px-3 py-1 text-[13px]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Trial Alteration
                    </PillButton>
                  )}

                  {nextStage && (
                    <PillButton
                      type="button"
                      variant={
                        isNextDispatch && order.balanceDue > 0
                          ? 'caution'
                          : 'accept'
                      }
                      onClick={() =>
                        isNextDispatch
                          ? onRequestDispatch(order)
                          : onAdvanceStage(order.id)
                      }
                      className="px-3.5 py-1 text-[13px]"
                    >
                      {isNextDispatch && order.balanceDue > 0 && (
                        <Lock className="h-3 w-3" />
                      )}
                      <span>
                        {isNextDispatch
                          ? 'After Advance Dispatch'
                          : `Advance → ${nextStage}`}
                      </span>
                      <ArrowRight className="h-3 w-3" />
                    </PillButton>
                  )}
                </div>

                <PillButton
                  type="button"
                  variant="secondary"
                  onClick={() => toggleExpand(order.id)}
                  className="px-3 py-1 text-[13px]"
                >
                  <span>{isExpanded ? 'Hide Details' : 'View More'}</span>
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </PillButton>
              </div>

              {/* Expanded Inline Detail Drawer */}
              {isExpanded && (
                <div className="mt-4 space-y-3 rounded-2xl border border-[#75b1bd]/50 bg-[#f6f6f6]/80 p-4 text-xs">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#15586f]">
                      <Ruler className="h-3 w-3" />
                      {order.orderType === 'B2B Matrix'
                        ? 'B2B Size-Ratio Matrix'
                        : `Bespoke Measurements ${measurement ? `(v${measurement.version})` : ''}`}
                    </p>
                    {order.orderType === 'B2B Matrix' && order.sizeRatio ? (
                      <div className="mt-1.5 grid grid-cols-4 gap-2 text-center">
                        {(['S', 'M', 'L', 'XL'] as const).map((sz) => (
                          <div
                            key={sz}
                            className="rounded-xl border border-[#75b1bd]/50 bg-[#f6f6f6] py-1.5"
                          >
                            <span className="text-xs text-[#15586f]">{sz}</span>
                            <p className="tabular-nums font-bold">{order.sizeRatio![sz]}</p>
                          </div>
                        ))}
                      </div>
                    ) : measurement ? (
                      <div className="mt-1.5 space-y-1">
                        <div className="grid grid-cols-3 gap-2 tabular-nums sm:grid-cols-6">
                          <span>Ch: <strong>{measurement.chest}"</strong></span>
                          <span>Wa: <strong>{measurement.waist}"</strong></span>
                          <span>Hp: <strong>{measurement.hip}"</strong></span>
                          <span>Sh: <strong>{measurement.shoulder}"</strong></span>
                          <span>Sl: <strong>{measurement.sleeve}"</strong></span>
                          <span>Ln: <strong>{measurement.length}"</strong></span>
                        </div>
                        <p className="italic text-[#022021]/75">{measurement.fitNotes}</p>
                      </div>
                    ) : (
                      <p className="mt-1 text-[#15586f]">Standard block sizing.</p>
                    )}
                  </div>

                  {order.accessories.length > 0 && (
                    <div className="border-t border-[#75b1bd]/50 pt-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#15586f]">
                        Accessories
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {order.accessories.map((acc) => (
                          <UnifiedTag key={acc.id} variant="color">
                            {acc.quantity}× {acc.category}: {acc.specification}
                          </UnifiedTag>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-[#75b1bd]/50 pt-2">
                    <MultiImageUploader
                      images={order.images}
                      onChange={(imgs) => onUpdateOrderImages(order.id, imgs)}
                      compact
                    />
                  </div>

                  {(order.alterationLog.length > 0 || order.revertLog.length > 0) && (
                    <div className="border-t border-[#75b1bd]/50 pt-2 space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#15586f]">
                        SOP &amp; Rework Audit History
                      </p>
                      {order.alterationLog.map((alt) => (
                        <p key={alt.id} className="text-[13px]">
                          [{alt.loggedAt}] <strong>{alt.kind}</strong> ({alt.stage}): {alt.notes}
                        </p>
                      ))}
                      {order.revertLog.map((rev) => (
                        <p key={rev.id} className="text-[13px] text-[#27859a]">
                          [{rev.revertedAt}] <strong>Reverted</strong> {rev.fromStage} → {rev.toStage}: {rev.reason}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </GlassCard>
          );
        })}
      </div>

      {/* Modal: Needs Trial Alteration */}
      {alteringOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-sm">
          <GlassCard className="w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#75b1bd]/50 pb-3">
              <h2 className="text-xl font-semibold text-[#022021]">
                Trial Alteration · {alteringOrder.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setAlteringOrder(null)}
                className="rounded-full p-1 hover:bg-[#75b1bd]/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAlterationSubmit} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-semibold">Route Back To Stage</label>
                <select
                  value={altRoute}
                  onChange={(e) =>
                    setAltRoute(e.target.value as 'Stitching' | 'Embroidery')
                  }
                  className="mt-1 w-full rounded-xl border border-[#75b1bd] bg-[#f6f6f6] px-3 py-2 text-sm"
                >
                  <option value="Stitching">Stitching</option>
                  {alteringOrder.stages.includes('Embroidery') && (
                    <option value="Embroidery">Embroidery</option>
                  )}
                </select>
              </div>
              <div>
                <label className="font-semibold">Alteration Notes</label>
                <textarea
                  rows={3}
                  required
                  value={altNotes}
                  onChange={(e) => setAltNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#75b1bd] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <PillButton
                  type="button"
                  variant="secondary"
                  onClick={() => setAlteringOrder(null)}
                >
                  Cancel
                </PillButton>
                <PillButton type="submit" variant="caution">
                  Continue (4s Caution)
                </PillButton>
              </div>
            </form>
          </GlassCard>
        </div>
      )}

      {/* Image Preview Lightbox */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#022021]/60 p-4 backdrop-blur-sm"
          onClick={() => setPreviewImg(null)}
        >
          <GlassCard
            className="max-w-md p-4 shadow-2xl"
            onClick={() => {}}
          >
            <img
              src={previewImg}
              alt="Garment preview"
              className="max-h-[65vh] w-full rounded-xl object-contain"
            />
          </GlassCard>
        </div>
      )}
    </PageShell>
  );
};
