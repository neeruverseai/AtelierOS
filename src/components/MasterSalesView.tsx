import React, { useMemo } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import { Client, Order, ProductMaster, Role } from '../types/domain';
import {
  ACTIVE_SALES_REP_ID,
  isFinancialHidden,
  maskClientName,
  maskFinancial,
} from '../utils/rbac';
import { ProductIdentityStrip } from './ProductIdentityStrip';
import { SafetyRequest } from './TimedSafetyModal';
import {
  GlassCard,
  PageShell,
  PillButton,
  StagePill,
  UnifiedTag,
} from './ui/AtelierPrimitives';

interface MasterSalesViewProps {
  activeRole: Role;
  orders: Order[];
  clients: Client[];
  products: ProductMaster[];
  onViewTransactions: (orderId: string) => void;
  onRequestDispatch: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

export const MasterSalesView: React.FC<MasterSalesViewProps> = ({
  activeRole,
  orders,
  clients,
  products,
  onViewTransactions,
  onRequestDispatch,
  onDeleteOrder,
  onRequestSafety,
}) => {
  const scopedOrders = useMemo(() => {
    if (activeRole === 'Sales Rep') {
      return orders.filter((o) => o.assignedRepId === ACTIVE_SALES_REP_ID);
    }
    return orders;
  }, [activeRole, orders]);

  return (
    <PageShell
      eyebrow="Commercial Ledger & Split-Payment Dispatch Lock"
      title="Master Sales List"
      rightSlot={
        <UnifiedTag variant="channel" className="font-instruction text-[13px]">
          <Lock className="h-3.5 w-3.5" />
          <span>Dispatch Lock active on Balance Due &gt; ₹0</span>
        </UnifiedTag>
      }
    >
      {/* Unified GlassCard Table */}
      <GlassCard className="overflow-x-auto">
        <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#15586f]/20 bg-[#75b1bd]/15 text-xs font-semibold tracking-wider text-[#15586f] uppercase">
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Product Identity &amp; Client</th>
              <th className="px-4 py-3.5">Deal Stage</th>
              <th className="px-4 py-3.5 text-right">Total Value</th>
              <th className="px-4 py-3.5 text-right">Paid</th>
              <th className="px-4 py-3.5 text-right">Balance Due</th>
              <th className="px-4 py-3.5">Live Production</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#75b1bd]/25">
            {scopedOrders.map((order) => {
              const client = clients.find((c) => c.id === order.clientId);
              const product = products.find((p) => p.id === order.productId);
              const isDispatched = order.currentStage === 'Dispatched';
              const hasBalance = order.balanceDue > 0;

              return (
                <tr
                  key={order.id}
                  className="transition-colors hover:bg-[#75b1bd]/10"
                >
                  <td className="px-4 py-3.5 align-top">
                    <span className="tabular-nums font-semibold text-[#15586f]">
                      {order.orderCode}
                    </span>
                    <p className="text-[13px] text-[#022021]/65">
                      {order.orderType} · Due {order.dueDate}
                    </p>
                  </td>

                  <td className="px-4 py-3 min-w-[280px]">
                    <ProductIdentityStrip
                      product={product}
                      shadeTone={order.shadeTone}
                      shadeHex={order.shadeHex}
                      thumbnailUrl={
                        order.images[0]?.dataUrl ?? product?.images[0]?.dataUrl
                      }
                      clientName={client?.name ?? 'Unknown'}
                      repName={order.assignedRepName}
                      activeRole={activeRole}
                      compact
                    />
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <UnifiedTag variant="channel">{order.dealStage}</UnifiedTag>
                    {order.dispatchOverride && (
                      <p
                        title={order.dispatchOverride.reason}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#27859a]"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        Override by {order.dispatchOverride.overriddenBy}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right tabular-nums font-medium text-[#022021] align-top">
                    {maskFinancial(activeRole, order.totalValue)}
                  </td>

                  <td className="px-4 py-3.5 text-right tabular-nums text-[#107C10] font-medium align-top">
                    {maskFinancial(activeRole, order.advancePaid)}
                  </td>

                  <td className="px-4 py-3.5 text-right tabular-nums align-top">
                    {hasBalance ? (
                      <span className="font-semibold text-[#D83B01]">
                        {maskFinancial(activeRole, order.balanceDue)}
                      </span>
                    ) : (
                      <span className="inline-flex h-6 items-center rounded-full border border-[#107C10]/30 bg-[#107C10]/12 px-2.5 text-xs font-semibold text-[#107C10] whitespace-nowrap">
                        Paid in Full ✓
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <StagePill stage={order.currentStage} />
                  </td>

                  <td className="px-4 py-3.5 text-right align-top">
                    <div className="inline-flex items-center gap-1.5">
                      {!isFinancialHidden(activeRole) && (
                        <PillButton
                          type="button"
                          variant="soft"
                          onClick={() => onViewTransactions(order.id)}
                        >
                          <FileSpreadsheet className="h-3 w-3" />
                          View Transaction History
                        </PillButton>
                      )}

                      {!isDispatched ? (
                        <PillButton
                          type="button"
                          variant={hasBalance ? 'caution' : 'accept'}
                          onClick={() => onRequestDispatch(order)}
                          className="px-3 py-1 text-[13px]"
                        >
                          {hasBalance ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            <Truck className="h-3 w-3" />
                          )}
                          Dispatch
                        </PillButton>
                      ) : (
                        <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-[#107C10]/30 bg-[#107C10]/12 px-2.5 text-xs font-semibold text-[#107C10] whitespace-nowrap">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Sent
                        </span>
                      )}

                      {(activeRole === 'Owner' ||
                        activeRole === 'Sales Manager') && (
                        <PillButton
                          type="button"
                          variant="delete"
                          onClick={() =>
                            onRequestSafety({
                              mode: 'delete',
                              title: `Delete Order ${order.orderCode}?`,
                              description: `Permanently delete order ${order.orderCode} for ${maskClientName(
                                activeRole,
                                client?.name ?? 'Client'
                              )}?`,
                              confirmLabel: 'Delete Order',
                              onConfirm: () => onDeleteOrder(order.id),
                            })
                          }
                          title="Delete Order"
                          className="!px-2 !py-1.5"
                        >
                          <Trash2 className="h-3 w-3" />
                        </PillButton>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </GlassCard>
    </PageShell>
  );
};
