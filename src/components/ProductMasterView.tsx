import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AccessoryCategory,
  AccessoryItem,
  Client,
  EmbroideryMode,
  FinishVariant,
  Order,
  ProductCategory,
  ProductMaster,
  Role,
} from '../types/domain';
import { buildStagesForProduct } from '../utils/pipeline';
import {
  canApproveSop,
  canEditProducts,
  canViewAutomatedStageView,
  maskClientName,
  maskFinancial,
} from '../utils/rbac';
import { MultiImageUploader } from './MultiImageUploader';
import { SafetyRequest } from './TimedSafetyModal';
import {
  PageShell,
  PillToggle,
  UnifiedTag,
} from './ui/AtelierPrimitives';

interface ProductMasterViewProps {
  activeRole: Role;
  products: ProductMaster[];
  orders: Order[];
  clients: Client[];
  onAddProduct: (product: ProductMaster) => void;
  onUpdateProduct: (product: ProductMaster) => void;
  onDeleteProduct: (productId: string) => void;
  onApproveSop: (productId: string) => void;
  onRequestSafety: (req: SafetyRequest) => void;
}

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Sherwanis',
  'Dresses',
  'Suits',
  'Shirts',
  'Trousers',
];

const FINISH_VARIANTS: FinishVariant[] = ['Plain', 'Printed', 'Embroidered'];
const EMBROIDERY_MODES: EmbroideryMode[] = ['None', 'Hand', 'Machine', 'Both'];
const ACCESSORY_CATEGORIES: AccessoryCategory[] = [
  'Buttons',
  'Belts',
  'Loops / Latkans',
  'Pocket Squares',
  'Pins / Brooches',
  'Custom / Other',
];

export const ProductMasterView: React.FC<ProductMasterViewProps> = ({
  activeRole,
  products,
  orders,
  clients,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onApproveSop,
  onRequestSafety,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [detailProduct, setDetailProduct] = useState<ProductMaster | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductMaster | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [accCat, setAccCat] = useState<AccessoryCategory>('Buttons');
  const [accSpec, setAccSpec] = useState('');
  const [accQty, setAccQty] = useState(1);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#15586f');

  const editable = canEditProducts(activeRole);
  const approvable = canApproveSop(activeRole);
  const isSalesTeam = activeRole === 'Sales Rep' || activeRole === 'Sales Manager';
  const showAutomatedStages =
    canViewAutomatedStageView(activeRole) && activeRole !== 'Sales Manager';

  const filteredProducts =
    selectedCategory === 'All'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const openCreateModal = () => {
    setIsCreating(true);
    setEditingProduct({
      id: `prod-${Date.now()}`,
      articleNumber: `ART-NEW-${Math.floor(100 + Math.random() * 899)}`,
      sku: `ATL-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'Shirts',
      finishVariant: 'Plain',
      shadeTone: 'Ivory Gold',
      shadeHex: '#EAE3D2',
      colorVariants: [{ id: `cv-${Date.now()}`, name: 'Ivory Gold', hex: '#EAE3D2' }],
      basePrice: 22000,
      leadTimeDays: 10,
      dyeingRequired: false,
      printingRequired: false,
      embroideryMode: 'None',
      accessories: [],
      images: [],
      sopId: 'sop-1',
      sopTitle: 'SOP-NEW-01: Standard Construction',
      sopStatus: activeRole === 'Owner' ? 'Approved' : 'Pending Owner Approval',
      sopNotes: '',
    });
  };

  const handleFinishVariantChange = (variant: FinishVariant) => {
    if (!editingProduct) return;
    if (variant === 'Plain') {
      setEditingProduct({
        ...editingProduct,
        finishVariant: variant,
        printingRequired: false,
        embroideryMode: 'None',
      });
    } else if (variant === 'Printed') {
      setEditingProduct({
        ...editingProduct,
        finishVariant: variant,
        printingRequired: true,
        embroideryMode: 'None',
      });
    } else {
      setEditingProduct({
        ...editingProduct,
        finishVariant: variant,
        printingRequired: false,
        embroideryMode:
          editingProduct.embroideryMode === 'None'
            ? 'Hand'
            : editingProduct.embroideryMode,
      });
    }
  };

  const handleAddColorVariant = () => {
    if (!editingProduct || !newColorName.trim()) return;
    setEditingProduct({
      ...editingProduct,
      colorVariants: [
        ...editingProduct.colorVariants,
        { id: `cv-${Date.now()}`, name: newColorName.trim(), hex: newColorHex },
      ],
    });
    setNewColorName('');
  };

  const handleAddAccessory = () => {
    if (!editingProduct || !accSpec.trim()) return;
    const item: AccessoryItem = {
      id: `acc-${Date.now()}`,
      category: accCat,
      specification: accSpec.trim(),
      quantity: Math.max(1, accQty),
    };
    setEditingProduct({
      ...editingProduct,
      accessories: [...editingProduct.accessories, item],
    });
    setAccSpec('');
    setAccQty(1);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim() || !editingProduct.shadeTone.trim()) return;
    const nextProduct: ProductMaster = {
      ...editingProduct,
      sopStatus:
        activeRole === 'Owner'
          ? editingProduct.sopStatus
          : 'Pending Owner Approval',
    };

    if (isCreating) {
      onAddProduct(nextProduct);
      setEditingProduct(null);
      setIsCreating(false);
    } else {
      onRequestSafety({
        mode: 'caution',
        title: `Save edits to ${nextProduct.articleNumber}?`,
        description: `Updating "${nextProduct.name}" (${nextProduct.shadeTone}) updates all color variants and SOP routing.`,
        confirmLabel: 'Confirm & Save Product',
        onConfirm: () => {
          onUpdateProduct(nextProduct);
          if (detailProduct?.id === nextProduct.id) {
            setDetailProduct(nextProduct);
          }
          setEditingProduct(null);
          setIsCreating(false);
        },
      });
    }
  };

  // Full Product Specification Page (when View Details -> is clicked)
  if (detailProduct) {
    const route = buildStagesForProduct(detailProduct);
    const linkedOrder = orders.find((o) => o.productId === detailProduct.id);
    const linkedClient = clients.find((c) => c.id === linkedOrder?.clientId);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#022021]/10 pb-4">
          <button
            type="button"
            onClick={() => setDetailProduct(null)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#022021]/15 bg-[#f6f6f6]/80 px-4 py-2 text-xs font-semibold text-[#022021] hover:bg-[#f6f6f6] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Product Catalog
          </button>

          <div className="flex flex-wrap gap-2">
            {approvable && detailProduct.sopStatus !== 'Approved' && (
              <button
                type="button"
                onClick={() => {
                  onApproveSop(detailProduct.id);
                  setDetailProduct({ ...detailProduct, sopStatus: 'Approved' });
                }}
                className="btn btn-accept"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve SOP
              </button>
            )}
            {editable && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingProduct(JSON.parse(JSON.stringify(detailProduct)));
                  }}
                  className="btn btn-caution"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit Product
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRequestSafety({
                      mode: 'delete',
                      title: `Delete ${detailProduct.articleNumber}?`,
                      description: `Permanently delete "${detailProduct.name}"?`,
                      confirmLabel: 'Delete Product',
                      onConfirm: () => {
                        onDeleteProduct(detailProduct.id);
                        setDetailProduct(null);
                      },
                    })
                  }
                  className="btn btn-delete"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Garment Visuals & Multi-Color Swatches */}
          <div className="glass-card p-6 lg:col-span-5 space-y-4">
            <div className="overflow-hidden rounded-xl border border-[#022021]/10 bg-[#f6f6f6]">
              {detailProduct.images[0]?.dataUrl ? (
                <img
                  src={detailProduct.images[0].dataUrl}
                  alt={detailProduct.name}
                  className="h-80 w-full object-contain"
                />
              ) : (
                <div
                  className="h-80 w-full"
                  style={{ backgroundColor: detailProduct.shadeHex }}
                />
              )}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#15586f]">
                Available Shade / Color Variants ({detailProduct.colorVariants.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {detailProduct.colorVariants.map((cv) => (
                  <span
                    key={cv.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#022021]/15 bg-[#f6f6f6] px-3 py-1 text-xs font-medium"
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-[#022021]/20"
                      style={{ backgroundColor: cv.hex }}
                    />
                    {cv.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Complete Product Specifications */}
          <div className="glass-card p-6 lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#022021]/10 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <UnifiedTag variant="article">
                    {detailProduct.articleNumber}
                  </UnifiedTag>
                  <UnifiedTag variant="channel">
                    {detailProduct.category}
                  </UnifiedTag>
                </div>
                <h1 className="mt-2 font-display text-3xl text-[#022021]">
                  {detailProduct.name}
                </h1>
                {linkedClient && (
                  <p className="text-xs text-[#022021]/65 mt-1">
                    Latest Order: {linkedOrder?.orderCode} · Customer:{' '}
                    {maskClientName(activeRole, linkedClient.name)}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-display text-3xl font-bold tabular-nums text-[#022021]">
                  {maskFinancial(activeRole, detailProduct.basePrice)}
                </p>
                <p className="text-xs text-[#022021]/60 tabular-nums">
                  Lead Time: {detailProduct.leadTimeDays} days
                </p>
              </div>
            </div>

            {!isSalesTeam && detailProduct.accessories.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#15586f]">
                  Category Accessories
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {detailProduct.accessories.map((acc) => (
                    <span
                      key={acc.id}
                      className="rounded-xl border border-[#022021]/12 bg-[#f6f6f6] px-3 py-1.5 text-xs"
                    >
                      <strong>{acc.quantity}×</strong> {acc.category}:{' '}
                      {acc.specification}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {showAutomatedStages && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#15586f]">
                  Automated Production Route ({route.length} stages)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  {route.map((st, idx) => (
                    <React.Fragment key={st}>
                      <span className="rounded-lg bg-[#f6f6f6] px-2.5 py-1 font-medium border border-[#022021]/10">
                        {st}
                      </span>
                      {idx < route.length - 1 && (
                        <span className="text-[#75b1bd]">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {!isSalesTeam && (
              <div className="rounded-xl border border-[#022021]/10 bg-[#f6f6f6]/75 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#022021]">
                    {detailProduct.sopTitle}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                      detailProduct.sopStatus === 'Approved'
                        ? 'bg-[#75b1bd]/30 text-[#022021]'
                        : 'bg-[#75b1bd]/25 text-[#022021]'
                    }`}
                  >
                    {detailProduct.sopStatus}
                  </span>
                </div>
                <p className="mt-1.5 text-[#022021]/75">{detailProduct.sopNotes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <PageShell
      eyebrow="Editorial Luxury Catalog · Multi-Color Variants"
      title="Product Master List"
      rightSlot={
        editable ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-full bg-[#15586f] px-4 py-1.5 text-xs font-medium text-[#f6f6f6] hover:bg-[#27859a] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </button>
        ) : undefined
      }
    >
      {/* Category Filter Pills (Unified Dark/Ghost PillToggle) */}
      <PillToggle
        options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        value={selectedCategory}
        onChange={setSelectedCategory}
      />

      {/* Editorial Full-Bleed Garment Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredProducts.map((product) => {
          const thumb = product.images[0]?.dataUrl;
          const craftSubtitle =
            product.embroideryMode !== 'None'
              ? `${product.embroideryMode} Embroidery · ${product.finishVariant}`
              : `${product.finishVariant} Tailoring · ${product.leadTimeDays}d Lead`;

          return (
            <div
              key={product.id}
              className="group relative flex min-h-[390px] flex-col justify-between overflow-hidden rounded-2xl border border-[#75b1bd]/80 bg-[#f6f6f6] shadow-md transition-transform duration-300 hover:-translate-y-0.5"
            >
              {/* Full-Bleed Garment Background */}
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundColor: product.shadeHex,
                }}
              >
                {thumb && (
                  <img
                    src={thumb}
                    alt={product.name}
                    className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#022021]/90 via-[#022021]/35 to-transparent" />
              </div>

              {/* Top-Left Frosted Glass Pills */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-[#75b1bd]/60 bg-[#f6f6f6]/80 px-2.5 py-1 text-xs font-bold tracking-wider text-[#022021] backdrop-blur-md tabular-nums">
                    {product.articleNumber}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#75b1bd]/60 bg-[#f6f6f6]/80 px-2.5 py-1 text-xs font-bold uppercase text-[#022021] backdrop-blur-md">
                    <span
                      className="h-2 w-2 rounded-full border border-[#022021]/30"
                      style={{ backgroundColor: product.shadeHex }}
                    />
                    {product.shadeTone}
                  </span>
                </div>

                {!isSalesTeam && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold uppercase backdrop-blur-md ${
                      product.sopStatus === 'Approved'
                        ? 'bg-[#15586f]/90 text-[#f6f6f6]'
                        : 'bg-[#75b1bd]/95 text-[#022021]'
                    }`}
                  >
                    {product.sopStatus === 'Approved' ? (
                      <CheckCircle2 className="h-2.5 w-2.5" />
                    ) : (
                      <Clock className="h-2.5 w-2.5" />
                    )}
                    {product.sopStatus === 'Approved' ? 'SOP OK' : 'Pending'}
                  </span>
                )}
              </div>

              {/* Card Footer Overlay */}
              <div className="relative z-10 p-5 text-[#f6f6f6]">
                <span className="inline-block rounded-full bg-[#f6f6f6]/20 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-widest backdrop-blur-xs">
                  {product.category}
                </span>
                <h2 className="mt-1.5 font-editorial text-2xl font-bold leading-tight">
                  {product.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#f6f6f6]/80">{craftSubtitle}</p>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#75b1bd]/20 pt-3">
                  <span className="font-display text-[26px] leading-tight tabular-nums">
                    {maskFinancial(activeRole, product.basePrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDetailProduct(product)}
                    className="rounded-full bg-[#f6f6f6] px-4 py-1.5 text-xs font-bold text-[#022021] shadow-sm transition-colors hover:bg-[#75b1bd] cursor-pointer"
                  >
                    View Details →
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#022021]/45 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#75b1bd]/80 bg-[#f6f6f6]/95 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#022021]/10 pb-3">
              <h2 className="font-display text-2xl text-[#022021]">
                {isCreating
                  ? 'New Product Master'
                  : `Edit ${editingProduct.articleNumber}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold">Article Number</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.articleNumber}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        articleNumber: e.target.value,
                      })
                    }
                    className="mt-1 w-full tabular-nums rounded-xl border border-[#022021]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold">SKU</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.sku}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, sku: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#022021]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold">Category</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as ProductCategory,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold">Product Name</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#022021]/20 px-3 py-2 text-sm"
                />
              </div>

              {/* Shade / Tone & Multi-Color Variants */}
              <div className="rounded-xl border border-[#022021]/12 bg-[#f6f6f6] p-3 space-y-3">
                <label className="block font-semibold text-[#15586f] uppercase tracking-wider">
                  Global Shade / Tone &amp; Multi-Color Variants
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Primary Shade / Tone"
                    value={editingProduct.shadeTone}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        shadeTone: e.target.value,
                      })
                    }
                    className="col-span-2 rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm"
                  />
                  <input
                    type="color"
                    value={editingProduct.shadeHex}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        shadeHex: e.target.value,
                      })
                    }
                    className="h-9 w-full rounded-xl border border-[#022021]/20 bg-[#f6f6f6] p-0.5 cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2 border-t border-[#022021]/10 pt-2">
                  <input
                    type="text"
                    placeholder="Add color variant"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    className="flex-1 rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-2.5 py-1.5"
                  />
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    className="h-8 w-10 rounded-lg border border-[#022021]/20 bg-[#f6f6f6] p-0.5 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={handleAddColorVariant}
                    className="btn btn-primary"
                  >
                    + Add Color
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold">Finish Variant</label>
                  <select
                    value={editingProduct.finishVariant}
                    onChange={(e) =>
                      handleFinishVariantChange(e.target.value as FinishVariant)
                    }
                    className="mt-1 w-full rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-3 py-2 text-sm"
                  >
                    {FINISH_VARIANTS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Base Price (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.basePrice}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        basePrice: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full tabular-nums rounded-xl border border-[#022021]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold">Lead Time (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingProduct.leadTimeDays}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        leadTimeDays: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full tabular-nums rounded-xl border border-[#022021]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Optional Stage Toggles */}
              <div className="rounded-xl border border-[#022021]/12 bg-[#f6f6f6] p-3 flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.dyeingRequired}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        dyeingRequired: e.target.checked,
                      })
                    }
                  />
                  <span>Enable Dyeing</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.printingRequired}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        printingRequired: e.target.checked,
                      })
                    }
                  />
                  <span>Enable Printing</span>
                </label>
                <div className="flex items-center gap-2">
                  <span>Embroidery:</span>
                  <select
                    value={editingProduct.embroideryMode}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        embroideryMode: e.target.value as EmbroideryMode,
                      })
                    }
                    className="rounded-lg border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1"
                  >
                    {EMBROIDERY_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Accessories */}
              <div className="rounded-xl border border-[#022021]/12 bg-[#f6f6f6] p-3 space-y-2">
                <p className="font-semibold text-[#15586f] uppercase tracking-wider">
                  Accessories Module
                </p>
                <div className="grid grid-cols-12 gap-2">
                  <select
                    value={accCat}
                    onChange={(e) => setAccCat(e.target.value as AccessoryCategory)}
                    className="col-span-4 rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1.5"
                  >
                    {ACCESSORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Specification"
                    value={accSpec}
                    onChange={(e) => setAccSpec(e.target.value)}
                    className="col-span-5 rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-2 py-1.5"
                  />
                  <input
                    type="number"
                    min={1}
                    value={accQty}
                    onChange={(e) => setAccQty(Number(e.target.value))}
                    className="col-span-1 tabular-nums rounded-xl border border-[#022021]/20 bg-[#f6f6f6] px-1 py-1.5 text-center"
                  />
                  <button
                    type="button"
                    onClick={handleAddAccessory}
                    className="col-span-2 rounded-xl bg-[#15586f] px-2 py-1.5 font-semibold text-[#f6f6f6] cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#022021]/12 bg-[#f6f6f6] p-3">
                <MultiImageUploader
                  images={editingProduct.images}
                  onChange={(imgs) =>
                    setEditingProduct({ ...editingProduct, images: imgs })
                  }
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#022021]/10 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-accept"
                >
                  {isCreating ? 'Save Product' : 'Review & Save (4s Delay)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
};
