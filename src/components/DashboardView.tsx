import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Layers,
  PackageCheck,
  Scissors,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  BoqSheet,
  Client,
  Order,
  ProductCategory,
  ProductMaster,
  ProductionStage,
  Role,
  SalesRepProfile,
  TaskItem,
  Timeframe,
} from '../types/domain';
import { getStageDotHex } from '../utils/pipeline';
import {
  ACTIVE_SALES_REP_ID,
  canViewTask,
  formatINR,
  isBusinessDataMasked,
  maskFinancial,
} from '../utils/rbac';
import { ProductIdentityStrip } from './ProductIdentityStrip';
import { SafetyRequest } from './TimedSafetyModal';
import {
  ActionButton,
  PageShell,
  PillToggle,
  StatusTag,
} from './ui/DesignSystem';
import { StagePill } from './ui/AtelierPrimitives';

interface DashboardViewProps {
  activeRole: Role;
  orders: Order[];
  clients: Client[];
  products: ProductMaster[];
  boqs: BoqSheet[];
  reps: SalesRepProfile[];
  tasks: TaskItem[];
  onNavigateToOrder: (orderId: string) => void;
  onUpdateOrderNotes: (orderId: string, notes: string) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

const ACTIVE_STAGES: ProductionStage[] = [
  'Sourcing',
  'Fabric Cutting',
  'Dyeing',
  'Printing',
  'Embroidery',
  'Stitching',
  'Fitting',
  'Trial',
  'Order Completion',
];

const CATEGORY_HEX: Record<ProductCategory, string> = {
  Sherwanis: '#15586f',
  Dresses: '#5C2D91',
  Suits: '#0078D7',
  Shirts: '#008272',
  Trousers: '#B4009E',
};

const TIMEFRAME_MULT: Record<Timeframe, number> = {
  Weekly: 0.25,
  Monthly: 1,
  Yearly: 11.4,
};

const MONTHS_12 = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeRole,
  orders,
  clients,
  products,
  boqs,
  reps,
  tasks,
  onNavigateToOrder,
  onUpdateOrderNotes,
  onRequestSafety,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('Monthly');
  const [isShimmering, setIsShimmering] = useState(false);
  const [selectedBottleneckStage, setSelectedBottleneckStage] =
    useState<ProductionStage | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editNotesText, setEditNotesText] = useState('');

  const handleTimeframeChange = (tf: Timeframe) => {
    if (tf === timeframe) return;
    setIsShimmering(true);
    setTimeframe(tf);
    window.setTimeout(() => setIsShimmering(false), 260);
  };

  const scopedOrders = useMemo(() => {
    if (activeRole === 'Sales Rep') {
      return orders.filter((o) => o.assignedRepId === ACTIVE_SALES_REP_ID);
    }
    return orders;
  }, [activeRole, orders]);

  const mult = TIMEFRAME_MULT[timeframe];
  const totalBooked = Math.round(
    scopedOrders.reduce((acc, o) => acc + o.totalValue, 0) * mult
  );
  const cashCollected = Math.round(
    scopedOrders.reduce((acc, o) => acc + o.advancePaid, 0) * mult
  );
  const pendingReceivables = Math.round(
    scopedOrders.reduce((acc, o) => acc + o.balanceDue, 0) * mult
  );
  const collectedRatio =
    totalBooked > 0 ? Math.round((cashCollected / totalBooked) * 100) : 0;

  const visibleReps = useMemo(() => {
    if (activeRole === 'Sales Rep') {
      return reps.filter((r) => r.id === ACTIVE_SALES_REP_ID);
    }
    return reps;
  }, [activeRole, reps]);

  const nowMs = Date.now();
  const visibleTasks = useMemo(
    () => tasks.filter((t) => canViewTask(activeRole, t, nowMs)),
    [activeRole, nowMs, tasks]
  );

  // Live Production Bottlenecks
  const stageBreakdown = useMemo(() => {
    const counts = new Map<ProductionStage, number>();
    ACTIVE_STAGES.forEach((s) => counts.set(s, 0));
    scopedOrders.forEach((o) => {
      if (o.currentStage !== 'Dispatched') {
        counts.set(o.currentStage, (counts.get(o.currentStage) ?? 0) + 1);
      }
    });
    return ACTIVE_STAGES.map((stage) => ({
      stage,
      count: counts.get(stage) ?? 0,
      color: getStageDotHex(stage),
    })).filter((item) => item.count > 0);
  }, [scopedOrders]);

  const totalBottleneckCount = stageBreakdown.reduce((s, i) => s + i.count, 0);

  const bottleneckOrders = useMemo(() => {
    if (!selectedBottleneckStage) return [];
    return scopedOrders.filter((o) => o.currentStage === selectedBottleneckStage);
  }, [scopedOrders, selectedBottleneckStage]);

  // Category-wise Sales Donut
  const categoryBreakdown = useMemo(() => {
    const map = new Map<ProductCategory, number>();
    scopedOrders.forEach((o) => {
      const prod = products.find((p) => p.id === o.productId);
      if (prod) {
        map.set(prod.category, (map.get(prod.category) ?? 0) + o.totalValue);
      }
    });
    const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
    return Array.from(map.entries()).map(([category, value]) => ({
      category,
      value,
      pct: total > 0 ? Math.round((value / total) * 100) : 0,
      color: CATEGORY_HEX[category],
    }));
  }, [products, scopedOrders]);

  const totalPiecesInProduction = useMemo(() => {
    return scopedOrders
      .filter((o) => o.currentStage !== 'Dispatched')
      .reduce((sum, o) => {
        if (o.orderType === 'B2B Matrix' && o.sizeRatio) {
          return sum + o.sizeRatio.S + o.sizeRatio.M + o.sizeRatio.L + o.sizeRatio.XL;
        }
        return sum + 1;
      }, 0);
  }, [scopedOrders]);

  const outfitsUnderConstruction = useMemo(
    () => scopedOrders.filter((o) => o.currentStage !== 'Dispatched').length,
    [scopedOrders]
  );

  const pendingFabricOrders = useMemo(
    () =>
      scopedOrders.filter(
        (o) => o.currentStage === 'Sourcing' || Boolean(o.pendingFabricNote)
      ),
    [scopedOrders]
  );

  // Velocity bars (Weekly / Monthly) and 12-Month Sales (Jan-Dec)
  const velocityBars = useMemo(() => {
    const labels =
      timeframe === 'Weekly'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : timeframe === 'Monthly'
        ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4']
        : MONTHS_12;
    const weights = [58, 74, 66, 88, 72, 94, 81, 69, 85, 92, 97, 89];
    return labels.map((label, idx) => {
      const pct = weights[idx % weights.length];
      return {
        label,
        pct,
        value: Math.round((totalBooked / labels.length) * (pct / 80)),
      };
    });
  }, [timeframe, totalBooked]);

  const handleSaveInlineEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    const target = editingOrder;
    const notesCopy = editNotesText.trim();
    setEditingOrder(null);
    onRequestSafety({
      mode: 'caution',
      title: `Update Order Notes · ${target.orderCode}?`,
      description: 'Editing order notes updates the live floor record.',
      confirmLabel: 'Save Order Update',
      onConfirm: () => onUpdateOrderNotes(target.id, notesCopy),
    });
  };

  // Reusable SVG Donut renderer
  const renderDonut = (
    slices: { label: string; value: number; color: string; onClick?: () => void }[],
    centerLabel: string,
    centerSub: string
  ) => {
    const total = Math.max(
      1,
      slices.reduce((s, item) => s + item.value, 0)
    );
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return (
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="transparent"
            stroke="#e2e8f0"
            strokeWidth="14"
          />
          {slices.map((sl) => {
            const dash = (sl.value / total) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={sl.label}
                cx="55"
                cy="55"
                r={radius}
                fill="transparent"
                stroke={sl.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-currentOffset}
                className={sl.onClick ? 'cursor-pointer transition-opacity hover:opacity-80' : ''}
                onClick={sl.onClick}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-bold tabular-nums text-[#022021]">
            {centerLabel}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#022021]/60">
            {centerSub}
          </span>
        </div>
      </div>
    );
  };

  // LEFT PANE: Financials & Sales Analytics
  const renderFinancialsPane = () => (
    <div className={`space-y-6 ${isShimmering ? 'opacity-60' : ''}`}>
      {/* Hero Booked Revenue Card */}
      <div
        className="kpi-gradient rounded-2xl p-6 text-[#f6f6f6] shadow-md"
        style={{ background: 'linear-gradient(135deg, #15586f 0%, #27859a 100%)' }}
      >
        <p className="font-display text-[18px] tracking-wide text-[#f6f6f6]">
          {timeframe} Booked Revenue
        </p>
        <p className="mt-1 font-display text-[32px] leading-tight tabular-nums text-[#f6f6f6]">
          {maskFinancial(activeRole, totalBooked)}
        </p>

        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap justify-between gap-2 font-editorial text-[15px] font-bold tabular-nums text-[#f6f6f6]">
            <span className="font-editorial text-[#f6f6f6]">
              Collected: {maskFinancial(activeRole, cashCollected)} ({collectedRatio}%)
            </span>
            <span className="font-editorial text-[#f6f6f6]">
              Pending: {maskFinancial(activeRole, pendingReceivables)}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#022021]/30">
            <div
              className="h-full rounded-full bg-[#75b1bd] transition-all duration-500"
              style={{ width: `${activeRole === 'Admin' ? 0 : collectedRatio}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bar Velocity / 12-Month Sales Chart */}
      <div className="glass-card border border-[#75b1bd]/40 bg-[#f6f6f6] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#022021]/10 pb-3">
          <div>
            <h2 className="font-display text-[20px] leading-snug text-[#022021] m-0">
              {timeframe === 'Yearly'
                ? '12-Month Sales Trajectory (Jan – Dec)'
                : `${timeframe} Revenue Velocity`}
            </h2>
            <p className="font-instruction text-sm font-normal text-[#15586f] m-0">
              {timeframe === 'Yearly'
                ? 'Full calendar year view (Jan–Dec)'
                : 'Booked revenue cadence'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-[28px] tabular-nums text-[#022021]">
              {maskFinancial(
                activeRole,
                Math.round(totalBooked / Math.max(1, velocityBars.length))
              )}
            </span>
            <TrendingUp className="h-5 w-5 text-[#15586f]" />
          </div>
        </div>

        {isShimmering ? (
          <div className="mt-4 h-44 w-full rounded-xl skeleton-shimmer" />
        ) : (
          <div
            className={`mt-4 grid items-end gap-2 h-44 ${
              timeframe === 'Yearly' ? 'grid-cols-12' : 'grid-cols-4 sm:grid-cols-7'
            }`}
          >
            {velocityBars.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-col items-center justify-end gap-1.5 h-full"
              >
                {timeframe !== 'Yearly' && (
                  <span className="font-editorial tabular-nums text-[15px] font-bold text-[#022021] whitespace-nowrap">
                    {activeRole === 'Admin' ? '***' : formatINR(bar.value)}
                  </span>
                )}
                <div className="w-full max-w-[40px] flex-1 flex items-end rounded-t-lg bg-[#75b1bd]/20 overflow-hidden">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-[#15586f] to-[#27859a] transition-all duration-500"
                    style={{ height: `${bar.pct}%` }}
                  />
                </div>
                <span className="font-editorial text-[13px] font-semibold text-[#022021]">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Conversion by Sales Rep + Category-wise Sales Donut */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-xl text-[#022021] border-b border-[#022021]/10 pb-2">
            Conversion by Sales Rep
          </h3>
          {visibleReps.map((rep) => {
            const rate = Math.round(
              (rep.convertedCount / Math.max(1, rep.leadsCount)) * 100
            );
            return (
              <div key={rep.id} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-editorial text-base font-semibold">
                    {activeRole === 'Admin' ? '***MASKED***' : rep.name}
                  </span>
                  <span className="tabular-nums font-bold text-[#15586f]">
                    {activeRole === 'Admin' ? '***' : `${rate}%`}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#022021]/8">
                  <div
                    className="h-full rounded-full bg-[#27859a]"
                    style={{ width: activeRole === 'Admin' ? '0%' : `${rate}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="glass-card p-5">
          <h3 className="font-display text-xl text-[#022021] border-b border-[#022021]/10 pb-2">
            Category-wise Sales
          </h3>
          <div className="mt-3 flex items-center gap-4">
            {renderDonut(
              categoryBreakdown.map((c) => ({
                label: c.category,
                value: c.value,
                color: c.color,
              })),
              `${categoryBreakdown.length}`,
              'Lines'
            )}
            <div className="flex-1 space-y-1.5 text-[13px]">
              {categoryBreakdown.map((c) => (
                <div key={c.category} className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.category}
                  </span>
                  <span className="tabular-nums font-bold text-[#022021]">
                    {activeRole === 'Admin' ? '***' : `${c.pct}%`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sales Rep / Manager Inline Recent Deals */}
      {(activeRole === 'Sales Rep' || activeRole === 'Sales Manager') && (
        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-xl text-[#022021] border-b border-[#022021]/10 pb-2">
            Recent Deals (4s Caution Quick-Edit)
          </h3>
          {scopedOrders.slice(0, 4).map((ord) => {
            const prod = products.find((p) => p.id === ord.productId);
            const cli = clients.find((c) => c.id === ord.clientId);
            return (
              <div
                key={ord.id}
                className="rounded-xl border border-[#022021]/10 bg-[#f6f6f6]/70 p-3 space-y-2"
              >
                <ProductIdentityStrip
                  product={prod}
                  shadeTone={ord.shadeTone}
                  shadeHex={ord.shadeHex}
                  clientName={cli?.name}
                  repName={ord.assignedRepName}
                  activeRole={activeRole}
                  compact
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <StagePill stage={ord.currentStage} />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOrder(ord);
                        setEditNotesText(ord.referenceNotes);
                      }}
                      className="btn btn-caution"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateToOrder(ord.id)}
                      className="btn btn-outline"
                    >
                      Track <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // RIGHT PANE: Production & Interactive Bottlenecks
  const renderProductionPane = () => (
    <div className="space-y-4">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#15586f]">
            <span>Pieces in Production</span>
            <Layers className="h-4 w-4 text-[#15586f]" />
          </div>
          <p className="mt-1 font-display text-[32px] leading-tight tabular-nums text-[#022021]">
            {totalPiecesInProduction}
          </p>
          <p className="font-instruction mt-0.5 text-[13px] text-[#022021]/70">
            Bespoke + B2B matrix units
          </p>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#15586f]">
            <span>Outfits Under Construction</span>
            <PackageCheck className="h-4 w-4 text-[#27859a]" />
          </div>
          <p className="mt-1 font-display text-[32px] leading-tight tabular-nums text-[#022021]">
            {outfitsUnderConstruction}
          </p>
          <p className="font-instruction mt-0.5 text-[13px] text-[#022021]/70">
            Active floor work orders
          </p>
        </div>
      </div>

      {/* Interactive Production Bottlenecks Donut + Stage Pills */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between border-b border-[#022021]/10 pb-2.5">
          <div>
            <h2 className="font-display text-[20px] leading-snug text-[#022021] m-0">
              Interactive Production Bottlenecks
            </h2>
            <p className="font-instruction text-sm text-[#15586f] m-0">
              Click any slice or stage pill to drill down &amp; jump to Manufacturing
            </p>
          </div>
          <Scissors className="h-4 w-4 text-[#15586f]" />
        </div>

        <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
          {renderDonut(
            stageBreakdown.map((item) => ({
              label: item.stage,
              value: item.count,
              color: item.color,
              onClick: () =>
                setSelectedBottleneckStage(
                  selectedBottleneckStage === item.stage ? null : item.stage
                ),
            })),
            `${totalBottleneckCount}`,
            'Active'
          )}

          <div className="grid w-full flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
            {stageBreakdown.map(({ stage, count }) => {
              const isSelected = selectedBottleneckStage === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() =>
                    setSelectedBottleneckStage(isSelected ? null : stage)
                  }
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#15586f] bg-[#15586f]/10 ring-1 ring-[#15586f]'
                      : 'border-[#022021]/10 bg-[#f6f6f6]/70 hover:border-[#75b1bd]'
                  }`}
                >
                  <StagePill stage={stage} active={isSelected} />
                  <span className="inline-flex items-center gap-0.5 tabular-nums text-xs font-bold text-[#022021]">
                    {count} {count === 1 ? 'order' : 'orders'}
                    <ChevronRight className="h-3.5 w-3.5 text-[#15586f]" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* One-Click Bottleneck Drill-Down */}
        {selectedBottleneckStage && (
          <div className="mt-4 rounded-xl border border-[#15586f]/35 bg-[#f6f6f6]/90 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold uppercase tracking-wider text-[#15586f]">
                {selectedBottleneckStage} ({bottleneckOrders.length} stuck)
              </span>
              <button
                type="button"
                onClick={() => setSelectedBottleneckStage(null)}
                className="rounded-full p-1 text-[#022021]/60 hover:bg-[#f6f6f6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {bottleneckOrders.map((ord) => {
              const prod = products.find((p) => p.id === ord.productId);
              const cli = clients.find((c) => c.id === ord.clientId);
              return (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#022021]/10 bg-[#f6f6f6] p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <ProductIdentityStrip
                      product={prod}
                      shadeTone={ord.shadeTone}
                      shadeHex={ord.shadeHex}
                      thumbnailUrl={
                        ord.images[0]?.dataUrl ?? prod?.images[0]?.dataUrl
                      }
                      clientName={cli?.name}
                      repName={ord.assignedRepName}
                      activeRole={activeRole}
                      compact
                    />
                  </div>
                  <ActionButton
                    type="button"
                    variant="primary-dark"
                    onClick={() => onNavigateToOrder(ord.id)}
                  >
                    Jump to Manufacturing →
                  </ActionButton>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Role-Specific Extra Cards (BOM Readiness for Brand Head / Tasks for Ops & Sales) */}
      {activeRole === 'Brand Head' && (
        <div className="glass-card p-5 space-y-2.5">
          <h3 className="font-display text-xl text-[#022021] border-b border-[#022021]/10 pb-2">
            BOM / BOQ Readiness
          </h3>
          {boqs.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded-xl bg-[#f6f6f6]/75 px-3 py-2 text-xs"
            >
              <span className="font-semibold">
                {b.code} · {b.title}
              </span>
              <span
                className={
                  b.status === 'Approved'
                    ? 'text-[#15586f] font-bold'
                    : 'text-[#27859a] font-bold'
                }
              >
                {b.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {(activeRole === 'Sales Rep' ||
        activeRole === 'Sales Manager' ||
        activeRole === 'Operations Rep') && (
        <div className="glass-card p-5">
          <div className="flex items-center justify-between border-b border-[#022021]/10 pb-2">
            <h3 className="font-display text-xl text-[#022021]">
              Pending Role-Scoped Tasks ({visibleTasks.filter((t) => !t.completed).length})
            </h3>
            <CheckCircle2 className="h-4 w-4 text-[#15586f]" />
          </div>
          <div className="mt-2 divide-y divide-[#022021]/8">
            {visibleTasks
              .filter((t) => !t.completed)
              .map((t) => (
                <div key={t.id} className="py-2 text-xs flex justify-between gap-2">
                  <span className="font-medium">
                    {isBusinessDataMasked(activeRole) ? '***MASKED***' : t.title}
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-[#15586f]">
                    SLA {t.escalationDurationMinutes}m
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Pending Fabrics & Raw Materials Alert Card */}
      <div className="glass-card border-[#27859a]/50 p-5">
        <div className="flex items-center justify-between border-b border-[#022021]/10 pb-2.5">
          <h3 className="font-display text-xl text-[#022021]">
            Pending Fabrics &amp; Raw Materials ({pendingFabricOrders.length})
          </h3>
          <AlertTriangle className="h-4 w-4 text-[#27859a]" />
        </div>
        <div className="mt-3 space-y-2">
          {pendingFabricOrders.map((ord) => {
            const prod = products.find((p) => p.id === ord.productId);
            const cli = clients.find((c) => c.id === ord.clientId);
            return (
              <div
                key={ord.id}
                onClick={() => onNavigateToOrder(ord.id)}
                className="rounded-xl border border-[#022021]/10 bg-[#f6f6f6]/80 p-2.5 hover:border-[#15586f] cursor-pointer"
              >
                <ProductIdentityStrip
                  product={prod}
                  shadeTone={ord.shadeTone}
                  shadeHex={ord.shadeHex}
                  clientName={cli?.name}
                  activeRole={activeRole}
                  compact
                />
                <p className="mt-1 text-[13px] font-semibold text-[#27859a]">
                  {ord.pendingFabricNote ?? ord.swatchLabel}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <PageShell
      eyebrow={`50/50 Split Command · ${activeRole}`}
      title="Executive & Role Dashboard"
      rightSlot={
        <PillToggle
          options={[
            { value: 'Weekly', label: 'Weekly' },
            { value: 'Monthly', label: 'Monthly' },
            { value: 'Yearly', label: 'Yearly' },
          ]}
          value={timeframe}
          onChange={handleTimeframeChange}
        />
      }
    >
      {/* 50/50 Side-by-Side Split Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="max-h-[calc(100vh-170px)] overflow-y-auto pr-1 space-y-4">
          <StatusTag tone="lavender" className="sticky top-0 z-10 uppercase tracking-wider text-xs">
            {activeRole === 'Operations Rep'
              ? 'Floor Workload & Analytics'
              : 'Financials & Sales Analytics'}
          </StatusTag>
          {activeRole === 'Operations Rep'
            ? renderProductionPane()
            : renderFinancialsPane()}
        </section>

        <section className="max-h-[calc(100vh-170px)] overflow-y-auto pr-1 space-y-4">
          <StatusTag tone="lavender" className="sticky top-0 z-10 uppercase tracking-wider text-xs">
            Production &amp; Interactive Bottlenecks
          </StatusTag>
          {renderProductionPane()}
        </section>
      </div>

      {/* Inline Quick-Update Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#75b1bd]/80 bg-[#f6f6f6]/95 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">
                Quick Update · {editingOrder.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveInlineEdit} className="mt-4 space-y-4 text-xs">
              <textarea
                rows={3}
                required
                value={editNotesText}
                onChange={(e) => setEditNotesText(e.target.value)}
                className="w-full rounded-xl border border-[#022021]/20 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="rounded-xl border border-[#022021]/20 px-4 py-2 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-accept"
                >
                  Review &amp; Save (4s Delay)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
};
