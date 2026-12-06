import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Ruler,
  Trash2,
  X,
} from 'lucide-react';
import {
  BoqLineCategory,
  BoqSheet,
  FabricSopRecord,
  MeasurementFieldKey,
  ProductMaster,
  ProductionStage,
  Role,
  SopRecord,
} from '../types/domain';
import {
  canApproveBoq,
  canApproveSop,
  canViewBoqTab,
  formatINR,
} from '../utils/rbac';
import { SafetyRequest } from './TimedSafetyModal';
import {
  GlassCard,
  PageShell,
  PillButton,
  PillToggle,
  UnifiedTag,
} from './ui/AtelierPrimitives';

interface SopStudioViewProps {
  activeRole: Role;
  sops: SopRecord[];
  fabricSops: FabricSopRecord[];
  boqs: BoqSheet[];
  products: ProductMaster[];
  onSaveSop: (sop: SopRecord, isNew: boolean) => void;
  onApproveSop: (sopId: string) => void;
  onDeleteSop: (sopId: string) => void;
  onAddFabricSop: (fsop: FabricSopRecord) => void;
  onApproveFabricSop: (id: string) => void;
  onSaveBoq: (boq: BoqSheet, isNew: boolean) => void;
  onApproveBoq: (boqId: string) => void;
  onDeleteBoq: (boqId: string) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

const ALL_MEASUREMENT_KEYS: { key: MeasurementFieldKey; label: string }[] = [
  { key: 'chest', label: 'Chest' },
  { key: 'waist', label: 'Waist (Stomach)' },
  { key: 'hip', label: 'Hip / Seat' },
  { key: 'shoulderWidth', label: 'Shoulder Width' },
  { key: 'sleeveLength', label: 'Sleeve Length' },
  { key: 'armhole', label: 'Armhole' },
  { key: 'backDepth', label: 'Back Depth' },
  { key: 'neckCollar', label: 'Neck / Collar' },
  { key: 'garmentLength', label: 'Garment Length' },
  { key: 'trouserWaist', label: 'Trouser Waist' },
  { key: 'trouserSeat', label: 'Trouser Seat' },
  { key: 'thigh', label: 'Thigh' },
  { key: 'outseamLength', label: 'Outseam' },
  { key: 'inseamLength', label: 'Inseam' },
];

const BOQ_CATEGORIES: BoqLineCategory[] = [
  'Main Fabric',
  'Lining / Interlining',
  'Hand / Machine Embroidery',
  'Dyeing / Printing',
  'Tailoring / Karigar Labor',
  'Accessories',
];

export const SopStudioView: React.FC<SopStudioViewProps> = ({
  activeRole,
  sops,
  fabricSops,
  boqs,
  products,
  onSaveSop,
  onApproveSop,
  onDeleteSop,
  onAddFabricSop,
  onApproveFabricSop,
  onSaveBoq,
  onApproveBoq,
  onDeleteBoq,
  onRequestSafety,
}) => {
  const boqAllowed = canViewBoqTab(activeRole);
  const [studioTab, setStudioTab] = useState<'garment' | 'fabric' | 'boq'>(
    activeRole === 'Operations Rep' ? 'boq' : 'garment'
  );

  // Garment SOP Editor
  const [editingSop, setEditingSop] = useState<SopRecord | null>(null);
  const [isNewSop, setIsNewSop] = useState(false);

  // Fabric SOP Modal
  const [showFabricModal, setShowFabricModal] = useState(false);
  const [fCode, setFCode] = useState('FAB-NEW-04');
  const [fName, setFName] = useState('');
  const [fShrink, setFShrink] = useState('');
  const [fDye, setFDye] = useState('');
  const [fEmb, setFEmb] = useState('');

  // BOQ Editor
  const [editingBoq, setEditingBoq] = useState<BoqSheet | null>(null);
  const [isNewBoq, setIsNewBoq] = useState(false);

  const canApprove = canApproveSop(activeRole);
  const canApproveBoqSheet = canApproveBoq(activeRole);

  const moveStep = (index: number, direction: -1 | 1) => {
    if (!editingSop) return;
    const target = index + direction;
    if (target < 0 || target >= editingSop.steps.length) return;
    const nextSteps = [...editingSop.steps];
    const [moved] = nextSteps.splice(index, 1);
    nextSteps.splice(target, 0, moved);
    setEditingSop({ ...editingSop, steps: nextSteps });
  };

  const toggleMeasurementMandatory = (key: MeasurementFieldKey) => {
    if (!editingSop) return;
    const exists = editingSop.mandatoryMeasurements.includes(key);
    setEditingSop({
      ...editingSop,
      mandatoryMeasurements: exists
        ? editingSop.mandatoryMeasurements.filter((k) => k !== key)
        : [...editingSop.mandatoryMeasurements, key],
    });
  };

  const handleSaveSopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSop || !editingSop.title.trim()) return;
    const prepared: SopRecord = {
      ...editingSop,
      updatedAt: new Date().toISOString().split('T')[0],
      status: activeRole === 'Owner' ? editingSop.status : 'Pending Owner Approval',
    };
    if (isNewSop) {
      onSaveSop(prepared, true);
      setEditingSop(null);
    } else {
      onRequestSafety({
        mode: 'caution',
        title: `Update ${prepared.code}?`,
        description: 'Updating this Garment SOP changes measurement rules and step SLAs.',
        confirmLabel: 'Save SOP',
        onConfirm: () => {
          onSaveSop(prepared, false);
          setEditingSop(null);
        },
      });
    }
  };

  const handleCreateFabricSop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim()) return;
    onAddFabricSop({
      id: `fsop-${Date.now()}`,
      code: fCode,
      fabricName: fName.trim(),
      shrinkageRule: fShrink.trim(),
      dyeingRule: fDye.trim(),
      embroideryCompatibility: fEmb.trim(),
      linkedProductIds: [],
      status: activeRole === 'Owner' ? 'Approved' : 'Pending Owner Approval',
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setShowFabricModal(false);
    setFName('');
  };

  const openNewBoq = () => {
    setIsNewBoq(true);
    setEditingBoq({
      id: `boq-${Date.now()}`,
      code: `BOQ-${Math.floor(100 + Math.random() * 899)}`,
      title: 'Custom Bespoke Costing Sheet',
      linkedProductId: products[0]?.id ?? '',
      status: canApproveBoqSheet ? 'Approved' : 'Pending Approval',
      draftedByRole: activeRole,
      wastagePercent: 5,
      wholesaleMarkupPercent: 45,
      retailMarkupPercent: 95,
      updatedAt: new Date().toISOString().split('T')[0],
      items: [
        {
          id: `bl-${Date.now()}`,
          category: 'Main Fabric',
          description: 'Primary Fabric Yardage',
          unit: 'meters',
          quantity: 3.5,
          rate: 2500,
        },
      ],
    });
  };

  const calcBoqSummary = (boq: BoqSheet) => {
    const rawSubtotal = boq.items.reduce(
      (sum, item) => sum + item.quantity * item.rate,
      0
    );
    const logisticsPct = boq.logisticsPercent ?? 3;
    const withWastage = rawSubtotal * (1 + (boq.wastagePercent + logisticsPct) / 100);
    const wholesale = withWastage * (1 + boq.wholesaleMarkupPercent / 100);
    const retail = withWastage * (1 + boq.retailMarkupPercent / 100);
    return {
      rawSubtotal: Math.round(rawSubtotal),
      withWastage: Math.round(withWastage),
      wholesale: Math.round(wholesale),
      retail: Math.round(retail),
      logisticsPct,
    };
  };

  const handleSaveBoqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBoq || !editingBoq.title.trim()) return;
    const prepared: BoqSheet = {
      ...editingBoq,
      updatedAt: new Date().toISOString().split('T')[0],
      status: canApproveBoqSheet ? editingBoq.status : 'Pending Approval',
    };
    if (isNewBoq) {
      onSaveBoq(prepared, true);
      setEditingBoq(null);
    } else {
      onRequestSafety({
        mode: 'caution',
        title: `Update ${prepared.code}?`,
        description: 'Updating this BOQ / BOM recalculates wholesale & retail costing.',
        confirmLabel: 'Save BOQ Sheet',
        onConfirm: () => {
          onSaveBoq(prepared, false);
          setEditingBoq(null);
        },
      });
    }
  };

  const tabOptions: { value: 'garment' | 'fabric' | 'boq'; label: string }[] = [
    ...(activeRole !== 'Operations Rep'
      ? [
          { value: 'garment' as const, label: `Garment SOPs (${sops.length})` },
          { value: 'fabric' as const, label: `Fabric SOPs (${fabricSops.length})` },
        ]
      : []),
    ...(boqAllowed
      ? [{ value: 'boq' as const, label: `BOQ / BOM & Costing (${boqs.length})` }]
      : []),
  ];

  return (
    <PageShell
      eyebrow="Garment Blueprints, Fabric Handling & Costing BOM"
      title="SOP Studio & BOQ Builder"
      rightSlot={
        <PillToggle
          options={tabOptions}
          value={studioTab}
          onChange={setStudioTab}
        />
      }
    >

      {/* TAB 1: GARMENT SOPS */}
      {studioTab === 'garment' && activeRole !== 'Operations Rep' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <PillButton
              type="button"
              variant="accept"
              onClick={() => {
                setIsNewSop(true);
                setEditingSop({
                  id: `sop-${Date.now()}`,
                  code: `SOP-NEW-${Math.floor(10 + Math.random() * 89)}`,
                  title: '',
                  templateType: 'Custom',
                  category: 'Sherwanis',
                  status: activeRole === 'Owner' ? 'Approved' : 'Pending Owner Approval',
                  createdByRole: activeRole,
                  updatedAt: new Date().toISOString().split('T')[0],
                  mandatoryMeasurements: ['chest', 'waist', 'shoulderWidth', 'sleeveLength', 'garmentLength'],
                  steps: [
                    {
                      id: `st-${Date.now()}`,
                      stage: 'Sourcing',
                      title: 'Material Inspection',
                      escalationDurationMinutes: 60,
                      optional: false,
                      enabled: true,
                      instructions: 'Verify fabric lot.',
                    },
                  ],
                });
              }}
            >
              <Plus className="h-4 w-4" />
              New Garment SOP
            </PillButton>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {sops.map((sop) => (
              <GlassCard
                key={sop.id}
                className="flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UnifiedTag variant="article">{sop.code}</UnifiedTag>
                      <UnifiedTag variant="channel">{sop.category}</UnifiedTag>
                    </div>
                    <UnifiedTag variant={sop.status === 'Approved' ? 'channel' : 'vip'}>
                      {sop.status === 'Approved' ? (
                        <CheckCircle2 className="h-3 w-3 text-[#15586f]" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {sop.status}
                    </UnifiedTag>
                  </div>

                  <h2 className="mt-2 text-lg font-semibold text-[#022021]">
                    {sop.title}
                  </h2>

                  <p className="mt-1.5 text-[13px] text-[#15586f]">
                    Mandatory Measurements ({sop.mandatoryMeasurements.length}):{' '}
                    <span className="font-medium text-[#022021]">
                      {sop.mandatoryMeasurements.join(', ')}
                    </span>
                  </p>

                  <div className="mt-3 space-y-1.5 border-t border-[#75b1bd]/40 pt-3">
                    {sop.steps.map((st, idx) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between rounded-xl bg-[#f6f6f6] px-3 py-1.5 text-xs"
                      >
                        <span>
                          <strong className="text-[#15586f]">{idx + 1}.</strong> {st.stage}: {st.title}
                        </span>
                        <span className="tabular-nums text-xs font-medium text-[#15586f]">
                          {st.escalationDurationMinutes}m
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex justify-end gap-2 border-t border-[#75b1bd]/40 pt-3">
                  {canApprove && sop.status !== 'Approved' && (
                    <PillButton
                      type="button"
                      variant="accept"
                      onClick={() => onApproveSop(sop.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve &amp; Activate
                    </PillButton>
                  )}
                  <PillButton
                    type="button"
                    variant="caution"
                    onClick={() => {
                      setIsNewSop(false);
                      setEditingSop(JSON.parse(JSON.stringify(sop)));
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit SOP
                  </PillButton>
                  <PillButton
                    type="button"
                    variant="delete"
                    onClick={() =>
                      onRequestSafety({
                        mode: 'delete',
                        title: `Delete ${sop.code}?`,
                        description: `Permanently delete "${sop.title}"?`,
                        confirmLabel: 'Delete SOP',
                        onConfirm: () => onDeleteSop(sop.id),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </PillButton>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: FABRIC SOPS */}
      {studioTab === 'fabric' && activeRole !== 'Operations Rep' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowFabricModal(true)}
              className="btn btn-accept"
            >
              <Plus className="h-4 w-4" />
              New Fabric SOP
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {fabricSops.map((fs) => (
              <div
                key={fs.id}
                className="card p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="tabular-nums text-xs font-bold text-[#15586f]">
                    {fs.code}
                  </span>
                  <span
                    className={`inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-semibold ${
                      fs.status === 'Approved'
                        ? 'bg-[#107C10]/12 text-[#107C10] border-[#107C10]/30'
                        : 'bg-[#FFB900]/18 text-[#022021] border-[#FFB900]/45'
                    }`}
                  >
                    {fs.status}
                  </span>
                </div>
                <h2 className="heading text-lg text-[#022021]">
                  {fs.fabricName}
                </h2>
                <div className="space-y-2 text-[15px] rounded-xl border border-[#75b1bd]/35 bg-[#f6f6f6] p-4">
                  <p><strong>Shrinkage &amp; Wash:</strong> {fs.shrinkageRule}</p>
                  <p><strong>Dyeing Protocol:</strong> {fs.dyeingRule}</p>
                  <p><strong>Embroidery Compatibility:</strong> {fs.embroideryCompatibility}</p>
                </div>
                {canApprove && fs.status !== 'Approved' && (
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => onApproveFabricSop(fs.id)}
                      className="btn btn-accept"
                    >
                      Approve Fabric SOP
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BOQ / BOM & PRODUCT PRICING (Exclusive to Operations Rep, Brand Head, Owner) */}
      {studioTab === 'boq' && boqAllowed && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#022021]/70">
              Operations Rep can draft &amp; link BOQ/BOM sheets (`Pending Approval`); Brand Head or Owner approves &amp; publishes pricing.
            </p>
            <button
              type="button"
              onClick={openNewBoq}
              className="inline-flex items-center gap-1.5 bg-[#15586f] px-4 py-2 text-xs font-semibold text-[#f6f6f6] hover:bg-[#27859a] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New BOQ / BOM Sheet
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {boqs.map((boq) => {
              const summary = calcBoqSummary(boq);
              const linkedProd = products.find((p) => p.id === boq.linkedProductId);
              return (
                <div
                  key={boq.id}
                  className="border border-[#022021]/12 bg-[#f6f6f6] p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-[13px] font-bold text-[#15586f]">
                          {boq.code}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-xs font-semibold uppercase ${
                            boq.status === 'Approved'
                              ? 'bg-[#75b1bd]/30 text-[#022021]'
                              : 'bg-[#75b1bd]/25 text-[#022021]'
                          }`}
                        >
                          {boq.status}
                        </span>
                      </div>
                      <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#022021]">
                        {boq.title}
                      </h2>
                      <p className="text-xs text-[#022021]/60">
                        Linked Product: {linkedProd?.articleNumber} · {linkedProd?.name}
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="space-y-1 text-xs">
                    {boq.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between border-b border-[#022021]/6 py-1.5"
                      >
                        <div>
                          <span className="font-semibold text-[#15586f]">
                            {item.category}:
                          </span>{' '}
                          <span>{item.description}</span>{' '}
                          <span className="text-[#022021]/55">
                            ({item.quantity} {item.unit} × {formatINR(item.rate)})
                          </span>
                        </div>
                        <span className="tabular-nums font-semibold">
                          {formatINR(item.quantity * item.rate)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Costing & Pricing Summary */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f6f6f6] p-3 text-xs">
                    <div>
                      <span className="text-xs text-[#022021]/55 uppercase">
                        Cost (+{boq.wastagePercent}% Wastage, +{summary.logisticsPct}% Logistics)
                      </span>
                      <p className="tabular-nums font-bold text-[#022021]">
                        {formatINR(summary.withWastage)}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#022021]/55 uppercase">
                        Wholesale (+{boq.wholesaleMarkupPercent}%)
                      </span>
                      <p className="tabular-nums font-bold text-[#15586f]">
                        {formatINR(summary.wholesale)}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-[#022021]/55 uppercase">
                        Retail (+{boq.retailMarkupPercent}%)
                      </span>
                      <p className="tabular-nums font-bold text-[#15586f]">
                        {formatINR(summary.retail)}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-[#75b1bd]/30 pt-4">
                    {canApproveBoqSheet && boq.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => onApproveBoq(boq.id)}
                        className="btn btn-accept"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve &amp; Publish Pricing
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewBoq(false);
                        setEditingBoq(JSON.parse(JSON.stringify(boq)));
                      }}
                      className="btn btn-caution"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit BOQ
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestSafety({
                          mode: 'delete',
                          title: `Delete ${boq.code}?`,
                          description: `Permanently delete BOQ sheet "${boq.title}"?`,
                          confirmLabel: 'Delete BOQ',
                          onConfirm: () => onDeleteBoq(boq.id),
                        })
                      }
                      className="btn btn-delete"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Garment SOP Editor Modal */}
      {editingSop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">
                {isNewSop ? 'Create Garment SOP' : `Edit ${editingSop.code}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingSop(null)}
                className="cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSopSubmit} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={editingSop.code}
                  onChange={(e) =>
                    setEditingSop({ ...editingSop, code: e.target.value })
                  }
                  className="border border-[#022021]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="SOP Title"
                  value={editingSop.title}
                  onChange={(e) =>
                    setEditingSop({ ...editingSop, title: e.target.value })
                  }
                  className="col-span-2 border border-[#022021]/20 px-3 py-2 text-sm"
                />
              </div>

              {/* Mandatory Measurements Toggle */}
              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3 space-y-2">
                <p className="inline-flex items-center gap-1.5 font-semibold text-[#15586f] uppercase">
                  <Ruler className="h-3.5 w-3.5" />
                  Mandatory Measurements for {editingSop.category}
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALL_MEASUREMENT_KEYS.map((mk) => {
                    const active = editingSop.mandatoryMeasurements.includes(mk.key);
                    return (
                      <button
                        key={mk.key}
                        type="button"
                        onClick={() => toggleMeasurementMandatory(mk.key)}
                        className={`border px-2 py-1 text-[13px] cursor-pointer ${
                          active
                            ? 'border-[#15586f] bg-[#15586f] text-[#f6f6f6] font-semibold'
                            : 'border-[#022021]/20 bg-[#f6f6f6] text-[#022021]/70'
                        }`}
                      >
                        {mk.label} {active ? '*' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Steps */}
              <div className="space-y-2">
                {editingSop.steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="grid grid-cols-12 items-center gap-2 border border-[#022021]/12 bg-[#f6f6f6] p-2"
                  >
                    <select
                      value={step.stage}
                      onChange={(e) => {
                        const next = [...editingSop.steps];
                        next[idx] = { ...step, stage: e.target.value as ProductionStage };
                        setEditingSop({ ...editingSop, steps: next });
                      }}
                      className="col-span-3 border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    >
                      {(['Sourcing', 'Fabric Cutting', 'Dyeing', 'Printing', 'Embroidery', 'Stitching', 'Fitting', 'Trial', 'Order Completion'] as ProductionStage[]).map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const next = [...editingSop.steps];
                        next[idx] = { ...step, title: e.target.value };
                        setEditingSop({ ...editingSop, steps: next });
                      }}
                      className="col-span-5 border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    />
                    <input
                      type="number"
                      value={step.escalationDurationMinutes}
                      onChange={(e) => {
                        const next = [...editingSop.steps];
                        next[idx] = { ...step, escalationDurationMinutes: Number(e.target.value) };
                        setEditingSop({ ...editingSop, steps: next });
                      }}
                      className="col-span-2 tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    />
                    <div className="col-span-2 flex justify-end gap-1">
                      <button type="button" onClick={() => moveStep(idx, -1)} className="border bg-[#f6f6f6] p-1 cursor-pointer"><ArrowUp className="h-3 w-3" /></button>
                      <button type="button" onClick={() => moveStep(idx, 1)} className="border bg-[#f6f6f6] p-1 cursor-pointer"><ArrowDown className="h-3 w-3" /></button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingSop(null)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-accept">
                  {isNewSop ? 'Save SOP' : 'Review & Save (4s Delay)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fabric SOP Modal */}
      {showFabricModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl">New Fabric SOP</h2>
              <button type="button" onClick={() => setShowFabricModal(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateFabricSop} className="mt-4 space-y-3 text-xs">
              <input type="text" required placeholder="Code (e.g. FAB-ORG-04)" value={fCode} onChange={(e) => setFCode(e.target.value)} className="w-full border border-[#022021]/20 px-3 py-2" />
              <input type="text" required placeholder="Fabric Name & GSM" value={fName} onChange={(e) => setFName(e.target.value)} className="w-full border border-[#022021]/20 px-3 py-2" />
              <textarea rows={2} required placeholder="Shrinkage / Washing Rule" value={fShrink} onChange={(e) => setFShrink(e.target.value)} className="w-full border border-[#022021]/20 px-3 py-2" />
              <textarea rows={2} required placeholder="Dyeing Rule" value={fDye} onChange={(e) => setFDye(e.target.value)} className="w-full border border-[#022021]/20 px-3 py-2" />
              <textarea rows={2} required placeholder="Embroidery Compatibility" value={fEmb} onChange={(e) => setFEmb(e.target.value)} className="w-full border border-[#022021]/20 px-3 py-2" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowFabricModal(false)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-accept">Save Fabric SOP</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOQ / BOM Editor Modal */}
      {editingBoq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">
                {isNewBoq ? 'New BOQ / BOM Costing' : `Edit ${editingBoq.code}`}
              </h2>
              <button type="button" onClick={() => setEditingBoq(null)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSaveBoqSubmit} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold">Sheet Title</label>
                  <input
                    type="text"
                    required
                    value={editingBoq.title}
                    onChange={(e) => setEditingBoq({ ...editingBoq, title: e.target.value })}
                    className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold">Linked Product</label>
                  <select
                    value={editingBoq.linkedProductId}
                    onChange={(e) => setEditingBoq({ ...editingBoq, linkedProductId: e.target.value })}
                    className="mt-1 w-full border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.articleNumber} — {p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#022021]/10 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase text-[#15586f]">Dynamic BOM / Costing Rows</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingBoq({
                        ...editingBoq,
                        items: [
                          ...editingBoq.items,
                          {
                            id: `bl-${Date.now()}`,
                            category: 'Accessories',
                            description: 'Custom Component',
                            unit: 'pcs',
                            quantity: 1,
                            rate: 500,
                          },
                        ],
                      })
                    }
                    className="border border-[#15586f] px-2.5 py-1 font-semibold text-[#15586f] cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>

                {editingBoq.items.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 bg-[#f6f6f6] p-2 items-center">
                    <select
                      value={item.category}
                      onChange={(e) => {
                        const next = [...editingBoq.items];
                        next[idx] = { ...item, category: e.target.value as BoqLineCategory };
                        setEditingBoq({ ...editingBoq, items: next });
                      }}
                      className="col-span-3 border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    >
                      {BOQ_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...editingBoq.items];
                        next[idx] = { ...item, description: e.target.value };
                        setEditingBoq({ ...editingBoq, items: next });
                      }}
                      className="col-span-4 border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={item.quantity}
                      onChange={(e) => {
                        const next = [...editingBoq.items];
                        next[idx] = { ...item, quantity: Number(e.target.value) };
                        setEditingBoq({ ...editingBoq, items: next });
                      }}
                      className="col-span-2 tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    />
                    <input
                      type="number"
                      value={item.rate}
                      onChange={(e) => {
                        const next = [...editingBoq.items];
                        next[idx] = { ...item, rate: Number(e.target.value) };
                        setEditingBoq({ ...editingBoq, items: next });
                      }}
                      className="col-span-2 tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingBoq({
                          ...editingBoq,
                          items: editingBoq.items.filter((x) => x.id !== item.id),
                        })
                      }
                      className="col-span-1 text-[#27859a] font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-3 rounded-xl bg-[#f6f6f6] p-3">
                <div>
                  <label className="font-semibold">Wastage %</label>
                  <input type="number" value={editingBoq.wastagePercent} onChange={(e) => setEditingBoq({ ...editingBoq, wastagePercent: Number(e.target.value) })} className="mt-1 w-full tabular-nums border bg-[#f6f6f6] px-2 py-1" />
                </div>
                <div>
                  <label className="font-semibold">Logistics %</label>
                  <input type="number" value={editingBoq.logisticsPercent ?? 3} onChange={(e) => setEditingBoq({ ...editingBoq, logisticsPercent: Number(e.target.value) })} className="mt-1 w-full tabular-nums border bg-[#f6f6f6] px-2 py-1" />
                </div>
                <div>
                  <label className="font-semibold">Wholesale %</label>
                  <input type="number" value={editingBoq.wholesaleMarkupPercent} onChange={(e) => setEditingBoq({ ...editingBoq, wholesaleMarkupPercent: Number(e.target.value) })} className="mt-1 w-full tabular-nums border bg-[#f6f6f6] px-2 py-1" />
                </div>
                <div>
                  <label className="font-semibold">Retail %</label>
                  <input type="number" value={editingBoq.retailMarkupPercent} onChange={(e) => setEditingBoq({ ...editingBoq, retailMarkupPercent: Number(e.target.value) })} className="mt-1 w-full tabular-nums border bg-[#f6f6f6] px-2 py-1" />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingBoq(null)} className="btn btn-outline">Cancel</button>
                <button type="submit" className="btn btn-accept">
                  {isNewBoq ? 'Save BOQ Sheet' : 'Review & Save (4s Delay)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
};
