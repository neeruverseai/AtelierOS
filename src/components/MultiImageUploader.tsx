import React, { useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { MediaAttachment, MediaCategory } from '../types/domain';

interface MultiImageUploaderProps {
  images: MediaAttachment[];
  onChange: (next: MediaAttachment[]) => void;
  compact?: boolean;
}

const MEDIA_CATEGORIES: MediaCategory[] = [
  'Primary Garment',
  'Fabric Swatch',
  'Embroidery Detail',
  'Accessory Photo',
];

export const MultiImageUploader: React.FC<MultiImageUploaderProps> = ({
  images,
  onChange,
  compact = false,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<MediaCategory>('Fabric Swatch');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const nextItem: MediaAttachment = {
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label: file.name.replace(/\.[^/.]+$/, ''),
            category: selectedCategory,
            dataUrl: reader.result,
          };
          onChange([...images, nextItem]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeImage = (id: string) => {
    onChange(images.filter((img) => img.id !== id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider text-[#15586f] uppercase">
          Multi-Image &amp; Swatch Attachments ({images.length})
        </span>
        <div className="flex items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) =>
              setSelectedCategory(e.target.value as MediaCategory)
            }
            className="rounded-xl border border-[#75b1bd] bg-[#f6f6f6] px-2 py-1 text-[13px] text-[#022021]"
          >
            {MEDIA_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <label className="btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium cursor-pointer">
            <ImagePlus className="h-3.5 w-3.5" />
            <span>Upload Image(s)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {images.length > 0 && (
        <div
          className={`grid gap-2 ${
            compact ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {images.map((img) => (
            <div
              key={img.id}
              className="group relative rounded-xl border border-[#75b1bd]/50 bg-[#f6f6f6] p-1.5"
            >
              <img
                src={img.dataUrl}
                alt={img.label}
                className="h-16 w-full object-cover bg-[#f6f6f6]"
              />
              <p className="mt-1 truncate text-xs font-semibold text-[#022021]">
                {img.label}
              </p>
              <p className="truncate text-xs text-[#15586f] uppercase">
                {img.category}
              </p>
              <button
                type="button"
                onClick={() => removeImage(img.id)}
                title="Remove attachment"
                className="btn-delete absolute top-1 right-1 rounded-full p-1 opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
