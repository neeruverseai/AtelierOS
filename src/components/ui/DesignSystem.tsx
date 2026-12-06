import React from 'react';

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
    {rightSlot && <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>}
  </div>
);

export const PageShell: React.FC<{
  eyebrow: string;
  title: string;
  rightSlot?: React.ReactNode;
  loading?: boolean;
  children: React.ReactNode;
}> = ({ eyebrow, title, rightSlot, loading = false, children }) => (
  <div className="space-y-6">
    <SectionHeader eyebrow={eyebrow} title={title} rightSlot={rightSlot} />
    {loading ? (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="h-64 rounded-2xl skeleton-shimmer" />
        <div className="h-64 rounded-2xl skeleton-shimmer" />
      </div>
    ) : (
      children
    )}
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

type ButtonVariant =
  | 'primary-dark'
  | 'ghost'
  | 'lavender'
  | 'approve'
  | 'caution'
  | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  'primary-dark': 'btn btn-primary',
  ghost: 'btn btn-outline',
  lavender: 'btn btn-secondary',
  approve: 'btn btn-accept',
  caution: 'btn btn-caution',
  danger: 'btn btn-delete',
};

export const ActionButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
  }
> = ({ variant = 'primary-dark', className = '', children, ...rest }) => (
  <button
    {...rest}
    className={`disabled:cursor-not-allowed disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${className}`}
  >
    {children}
  </button>
);

export const StatusTag: React.FC<{
  children: React.ReactNode;
  tone?: 'lavender' | 'dark' | 'emerald' | 'amber';
  className?: string;
}> = ({ children, tone = 'lavender', className = '' }) => {
  const toneCls =
    tone === 'dark'
      ? 'tag tag-primary'
      : tone === 'emerald'
      ? 'tag bg-[#107C10]/12 text-[#107C10] border-[#107C10]/30'
      : tone === 'amber'
      ? 'tag bg-[#FFB900]/18 text-[#022021] border-[#FFB900]/45'
      : 'tag';

  return (
    <span className={`${toneCls} ${className}`}>
      {children}
    </span>
  );
};
