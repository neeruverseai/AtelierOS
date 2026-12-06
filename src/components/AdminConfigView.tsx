import React from 'react';
import { Database, FileText, Lock, ShieldCheck } from 'lucide-react';
import { ProductMaster, Role, SystemSchemaField } from '../types/domain';
import { GlassCard, PageShell, StatusTag } from './ui/DesignSystem';

interface AdminConfigViewProps {
  activeRole: Role;
  schemaFields: SystemSchemaField[];
  products: ProductMaster[];
  onToggleSchemaMask: (fieldId: string) => void;
}

export const AdminConfigView: React.FC<AdminConfigViewProps> = ({
  activeRole,
  schemaFields,
  products,
  onToggleSchemaMask,
}) => {
  return (
    <PageShell
      eyebrow="Zero-Trust System Governance"
      title="System Configuration, SOP Templates & Field Schemas"
      rightSlot={
        <StatusTag tone="lavender">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>
            {activeRole === 'Admin'
              ? 'Admin Isolation Active: Business Records Masked'
              : 'Owner Governance Mode'}
          </span>
        </StatusTag>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Field Schema Settings */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between border-b border-[#15586f]/20 pb-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#15586f]" />
              <h2 className="heading text-lg font-semibold text-[#022021]">
                Domain Field Schema &amp; Masking Policy
              </h2>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#15586f]/20 text-xs font-semibold uppercase tracking-wider text-[#15586f]">
                  <th className="py-2 pr-3">Module</th>
                  <th className="py-2 pr-3">Field Key</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 text-right">Ops Masked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#75b1bd]/25">
                {schemaFields.map((field) => (
                  <tr key={field.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#15586f]">
                      {field.module}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[13px]">
                      {field.fieldName}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusTag tone="lavender" className="text-xs py-0.5 px-2">
                        {field.fieldType}
                      </StatusTag>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleSchemaMask(field.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer ${
                          field.maskedForOps
                            ? 'bg-[#15586f] text-[#f6f6f6]'
                            : 'bg-[#75b1bd]/25 text-[#022021]'
                        }`}
                      >
                        {field.maskedForOps && <Lock className="h-2.5 w-2.5" />}
                        {field.maskedForOps ? 'Masked' : 'Visible'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>

        {/* SOP Template Structure */}
        <GlassCard className="p-6">
          <div className="flex items-center justify-between border-b border-[#15586f]/20 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#15586f]" />
              <h2 className="heading text-lg font-semibold text-[#022021]">
                SOP Template Structure (Non-PII)
              </h2>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#75b1bd]/25 text-xs">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <p className="font-semibold text-[#022021]">{p.sopTitle}</p>
                  <p className="text-[13px] text-[#15586f]">
                    Template SKU: {p.sku} · Variant: {p.finishVariant}
                  </p>
                </div>
                <StatusTag
                  tone={p.sopStatus === 'Approved' ? 'emerald' : 'amber'}
                  className="text-xs"
                >
                  {p.sopStatus}
                </StatusTag>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </PageShell>
  );
};
