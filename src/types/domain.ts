export type Role =
  | 'Owner'
  | 'Brand Head'
  | 'Admin'
  | 'Sales Manager'
  | 'Sales Rep'
  | 'Operations Rep';

export type NavTab =
  | 'dashboard'
  | 'products'
  | 'sop-studio'
  | 'clients'
  | 'sales'
  | 'production'
  | 'transactions'
  | 'admin-config';

export type Timeframe = 'Weekly' | 'Monthly' | 'Yearly';

export type ProductCategory =
  | 'Sherwanis'
  | 'Dresses'
  | 'Suits'
  | 'Shirts'
  | 'Trousers';

export type FinishVariant = 'Plain' | 'Printed' | 'Embroidered';

export type EmbroideryMode = 'None' | 'Hand' | 'Machine' | 'Both';

export type SopStatus = 'Approved' | 'Pending Owner Approval' | 'Draft';

export type AccessoryCategory =
  | 'Buttons'
  | 'Belts'
  | 'Loops / Latkans'
  | 'Pocket Squares'
  | 'Pins / Brooches'
  | 'Custom / Other';

export interface AccessoryItem {
  id: string;
  category: AccessoryCategory;
  specification: string;
  quantity: number;
  notes?: string;
}

export type MediaCategory =
  | 'Primary Garment'
  | 'Fabric Swatch'
  | 'Embroidery Detail'
  | 'Accessory Photo';

export interface MediaAttachment {
  id: string;
  label: string;
  category: MediaCategory;
  dataUrl: string;
}

export interface ColorVariant {
  id: string;
  name: string;
  hex: string;
}

export interface ProductMaster {
  id: string;
  articleNumber: string;
  sku: string;
  name: string;
  category: ProductCategory;
  finishVariant: FinishVariant;
  shadeTone: string;
  shadeHex: string;
  colorVariants: ColorVariant[];
  basePrice: number;
  leadTimeDays: number;
  dyeingRequired: boolean;
  printingRequired: boolean;
  embroideryMode: EmbroideryMode;
  accessories: AccessoryItem[];
  images: MediaAttachment[];
  sopId: string;
  sopTitle: string;
  sopStatus: SopStatus;
  sopNotes: string;
}

export interface SopStep {
  id: string;
  stage: ProductionStage;
  title: string;
  escalationDurationMinutes: number;
  optional: boolean;
  enabled: boolean;
  instructions: string;
}

export type MeasurementFieldKey =
  | 'chest'
  | 'waist'
  | 'hip'
  | 'shoulderWidth'
  | 'sleeveLength'
  | 'armhole'
  | 'backDepth'
  | 'neckCollar'
  | 'garmentLength'
  | 'acrossBack'
  | 'acrossChest'
  | 'bicep'
  | 'elbow'
  | 'cuffWrist'
  | 'trouserWaist'
  | 'trouserSeat'
  | 'thigh'
  | 'outseamLength'
  | 'inseamLength'
  | 'knee'
  | 'calf'
  | 'bottomOpening'
  | 'crotchRise';

export interface SopRecord {
  id: string;
  code: string;
  title: string;
  templateType:
    | 'Plain Shirt'
    | 'Embroidered Sherwani'
    | 'Dyed Couture Dress'
    | 'Ceremonial Suit'
    | 'Custom';
  category: ProductCategory;
  status: SopStatus;
  createdByRole: Role;
  updatedAt: string;
  mandatoryMeasurements: MeasurementFieldKey[];
  steps: SopStep[];
}

export interface FabricSopRecord {
  id: string;
  code: string;
  fabricName: string;
  shrinkageRule: string;
  dyeingRule: string;
  embroideryCompatibility: string;
  linkedProductIds: string[];
  status: SopStatus;
  updatedAt: string;
}

export type BoqLineCategory =
  | 'Main Fabric'
  | 'Lining / Interlining'
  | 'Hand / Machine Embroidery'
  | 'Dyeing / Printing'
  | 'Tailoring / Karigar Labor'
  | 'Accessories';

export interface BoqLineItem {
  id: string;
  category: BoqLineCategory;
  description: string;
  unit: string;
  quantity: number;
  rate: number;
}

export interface BoqSheet {
  id: string;
  code: string;
  title: string;
  linkedProductId: string;
  status: 'Pending Approval' | 'Approved';
  draftedByRole: Role;
  wastagePercent: number;
  logisticsPercent?: number;
  wholesaleMarkupPercent: number;
  retailMarkupPercent: number;
  items: BoqLineItem[];
  updatedAt: string;
}

export type ClientType = 'In-Store Retail' | 'B2B Wholesale';

export interface MeasurementSnapshot {
  id: string;
  version: number;
  recordedAt: string;
  recordedBy: string;
  // Upper Body Mandatory (*)
  chest: number;
  waist: number;
  hip: number;
  shoulder: number;
  sleeve: number;
  armhole?: number;
  backDepth?: number;
  neckCollar?: number;
  length: number;
  // Upper Body Optional
  acrossBack?: number;
  acrossChest?: number;
  bicep?: number;
  elbow?: number;
  cuffWrist?: number;
  // Lower Body Mandatory (*)
  trouserWaist?: number;
  trouserSeat?: number;
  thigh?: number;
  outseamLength?: number;
  inseamLength?: number;
  // Lower Body Optional
  knee?: number;
  calf?: number;
  bottomOpening?: number;
  crotchRise?: number;
  // Notes
  fitNotes: string;
}

export interface SignificantDate {
  id: string;
  label: string;
  date: string;
  reminderOffsetDays: number;
}

export interface Client {
  id: string;
  name: string;
  companyName?: string;
  type: ClientType;
  channels: ClientType[]; // Supports simultaneous Retail + B2B!
  isVip: boolean;
  facePhotoUrl?: string;
  fullBodyPhotoUrl?: string;
  phone: string;
  email: string;
  city: string;
  assignedRepId: string;
  assignedRepName: string;
  leadStatus: 'Lead' | 'Consultation' | 'Converted';
  measurements: MeasurementSnapshot[];
  significantDates: SignificantDate[];
  createdAt: string;
}

export type ProductionStage =
  | 'Sourcing'
  | 'Fabric Cutting'
  | 'Dyeing'
  | 'Printing'
  | 'Embroidery'
  | 'Stitching'
  | 'Fitting'
  | 'Trial'
  | 'Order Completion'
  | 'Dispatched';

export type DealStage =
  | 'Quotation'
  | 'Advance Confirmed'
  | 'In Production'
  | 'Ready for Dispatch'
  | 'Dispatched';

export interface AlterationEntry {
  id: string;
  stage: ProductionStage;
  loggedAt: string;
  loggedBy: string;
  notes: string;
  routedToStage?: ProductionStage;
  kind: 'Refinish' | 'Trial Alteration';
}

export interface RevertLogEntry {
  id: string;
  fromStage: ProductionStage;
  toStage: ProductionStage;
  reason: string;
  revertedBy: Role;
  revertedAt: string;
}

export interface B2BSizeRatio {
  S: number;
  M: number;
  L: number;
  XL: number;
}

export interface DispatchOverride {
  overriddenBy: Role;
  overriddenAt: string;
  reason: string;
}

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Bank Transfer (NEFT/RTGS/IMPS)'
  | 'Card'
  | 'Online Net Banking';

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderCode: string;
  method: PaymentMethod;
  referenceNumber: string;
  amount: number;
  collectedAt: string;
  isBackdated: boolean;
  proofImageUrl: string;
  proofFileName: string;
  recordedBy: Role;
}

export interface Order {
  id: string;
  orderCode: string;
  clientId: string;
  productId: string;
  assignedRepId: string;
  assignedRepName: string;
  orderType: 'Bespoke Single' | 'B2B Matrix';
  sizeRatio?: B2BSizeRatio;
  measurementSnapshotId?: string;
  shadeTone: string;
  shadeHex: string;
  swatchLabel: string;
  swatchColorHex: string;
  referenceNotes: string;
  accessories: AccessoryItem[];
  images: MediaAttachment[];
  dealStage: DealStage;
  totalValue: number;
  advancePaid: number;
  balanceDue: number;
  dispatchOverride?: DispatchOverride;
  stages: ProductionStage[];
  completedStages: ProductionStage[];
  currentStage: ProductionStage;
  alterationCount: number;
  reworkCount: number;
  refinishFlagged: boolean;
  alterationLog: AlterationEntry[];
  revertLog: RevertLogEntry[];
  pendingFabricNote?: string;
  fittingDate?: string;
  trialDate?: string;
  dueDate: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  orderId?: string;
  orderCode?: string;
  assignedUserId: string;
  assignedRole: Role;
  assignedToName: string;
  dueAt: string;
  escalationDurationMinutes: number;
  completed: boolean;
  priority: 'Normal' | 'High' | 'Urgent';
}

export interface SalesRepProfile {
  id: string;
  name: string;
  territory: string;
  leadsCount: number;
  convertedCount: number;
}

export interface SystemSchemaField {
  id: string;
  module: 'Client' | 'Measurement' | 'Order' | 'Product';
  fieldName: string;
  fieldType: string;
  required: boolean;
  maskedForOps: boolean;
}
