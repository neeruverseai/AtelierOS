import React from 'react';
import { ProductionStage } from '../../types/domain';
import { getStageColorClasses, getStageDotHex } from '../../utils/pipeline';

export const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
  onClick?: () => void;
}> = ({ children, className = '', hoverable = false, onClick }) => (
  <div
    onClick={onClick}
    className={`card ${
      hoverable
        ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-[#27859a] hover:shadow-[0_8px_24px_rgba(2,32,33,0.1)]'
        : ''
    } ${className}`}
  >
    {children}
  </div>
);

type PillButtonVariant =
  | 'primary'
  | 'secondary'
  | 'soft'
  | 'accept'
  | 'caution'
  | 'delete';

const PILL_BUTTON_CLASSES: Record<PillButtonVariant, string> = {
  primary: 'btn btn-primary shadow-xs',
  secondary: 'btn btn-outline',
  soft: 'btn btn-secondary',
  accept: 'btn btn-accept',
  caution: 'btn btn-caution',
  delete: 'btn btn-delete',
};

export const PillButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: PillButtonVariant;
  }
> = ({ variant = 'primary', className = '', children, ...rest }) => (
  <button
    {...rest}
    className={`disabled:cursor-not-allowed disabled:opacity-45 ${PILL_BUTTON_CLASSES[variant]} ${className}`}
  >
    {children}
  </button>
);

type UnifiedTagVariant = 'article' | 'color' | 'vip' | 'channel';

const UNIFIED_TAG_CLASSES: Record<UnifiedTagVariant, string> = {
  article: 'tag tabular-nums',
  color:
    'tag bg-[#f6f6f6] text-[#022021] border-[#75b1bd]',
  vip: 'tag bg-[#FFB900]/20 text-[#022021] border-[#FFB900]/50',
  channel: 'tag tag-primary',
};

export const UnifiedTag: React.FC<{
  variant: UnifiedTagVariant;
  colorHex?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ variant, colorHex, children, className = '' }) => (
  <span className={`${UNIFIED_TAG_CLASSES[variant]} ${className}`}>
    {variant === 'color' && colorHex && (
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#022021]/30"
        style={{ backgroundColor: colorHex }}
      />
    )}
    {children}
  </span>
);

export const StagePill: React.FC<{
  stage: ProductionStage;
  active?: boolean;
  className?: string;
}> = ({ stage, active = false, className = '' }) => (
  <span
    className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ${getStageColorClasses(
      stage
    )} ${active ? 'ring-2 ring-offset-1 ring-[#15586f]/50' : ''} ${className}`}
  >
    <span
      className="h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: getStageDotHex(stage) }}
    />
    {stage}
  </span>
);

export const SectionHeader: React.FC<{
  eyebrow: string;
  title: string;
  rightSlot?: React.ReactNode;
  className?: string;
}> = ({ eyebrow, title, rightSlot, className = '' }) => (
  <div
    className={`flex flex-wrap items-end justify-between gap-4 border-b border-[#15586f]/20 pb-4 ${className}`}
  >
    <div>
      <p className="label text-xs uppercase tracking-wider text-[#15586f]">
        {eyebrow}
      </p>
      <h1 className="heading mt-1 text-[28px] leading-tight text-[#022021]">
        {title}
      </h1>
    </div>
    {rightSlot && (
      <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>
    )}
  </div>
);

export const PageShell: React.FC<{
  eyebrow: string;
  title: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}> = ({ eyebrow, title, rightSlot, children }) => (
  <div className="space-y-6">
    <SectionHeader eyebrow={eyebrow} title={title} rightSlot={rightSlot} />
    {children}
  </div>
);

export function PillToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#75b1bd]/50 bg-[#f6f6f6] p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`tab-item text-xs ${active ? 'active' : ''}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
