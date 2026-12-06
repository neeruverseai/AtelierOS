import React, { useState } from 'react';
import { Expand, X } from 'lucide-react';
import { ProductMaster, Role } from '../types/domain';
import { maskClientName } from '../utils/rbac';
import { UnifiedTag } from './ui/AtelierPrimitives';

interface ProductIdentityStripProps {
  product?: ProductMaster;
  articleNumber?: string;
  productName?: string;
  shadeTone?: string;
  shadeHex?: string;
  thumbnailUrl?: string;
  clientName?: string;
  repName?: string;
  activeRole: Role;
  compact?: boolean;
}

export const ProductIdentityStrip: React.FC<ProductIdentityStripProps> = ({
  product,
  articleNumber,
  productName,
  shadeTone,
  shadeHex,
  thumbnailUrl,
  clientName,
  repName,
  activeRole,
  compact = false,
}) => {
  const [previewOpen, setPreviewOpen] = useState(false);

  const art = articleNumber ?? product?.articleNumber ?? 'ART-CUSTOM';
  const name = productName ?? product?.name ?? 'Custom Garment';
  const shade = shadeTone ?? product?.shadeTone ?? 'Signature Tone';
  const hex = shadeHex ?? product?.shadeHex ?? '#EAE3D2';
  const img = thumbnailUrl ?? product?.images?.[0]?.dataUrl;

  const maskedClient = clientName
    ? maskClientName(activeRole, clientName)
    : undefined;
  const maskedRep =
    repName && activeRole === 'Admin' ? '***MASKED***' : repName;

  return (
    <>
      <div
        className={`flex items-center gap-3 ${
          compact
            ? ''
            : 'card p-2.5'
        }`}
      >
        {/* Clickable Rounded Thumbnail */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (img) setPreviewOpen(true);
          }}
          title={img ? 'Click to preview garment image' : undefined}
          className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#75b1bd]/60 bg-[#f6f6f6] cursor-pointer"
        >
          {img ? (
            <>
              <img
                src={img}
                alt={name}
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-[#022021]/45 opacity-0 transition-opacity group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5 text-[#f6f6f6]" />
              </span>
            </>
          ) : (
            <div
              className="h-full w-full"
              style={{ backgroundColor: hex }}
            />
          )}
        </button>

        {/* Article #, Shade-Tone, Product Name & Associated Person */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <UnifiedTag variant="article">{art}</UnifiedTag>
            <UnifiedTag variant="color" colorHex={hex}>
              {shade}
            </UnifiedTag>
          </div>

          <p className="font-editorial mt-1 truncate text-[17px] font-semibold text-[#022021]">
            {name}
          </p>

          {(maskedClient || maskedRep) && (
            <p className="truncate text-[13px] text-[#15586f]">
              {maskedClient ? `Client: ${maskedClient}` : ''}
              {maskedClient && maskedRep ? ' · ' : ''}
              {maskedRep ? `Rep: ${maskedRep}` : ''}
            </p>
          )}
        </div>
      </div>

      {/* Image Preview Lightbox */}
      {previewOpen && img && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#022021]/60 p-4 backdrop-blur-sm"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="modal-surface relative max-w-md border-[#75b1bd] bg-[#f6f6f6] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#15586f]/20 pb-2">
              <div className="flex items-center gap-2">
                <UnifiedTag variant="article">{art}</UnifiedTag>
                <h3 className="heading text-sm font-semibold text-[#022021]">
                  {name} ({shade})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-full p-1 text-[#15586f] hover:bg-[#75b1bd]/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={img}
              alt={name}
              className="mt-3 max-h-[65vh] w-full rounded-xl object-contain bg-[#f6f6f6]"
            />
          </div>
        </div>
      )}
    </>
  );
};
