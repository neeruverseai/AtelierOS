import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Camera,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Edit3,
  History,
  Plus,
  Ruler,
  ShoppingBag,
  Star,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AccessoryItem,
  B2BSizeRatio,
  Client,
  ClientType,
  MeasurementSnapshot,
  MediaAttachment,
  Order,
  ProductMaster,
  Role,
} from '../types/domain';
import { buildStagesForProduct } from '../utils/pipeline';
import {
  ACTIVE_SALES_REP_ID,
  canCreateClientOrOrder,
  formatINR,
  maskClientName,
  maskContact,
} from '../utils/rbac';
import { MultiImageUploader } from './MultiImageUploader';
import { ProductIdentityStrip } from './ProductIdentityStrip';
import { SafetyRequest } from './TimedSafetyModal';
import {
  PageShell,
  PillButton,
  PillToggle,
  UnifiedTag,
} from './ui/AtelierPrimitives';

interface ClientsIntakeViewProps {
  activeRole: Role;
  clients: Client[];
  orders: Order[];
  products: ProductMaster[];
  onAddClient: (client: Client) => void;
  onUpdateClient: (client: Client) => void;
  onDeleteClient: (clientId: string) => void;
  onToggleVip: (clientId: string) => void;
  onToggleChannel: (clientId: string, channel: ClientType) => void;
  onAddMeasurement: (clientId: string, snapshot: MeasurementSnapshot) => void;
  onCreateOrder: (order: Order) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

const PAGE_SIZE = 10;

export const ClientsIntakeView: React.FC<ClientsIntakeViewProps> = ({
  activeRole,
  clients,
  orders,
  products,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onToggleVip,
  onToggleChannel,
  onAddMeasurement,
  onCreateOrder,
  onRequestSafety,
}) => {
  const [filterMode, setFilterMode] = useState<'All' | 'Retail' | 'B2B' | 'VIP'>('All');
  const [splitView, setSplitView] = useState(false);
  const [page, setPage] = useState(1);

  const scopedClients = useMemo(() => {
    const base =
      activeRole === 'Sales Rep'
        ? clients.filter((c) => c.assignedRepId === ACTIVE_SALES_REP_ID)
        : clients;

    return base.filter((c) => {
      if (filterMode === 'Retail') return c.channels.includes('In-Store Retail');
      if (filterMode === 'B2B') return c.channels.includes('B2B Wholesale');
      if (filterMode === 'VIP') return c.isVip;
      return true;
    });
  }, [activeRole, clients, filterMode]);

  const totalPages = Math.max(1, Math.ceil(scopedClients.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedClients = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return scopedClients.slice(start, start + PAGE_SIZE);
  }, [safePage, scopedClients]);

  const [selectedClientId, setSelectedClientId] = useState<string>(
    clients[0]?.id ?? ''
  );
  const selectedClient =
    scopedClients.find((c) => c.id === selectedClientId) ??
    pagedClients[0] ??
    clients[0];

  const clientOrders = useMemo(() => {
    if (!selectedClient) return [];
    return orders.filter((o) => o.clientId === selectedClient.id);
  }, [orders, selectedClient]);

  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [showMeasurementModal, setShowMeasurementModal] = useState(false);
  const [showOrderBuilderModal, setShowOrderBuilderModal] = useState(false);

  // New Client Form State (with optional Face & Full-Body photo!)
  const [ncName, setNcName] = useState('');
  const [ncType, setNcType] = useState<ClientType>('In-Store Retail');
  const [ncDualChannel, setNcDualChannel] = useState(false);
  const [ncIsVip, setNcIsVip] = useState(false);
  const [ncCompany, setNcCompany] = useState('');
  const [ncPhone, setNcPhone] = useState('+91 ');
  const [ncEmail, setNcEmail] = useState('');
  const [ncCity, setNcCity] = useState('Mumbai');
  const [ncFacePhoto, setNcFacePhoto] = useState('');
  const [ncFullBodyPhoto, setNcFullBodyPhoto] = useState('');
  const [ncEventLabel, setNcEventLabel] = useState('Wedding Ceremony');
  const [ncEventDate, setNcEventDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [ncReminderDays, setNcReminderDays] = useState(14);

  // Comprehensive Bespoke Tailoring Measurement Matrix State
  const [mChest, setMChest] = useState<number | ''>(40);
  const [mWaist, setMWaist] = useState<number | ''>(33.5);
  const [mHip, setMHip] = useState<number | ''>(40.5);
  const [mShoulder, setMShoulder] = useState<number | ''>(18.2);
  const [mSleeve, setMSleeve] = useState<number | ''>(25.0);
  const [mArmhole, setMArmhole] = useState<number | ''>(19.25);
  const [mBackDepth, setMBackDepth] = useState<number | ''>(16.5);
  const [mNeckCollar, setMNeckCollar] = useState<number | ''>(15.75);
  const [mLength, setMLength] = useState<number | ''>(44.5);
  // Upper Optional
  const [mAcrossBack, setMAcrossBack] = useState<number | ''>('');
  const [mAcrossChest, setMAcrossChest] = useState<number | ''>('');
  const [mBicep, setMBicep] = useState<number | ''>('');
  const [mElbow, setMElbow] = useState<number | ''>('');
  const [mCuffWrist, setMCuffWrist] = useState<number | ''>('');
  // Lower Mandatory (*)
  const [mTrouserWaist, setMTrouserWaist] = useState<number | ''>(33.5);
  const [mTrouserSeat, setMTrouserSeat] = useState<number | ''>(40.5);
  const [mThigh, setMThigh] = useState<number | ''>(24.0);
  const [mOutseam, setMOutseam] = useState<number | ''>(42.0);
  const [mInseam, setMInseam] = useState<number | ''>(31.5);
  // Lower Optional
  const [mKnee, setMKnee] = useState<number | ''>('');
  const [mCalf, setMCalf] = useState<number | ''>('');
  const [mBottomOpening, setMBottomOpening] = useState<number | ''>('');
  const [mCrotchRise, setMCrotchRise] = useState<number | ''>('');
  const [mFitNotes, setMFitNotes] = useState('');

  // Order Builder State
  const [obProductId, setObProductId] = useState(products[0]?.id ?? '');
  const [obOrderType, setObOrderType] = useState<'Bespoke Single' | 'B2B Matrix'>('Bespoke Single');
  const [obRatio, setObRatio] = useState<B2BSizeRatio>({ S: 5, M: 10, L: 10, XL: 5 });
  const [obShadeTone, setObShadeTone] = useState(products[0]?.shadeTone ?? 'Ivory Gold');
  const [obShadeHex, setObShadeHex] = useState(products[0]?.shadeHex ?? '#EAE3D2');
  const [obSwatchLabel, setObSwatchLabel] = useState('Ivory Raw Silk Swatch #14');
  const [obRefNotes, setObRefNotes] = useState('');
  const [obAccessories, setObAccessories] = useState<AccessoryItem[]>(products[0]?.accessories ?? []);
  const [obImages, setObImages] = useState<MediaAttachment[]>(products[0]?.images ?? []);
  const [obAdvance, setObAdvance] = useState(50000);

  const canCreate = canCreateClientOrOrder(activeRole);
  const selectedProduct = products.find((p) => p.id === obProductId) ?? products[0];

  const handlePhotoRead = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleProductPick = (prodId: string) => {
    setObProductId(prodId);
    const p = products.find((item) => item.id === prodId);
    if (p) {
      setObShadeTone(p.shadeTone);
      setObShadeHex(p.shadeHex);
      setObAccessories([...p.accessories]);
      setObImages([...p.images]);
    }
  };

  const computedOrderTotal = useMemo(() => {
    if (!selectedProduct) return 0;
    if (obOrderType === 'Bespoke Single') return selectedProduct.basePrice;
    const totalUnits = obRatio.S + obRatio.M + obRatio.L + obRatio.XL;
    return selectedProduct.basePrice * Math.max(1, totalUnits);
  }, [obOrderType, obRatio, selectedProduct]);

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ncName.trim()) return;
    const channels: ClientType[] = ncDualChannel
      ? ['In-Store Retail', 'B2B Wholesale']
      : [ncType];

    const newClient: Client = {
      id: `cli-${Date.now()}`,
      name: ncName.trim(),
      companyName: channels.includes('B2B Wholesale') ? ncCompany.trim() : undefined,
      type: ncType,
      channels,
      isVip: ncIsVip,
      facePhotoUrl: ncFacePhoto || undefined,
      fullBodyPhotoUrl: ncFullBodyPhoto || undefined,
      phone: ncPhone.trim(),
      email: ncEmail.trim(),
      city: ncCity.trim(),
      assignedRepId: ACTIVE_SALES_REP_ID,
      assignedRepName: 'Aanya Kapoor',
      leadStatus: 'Consultation',
      createdAt: new Date().toISOString().split('T')[0],
      measurements: [],
      significantDates: ncEventLabel.trim()
        ? [
            {
              id: `sd-${Date.now()}`,
              label: ncEventLabel.trim(),
              date: ncEventDate,
              reminderOffsetDays: ncReminderDays,
            },
          ]
        : [],
    };
    onAddClient(newClient);
    setSelectedClientId(newClient.id);
    setShowNewClientModal(false);
    setNcName('');
    setNcEmail('');
    setNcFacePhoto('');
    setNcFullBodyPhoto('');
  };

  const handleSaveClientEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;
    const updated = { ...editingClient };
    onRequestSafety({
      mode: 'caution',
      title: `Save changes to ${updated.name}?`,
      description: 'Updating client profile reflects across all linked orders.',
      confirmLabel: 'Save Client Details',
      onConfirm: () => {
        onUpdateClient(updated);
        setEditingClient(null);
      },
    });
  };

  const isMeasurementValid =
    mChest !== '' &&
    mWaist !== '' &&
    mHip !== '' &&
    mShoulder !== '' &&
    mSleeve !== '' &&
    mArmhole !== '' &&
    mBackDepth !== '' &&
    mNeckCollar !== '' &&
    mLength !== '' &&
    mTrouserWaist !== '' &&
    mTrouserSeat !== '' &&
    mThigh !== '' &&
    mOutseam !== '' &&
    mInseam !== '';

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !isMeasurementValid) return;
    const nextVersion =
      selectedClient.measurements.reduce((max, m) => Math.max(max, m.version), 0) + 1;

    const snapshot: MeasurementSnapshot = {
      id: `m-${Date.now()}`,
      version: nextVersion,
      recordedAt: new Date().toISOString().split('T')[0],
      recordedBy: activeRole === 'Sales Rep' ? 'Aanya Kapoor' : activeRole,
      chest: Number(mChest),
      waist: Number(mWaist),
      hip: Number(mHip),
      shoulder: Number(mShoulder),
      sleeve: Number(mSleeve),
      armhole: Number(mArmhole),
      backDepth: Number(mBackDepth),
      neckCollar: Number(mNeckCollar),
      length: Number(mLength),
      acrossBack: mAcrossBack === '' ? undefined : Number(mAcrossBack),
      acrossChest: mAcrossChest === '' ? undefined : Number(mAcrossChest),
      bicep: mBicep === '' ? undefined : Number(mBicep),
      elbow: mElbow === '' ? undefined : Number(mElbow),
      cuffWrist: mCuffWrist === '' ? undefined : Number(mCuffWrist),
      trouserWaist: Number(mTrouserWaist),
      trouserSeat: Number(mTrouserSeat),
      thigh: Number(mThigh),
      outseamLength: Number(mOutseam),
      inseamLength: Number(mInseam),
      knee: mKnee === '' ? undefined : Number(mKnee),
      calf: mCalf === '' ? undefined : Number(mCalf),
      bottomOpening: mBottomOpening === '' ? undefined : Number(mBottomOpening),
      crotchRise: mCrotchRise === '' ? undefined : Number(mCrotchRise),
      fitNotes: mFitNotes || `Version ${nextVersion} fitting update.`,
    };
    onAddMeasurement(selectedClient.id, snapshot);
    setShowMeasurementModal(false);
    setMFitNotes('');
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !selectedProduct) return;
    const stages = buildStagesForProduct(selectedProduct);
    const total = computedOrderTotal;
    const adv = Math.min(total, Math.max(0, obAdvance));
    const latestMeasurement =
      selectedClient.measurements[selectedClient.measurements.length - 1];

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderCode: `AT-2026-${Math.floor(200 + Math.random() * 799)}`,
      clientId: selectedClient.id,
      productId: selectedProduct.id,
      assignedRepId: selectedClient.assignedRepId,
      assignedRepName: selectedClient.assignedRepName,
      orderType: obOrderType,
      sizeRatio: obOrderType === 'B2B Matrix' ? { ...obRatio } : undefined,
      measurementSnapshotId: latestMeasurement?.id,
      shadeTone: obShadeTone,
      shadeHex: obShadeHex,
      swatchLabel: obSwatchLabel,
      swatchColorHex: obShadeHex,
      referenceNotes: obRefNotes || 'Created via Client Intake Order Builder.',
      accessories: obAccessories,
      images: obImages,
      dealStage: adv > 0 ? 'Advance Confirmed' : 'Quotation',
      totalValue: total,
      advancePaid: adv,
      balanceDue: total - adv,
      stages,
      completedStages: [],
      currentStage: stages[0],
      alterationCount: 0,
      reworkCount: 0,
      refinishFlagged: false,
      alterationLog: [],
      revertLog: [],
      fittingDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      trialDate: new Date(Date.now() + 9 * 86400000).toISOString().split('T')[0],
      dueDate: new Date(
        Date.now() + selectedProduct.leadTimeDays * 86400000
      )
        .toISOString()
        .split('T')[0],
      createdAt: new Date().toISOString().split('T')[0],
    };

    onCreateOrder(newOrder);
    setShowOrderBuilderModal(false);
    setObRefNotes('');
  };

  const renderClientRow = (client: Client) => {
    const isSelected = selectedClient?.id === client.id;
    return (
      <button
        key={client.id}
        type="button"
        onClick={() => setSelectedClientId(client.id)}
        className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
          isSelected
            ? 'bg-[#75b1bd]/90 border-l-4 border-l-[#15586f]'
            : 'hover:bg-[#75b1bd]/15'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {client.isVip && (
              <Star className="h-3.5 w-3.5 shrink-0 fill-[#27859a] text-[#27859a]" />
            )}
            <span className="truncate text-sm font-semibold text-[#022021]">
              {maskClientName(activeRole, client.name)}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {client.channels.includes('In-Store Retail') && (
              <UnifiedTag variant={client.isVip ? 'vip' : 'channel'} className="text-xs px-2 py-0.5">
                {client.isVip ? 'VIP Retail' : 'Retail'}
              </UnifiedTag>
            )}
            {client.channels.includes('B2B Wholesale') && (
              <UnifiedTag variant={client.isVip ? 'vip' : 'channel'} className="text-xs px-2 py-0.5">
                {client.isVip ? 'VIP B2B' : 'B2B'}
              </UnifiedTag>
            )}
          </div>
        </div>
        <p className="mt-0.5 text-[13px] text-[#15586f]">
          {client.city} · {client.assignedRepName}
        </p>
      </button>
    );
  };

  return (
    <PageShell
      eyebrow="Paginated Directory · Tailoring Matrix · Dual VIP Channels"
      title="Client Directory & Intake"
      rightSlot={
        canCreate ? (
          <PillButton
            type="button"
            variant="accept"
            onClick={() => setShowNewClientModal(true)}
          >
            <UserPlus className="h-4 w-4" />
            <span>New Client Intake</span>
          </PillButton>
        ) : undefined
      }
    >
      {/* Multi-Dimensional Filter Pills + Split Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillToggle
          options={[
            { value: 'All', label: 'All Clients' },
            { value: 'Retail', label: 'Retail Clients' },
            { value: 'B2B', label: 'B2B Clients' },
            { value: 'VIP', label: '★ VIP Clients' },
          ]}
          value={filterMode}
          onChange={(val) => {
            setFilterMode(val);
            setPage(1);
          }}
        />

        <PillButton
          type="button"
          variant={splitView ? 'primary' : 'secondary'}
          onClick={() => setSplitView((v) => !v)}
        >
          <Columns2 className="h-3.5 w-3.5" />
          <span>{splitView ? 'Split B2B / Retail: ON' : 'Split B2B / Retail View'}</span>
        </PillButton>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Compact Paginated Client Directory (Max 10 Per Page) */}
        <div className="glass-card lg:col-span-4 flex flex-col justify-between overflow-hidden">
          <div>
            <div className="flex items-center justify-between border-b border-[#022021]/10 px-4 py-3">
              <h2 className="font-display text-lg text-[#022021]">
                Directory ({scopedClients.length})
              </h2>
              <span className="tabular-nums text-[13px] font-semibold text-[#15586f]">
                Page {safePage} of {totalPages}
              </span>
            </div>

            {splitView ? (
              <div className="divide-y divide-[#022021]/15">
                <div>
                  <p className="bg-[#f6f6f6] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#15586f]">
                    Retail Clients
                  </p>
                  <div className="divide-y divide-[#022021]/8">
                    {pagedClients
                      .filter((c) => c.channels.includes('In-Store Retail'))
                      .map(renderClientRow)}
                  </div>
                </div>
                <div>
                  <p className="bg-[#f6f6f6] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#15586f]">
                    B2B Clients
                  </p>
                  <div className="divide-y divide-[#022021]/8">
                    {pagedClients
                      .filter((c) => c.channels.includes('B2B Wholesale'))
                      .map(renderClientRow)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#022021]/8">
                {pagedClients.map(renderClientRow)}
              </div>
            )}
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between border-t border-[#022021]/10 bg-[#f6f6f6] px-4 py-2.5 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 border border-[#022021]/20 bg-[#f6f6f6] px-2.5 py-1 font-medium disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="tabular-nums text-[13px] text-[#022021]/70">
              Showing {pagedClients.length} (Max 10/page)
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 border border-[#022021]/20 bg-[#f6f6f6] px-2.5 py-1 font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Client Profile, Dual Channel/VIP Toggles, Photos & Measurements */}
        <div className="space-y-6 lg:col-span-8">
          {selectedClient ? (
            <>
              <div className="glass-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#022021]/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleVip(selectedClient.id)}
                        className="cursor-pointer"
                      >
                        <UnifiedTag variant={selectedClient.isVip ? 'vip' : 'color'}>
                          <Star
                            className={`h-3 w-3 ${
                              selectedClient.isVip ? 'fill-[#15586f] text-[#15586f]' : ''
                            }`}
                          />
                          {selectedClient.isVip ? 'VIP Active' : 'Mark VIP'}
                        </UnifiedTag>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onToggleChannel(selectedClient.id, 'In-Store Retail')
                        }
                        className="cursor-pointer"
                      >
                        <UnifiedTag
                          variant={
                            selectedClient.channels.includes('In-Store Retail')
                              ? 'channel'
                              : 'color'
                          }
                        >
                          Retail Channel
                        </UnifiedTag>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onToggleChannel(selectedClient.id, 'B2B Wholesale')
                        }
                        className="cursor-pointer"
                      >
                        <UnifiedTag
                          variant={
                            selectedClient.channels.includes('B2B Wholesale')
                              ? 'channel'
                              : 'color'
                          }
                        >
                          B2B Channel
                        </UnifiedTag>
                      </button>
                    </div>

                    <h2 className="mt-2 text-2xl font-semibold text-[#022021]">
                      {maskClientName(activeRole, selectedClient.name)}
                    </h2>
                    {selectedClient.companyName && (
                      <p className="text-xs text-[#15586f]">
                        {maskClientName(activeRole, selectedClient.companyName)} ·{' '}
                        {selectedClient.city}
                      </p>
                    )}
                  </div>

                  {canCreate && (
                    <div className="flex flex-wrap gap-2">
                      <PillButton
                        type="button"
                        variant="caution"
                        onClick={() => setEditingClient({ ...selectedClient })}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit Client
                      </PillButton>
                      <PillButton
                        type="button"
                        variant="delete"
                        onClick={() =>
                          onRequestSafety({
                            mode: 'delete',
                            title: `Delete Client ${selectedClient.name}?`,
                            description:
                              'Permanently remove this client profile and measurement history?',
                            confirmLabel: 'Delete Client',
                            onConfirm: () => onDeleteClient(selectedClient.id),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </PillButton>
                      <PillButton
                        type="button"
                        variant="secondary"
                        onClick={() => setShowMeasurementModal(true)}
                      >
                        <Ruler className="h-3.5 w-3.5" />
                        + Measurement
                      </PillButton>
                      <PillButton
                        type="button"
                        variant="accept"
                        onClick={() => {
                          setObOrderType(
                            selectedClient.channels.includes('B2B Wholesale') &&
                              !selectedClient.channels.includes('In-Store Retail')
                              ? 'B2B Matrix'
                              : 'Bespoke Single'
                          );
                          setShowOrderBuilderModal(true);
                        }}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Build Order
                      </PillButton>
                    </div>
                  )}
                </div>

                {/* Contact Details + Optional Client Photos */}
                <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-[#022021]/55 uppercase tracking-wider text-xs font-semibold">
                      Phone
                    </span>
                    <p className="mt-0.5 tabular-nums font-medium text-[#022021]">
                      {maskContact(activeRole, selectedClient.phone)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#022021]/55 uppercase tracking-wider text-xs font-semibold">
                      Email
                    </span>
                    <p className="mt-0.5 font-medium text-[#022021]">
                      {maskContact(activeRole, selectedClient.email)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#022021]/55 uppercase tracking-wider text-xs font-semibold">
                      Assigned Rep
                    </span>
                    <p className="mt-0.5 font-medium text-[#022021]">
                      {selectedClient.assignedRepName}
                    </p>
                  </div>
                </div>

                {(selectedClient.facePhotoUrl || selectedClient.fullBodyPhotoUrl) && (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[#022021]/8 pt-3">
                    {selectedClient.facePhotoUrl && (
                      <div className="border border-[#022021]/15 p-1.5 text-center">
                        <img
                          src={selectedClient.facePhotoUrl}
                          alt="Full-Face Close-Up"
                          className="h-16 w-16 object-cover"
                        />
                        <span className="text-xs text-[#022021]/60">Face Close-Up</span>
                      </div>
                    )}
                    {selectedClient.fullBodyPhotoUrl && (
                      <div className="border border-[#022021]/15 p-1.5 text-center">
                        <img
                          src={selectedClient.fullBodyPhotoUrl}
                          alt="Full-Body Shot"
                          className="h-16 w-16 object-cover"
                        />
                        <span className="text-xs text-[#022021]/60">Full-Body Shot</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Significant Dates */}
                {selectedClient.significantDates.length > 0 && (
                  <div className="mt-5 border-t border-[#022021]/8 pt-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#15586f] uppercase tracking-wider">
                      <CalendarPlus className="h-3.5 w-3.5" />
                      <span>Significant Dates &amp; Auto-Reminders</span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-3">
                      {selectedClient.significantDates.map((sd) => (
                        <div
                          key={sd.id}
                          className="border border-[#75b1bd]/50 bg-[#f6f6f6] px-3 py-2 text-xs"
                        >
                          <p className="font-semibold text-[#022021]">{sd.label}</p>
                          <p className="tabular-nums text-[#022021]/70">
                            {sd.date} · Reminder {sd.reminderOffsetDays}d prior
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Client Active Orders */}
                {clientOrders.length > 0 && (
                  <div className="mt-5 border-t border-[#022021]/8 pt-4">
                    <p className="text-xs font-semibold tracking-wider text-[#15586f] uppercase mb-2">
                      Client Orders ({clientOrders.length})
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {clientOrders.map((ord) => {
                        const prod = products.find((p) => p.id === ord.productId);
                        return (
                          <div key={ord.id} className="space-y-1">
                            <div className="flex items-center justify-between text-[13px]">
                              <span className="tabular-nums font-bold text-[#15586f]">
                                {ord.orderCode}
                              </span>
                              <span className="bg-[#f6f6f6] px-1.5 py-0.5 font-semibold">
                                {ord.currentStage}
                              </span>
                            </div>
                            <ProductIdentityStrip
                              product={prod}
                              shadeTone={ord.shadeTone}
                              shadeHex={ord.shadeHex}
                              thumbnailUrl={ord.images[0]?.dataUrl ?? prod?.images[0]?.dataUrl}
                              repName={ord.assignedRepName}
                              activeRole={activeRole}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Versioned Measurement Snapshots */}
              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-6">
                <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-[#15586f]" />
                    <h3 className="font-display text-xl text-[#022021]">
                      Versioned Bespoke Measurements
                    </h3>
                  </div>
                  <span className="text-xs text-[#022021]/55">
                    Upper &amp; Lower Body Matrix
                  </span>
                </div>

                {selectedClient.measurements.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#022021]/55">
                    No measurement snapshots recorded yet. Click "+ Measurement" to capture Upper &amp; Lower Body matrix.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {[...selectedClient.measurements]
                      .reverse()
                      .map((m) => (
                        <div
                          key={m.id}
                          className="border border-[#022021]/12 bg-[#f6f6f6] p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="bg-[#15586f] px-2 py-0.5 text-xs font-bold text-[#f6f6f6] uppercase">
                              Version {m.version}
                            </span>
                            <span className="tabular-nums text-[#022021]/65">
                              Recorded {m.recordedAt} by {m.recordedBy}
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                            <div><span className="text-[#022021]/55">Chest</span><p className="tabular-nums font-semibold">{m.chest}"</p></div>
                            <div><span className="text-[#022021]/55">Waist</span><p className="tabular-nums font-semibold">{m.waist}"</p></div>
                            <div><span className="text-[#022021]/55">Hip</span><p className="tabular-nums font-semibold">{m.hip}"</p></div>
                            <div><span className="text-[#022021]/55">Shoulder</span><p className="tabular-nums font-semibold">{m.shoulder}"</p></div>
                            <div><span className="text-[#022021]/55">Sleeve</span><p className="tabular-nums font-semibold">{m.sleeve}"</p></div>
                            <div><span className="text-[#022021]/55">Length</span><p className="tabular-nums font-semibold">{m.length}"</p></div>
                          </div>
                          {m.trouserWaist && (
                            <div className="mt-2 grid grid-cols-5 gap-2 border-t border-[#022021]/8 pt-2">
                              <div><span className="text-[#022021]/55">Tr. Waist</span><p className="tabular-nums font-semibold">{m.trouserWaist}"</p></div>
                              <div><span className="text-[#022021]/55">Tr. Seat</span><p className="tabular-nums font-semibold">{m.trouserSeat}"</p></div>
                              <div><span className="text-[#022021]/55">Thigh</span><p className="tabular-nums font-semibold">{m.thigh}"</p></div>
                              <div><span className="text-[#022021]/55">Outseam</span><p className="tabular-nums font-semibold">{m.outseamLength}"</p></div>
                              <div><span className="text-[#022021]/55">Inseam</span><p className="tabular-nums font-semibold">{m.inseamLength}"</p></div>
                            </div>
                          )}
                          <p className="mt-2 border-t border-[#022021]/8 pt-2 italic text-[#022021]/75">
                            Posture / Fit Notes: {m.fitNotes}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* Modal: Edit Client */}
      {editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">Edit Client Profile</h2>
              <button type="button" onClick={() => setEditingClient(null)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSaveClientEdit} className="mt-4 space-y-3 text-xs">
              <input type="text" required value={editingClient.name} onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })} className="w-full border border-[#022021]/20 px-3 py-2 text-sm" />
              <input type="text" required value={editingClient.phone} onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })} className="w-full border border-[#022021]/20 px-3 py-2 text-sm" />
              <input type="email" required value={editingClient.email} onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })} className="w-full border border-[#022021]/20 px-3 py-2 text-sm" />
              <input type="text" required value={editingClient.city} onChange={(e) => setEditingClient({ ...editingClient, city: e.target.value })} className="w-full border border-[#022021]/20 px-3 py-2 text-sm" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingClient(null)} className="border border-[#022021]/20 px-4 py-2 cursor-pointer">Cancel</button>
                <button type="submit" className="btn btn-accept">Review &amp; Save (4s Delay)</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Client Intake (with Optional Face & Full-Body Photo + Dual Channel + VIP) */}
      {showNewClientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">Client Intake / Draw Form</h2>
              <button type="button" onClick={() => setShowNewClientModal(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateClient} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold">Primary Channel</label>
                  <select value={ncType} onChange={(e) => setNcType(e.target.value as ClientType)} className="mt-1 w-full border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm">
                    <option value="In-Store Retail">In-Store Retail</option>
                    <option value="B2B Wholesale">B2B Wholesale</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold">City</label>
                  <input type="text" required value={ncCity} onChange={(e) => setNcCity(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 bg-[#f6f6f6] p-2.5">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={ncIsVip} onChange={(e) => setNcIsVip(e.target.checked)} />
                  <span className="font-semibold">★ VIP Client</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={ncDualChannel} onChange={(e) => setNcDualChannel(e.target.checked)} />
                  <span className="font-semibold">Dual Retail + B2B Profile</span>
                </label>
              </div>

              <div>
                <label className="font-semibold">Full Name / Buyer Name</label>
                <input type="text" required value={ncName} onChange={(e) => setNcName(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
              </div>

              {(ncType === 'B2B Wholesale' || ncDualChannel) && (
                <div>
                  <label className="font-semibold">Boutique / Company Name</label>
                  <input type="text" value={ncCompany} onChange={(e) => setNcCompany(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold">Phone</label>
                  <input type="text" required value={ncPhone} onChange={(e) => setNcPhone(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="font-semibold">Email</label>
                  <input type="email" required value={ncEmail} onChange={(e) => setNcEmail(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
              </div>

              {/* Optional Client Photos: Full-Face Close-Up & Full-Body Shot */}
              <div className="grid grid-cols-2 gap-3 border border-[#022021]/12 bg-[#f6f6f6] p-3">
                <label className="flex flex-col items-center justify-center border border-dashed border-[#15586f] bg-[#f6f6f6] p-2 text-center cursor-pointer">
                  <Camera className="h-4 w-4 text-[#15586f] mb-1" />
                  <span className="text-xs font-semibold">
                    {ncFacePhoto ? 'Face Photo Added ✓' : 'Full-Face Close-Up (Optional)'}
                  </span>
                  <input type="file" accept="image/*" onChange={(e) => handlePhotoRead(e, setNcFacePhoto)} className="hidden" />
                </label>
                <label className="flex flex-col items-center justify-center border border-dashed border-[#15586f] bg-[#f6f6f6] p-2 text-center cursor-pointer">
                  <Camera className="h-4 w-4 text-[#15586f] mb-1" />
                  <span className="text-xs font-semibold">
                    {ncFullBodyPhoto ? 'Full-Body Added ✓' : 'Full-Body Shot (Optional)'}
                  </span>
                  <input type="file" accept="image/*" onChange={(e) => handlePhotoRead(e, setNcFullBodyPhoto)} className="hidden" />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-[#022021]/10 pt-3">
                <div className="col-span-2">
                  <label className="font-semibold">Significant Event</label>
                  <input type="text" value={ncEventLabel} onChange={(e) => setNcEventLabel(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-2.5 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="font-semibold">Event Date</label>
                  <input type="date" value={ncEventDate} onChange={(e) => setNcEventDate(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-2 py-1.5 text-sm" />
                </div>
              </div>
              <div>
                <label className="font-semibold">Auto-Reminder Offset (days prior)</label>
                <input type="number" min={1} value={ncReminderDays} onChange={(e) => setNcReminderDays(Number(e.target.value))} className="mt-1 w-28 tabular-nums border border-[#022021]/20 px-2.5 py-1.5 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowNewClientModal(false)} className="border border-[#022021]/20 px-4 py-2 cursor-pointer">Cancel</button>
                <button type="submit" className="btn btn-accept">Create Client</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Comprehensive Bespoke Tailoring Measurement Matrix */}
      {showMeasurementModal && selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#15586f] uppercase">
                  Mandatory (*) vs. Bypassable Fields
                </p>
                <h2 className="font-display text-2xl text-[#022021]">
                  Bespoke Tailoring Measurement Matrix
                </h2>
              </div>
              <button type="button" onClick={() => setShowMeasurementModal(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleSaveMeasurement} className="mt-4 space-y-4 text-xs">
              {/* Section 1: Upper Body */}
              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3.5 space-y-3">
                <p className="font-bold uppercase tracking-wider text-[#15586f]">
                  Upper Body / Jacket / Sherwani
                </p>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {[
                    ['Chest', mChest, setMChest, true],
                    ['Waist (Stomach)', mWaist, setMWaist, true],
                    ['Hip / Seat', mHip, setMHip, true],
                    ['Shoulder Width', mShoulder, setMShoulder, true],
                    ['Sleeve Length', mSleeve, setMSleeve, true],
                    ['Armhole', mArmhole, setMArmhole, true],
                    ['Back Depth', mBackDepth, setMBackDepth, true],
                    ['Neck / Collar', mNeckCollar, setMNeckCollar, true],
                    ['Garment Length', mLength, setMLength, true],
                    ['Across Back', mAcrossBack, setMAcrossBack, false],
                    ['Across Chest', mAcrossChest, setMAcrossChest, false],
                    ['Bicep', mBicep, setMBicep, false],
                    ['Elbow', mElbow, setMElbow, false],
                    ['Cuff / Wrist', mCuffWrist, setMCuffWrist, false],
                  ].map(([label, val, setter, req]) => (
                    <div key={label as string}>
                      <label className="block text-xs font-semibold">
                        {label as string}{' '}
                        {req ? <span className="text-[#27859a]">*</span> : <span className="text-[#022021]/45">(Opt)</span>}
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        required={Boolean(req)}
                        value={val as number | ''}
                        onChange={(e) =>
                          (setter as (v: number | '') => void)(
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2: Lower Body */}
              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3.5 space-y-3">
                <p className="font-bold uppercase tracking-wider text-[#15586f]">
                  Lower Body / Trouser
                </p>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {[
                    ['Trouser Waist', mTrouserWaist, setMTrouserWaist, true],
                    ['Trouser Seat', mTrouserSeat, setMTrouserSeat, true],
                    ['Thigh', mThigh, setMThigh, true],
                    ['Outseam Length', mOutseam, setMOutseam, true],
                    ['Inseam Length', mInseam, setMInseam, true],
                    ['Knee', mKnee, setMKnee, false],
                    ['Calf', mCalf, setMCalf, false],
                    ['Bottom Opening', mBottomOpening, setMBottomOpening, false],
                    ['Crotch / Rise', mCrotchRise, setMCrotchRise, false],
                  ].map(([label, val, setter, req]) => (
                    <div key={label as string}>
                      <label className="block text-xs font-semibold">
                        {label as string}{' '}
                        {req ? <span className="text-[#27859a]">*</span> : <span className="text-[#022021]/45">(Opt)</span>}
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        required={Boolean(req)}
                        value={val as number | ''}
                        onChange={(e) =>
                          (setter as (v: number | '') => void)(
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3: Posture / Fit Notes */}
              <div>
                <label className="font-semibold">Posture / Dart / Taper Notes</label>
                <textarea
                  rows={2}
                  value={mFitNotes}
                  onChange={(e) => setMFitNotes(e.target.value)}
                  placeholder="Shoulder slope, posture, heel allowance..."
                  className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowMeasurementModal(false)} className="border border-[#022021]/20 px-4 py-2 cursor-pointer">Cancel</button>
                <button
                  type="submit"
                  disabled={!isMeasurementValid}
                  className={`px-4 py-2 font-semibold text-[#f6f6f6] ${
                    isMeasurementValid
                      ? 'bg-[#15586f] hover:bg-[#27859a] cursor-pointer'
                      : 'bg-[#022021]/25 cursor-not-allowed'
                  }`}
                >
                  Save Measurement Snapshot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Order Builder */}
      {showOrderBuilderModal && selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[#022021]/20 bg-[#f6f6f6] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">
                Order Builder · {selectedClient.name}
              </h2>
              <button type="button" onClick={() => setShowOrderBuilderModal(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateOrder} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-semibold">Product Master Item</label>
                <select value={obProductId} onChange={(e) => handleProductPick(e.target.value)} className="mt-1 w-full border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm">
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.articleNumber} — {p.name} ({p.shadeTone}) · {formatINR(p.basePrice)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setObOrderType('Bespoke Single')} className={`border py-2 font-semibold cursor-pointer ${obOrderType === 'Bespoke Single' ? 'border-[#15586f] bg-[#15586f] text-[#f6f6f6]' : 'border-[#022021]/20 bg-[#f6f6f6] text-[#022021]'}`}>Bespoke Single Piece</button>
                <button type="button" onClick={() => setObOrderType('B2B Matrix')} className={`border py-2 font-semibold cursor-pointer ${obOrderType === 'B2B Matrix' ? 'border-[#15586f] bg-[#15586f] text-[#f6f6f6]' : 'border-[#022021]/20 bg-[#f6f6f6] text-[#022021]'}`}>B2B Size-Ratio Matrix</button>
              </div>

              {obOrderType === 'B2B Matrix' && (
                <div className="grid grid-cols-4 gap-2 border border-[#022021]/12 bg-[#f6f6f6] p-3">
                  {(['S', 'M', 'L', 'XL'] as const).map((sz) => (
                    <div key={sz}>
                      <label className="font-semibold">Size {sz}</label>
                      <input type="number" min={0} value={obRatio[sz]} onChange={(e) => setObRatio({ ...obRatio, [sz]: Number(e.target.value) })} className="mt-1 w-full tabular-nums border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1 text-sm" />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold">Shade / Tone</label>
                  <input type="text" required value={obShadeTone} onChange={(e) => setObShadeTone(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="font-semibold">Fabric Swatch Label</label>
                  <input type="text" value={obSwatchLabel} onChange={(e) => setObSwatchLabel(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="font-semibold">Shade Swatch</label>
                  <input type="color" value={obShadeHex} onChange={(e) => setObShadeHex(e.target.value)} className="mt-1 h-9 w-full border border-[#022021]/20 bg-[#f6f6f6] p-1 cursor-pointer" />
                </div>
              </div>

              <div className="border border-[#022021]/12 bg-[#f6f6f6] p-3">
                <MultiImageUploader images={obImages} onChange={setObImages} compact />
              </div>

              <div>
                <label className="font-semibold">Reference &amp; Styling Notes</label>
                <textarea rows={2} value={obRefNotes} onChange={(e) => setObRefNotes(e.target.value)} className="mt-1 w-full border border-[#022021]/20 px-3 py-2 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#022021]/10 pt-3">
                <div>
                  <label className="font-semibold text-[#022021]/65">Computed Order Total</label>
                  <p className="mt-1 font-display text-2xl tabular-nums text-[#022021]">{formatINR(computedOrderTotal)}</p>
                </div>
                <div>
                  <label className="font-semibold">Advance Paid (INR)</label>
                  <input type="number" min={0} max={computedOrderTotal} value={obAdvance} onChange={(e) => setObAdvance(Number(e.target.value))} className="mt-1 w-full tabular-nums border border-[#022021]/20 px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowOrderBuilderModal(false)} className="border border-[#022021]/20 px-4 py-2 cursor-pointer">Cancel</button>
                <button type="submit" className="btn btn-accept">
                  <Plus className="h-3.5 w-3.5" />
                  Confirm &amp; Push Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
};
