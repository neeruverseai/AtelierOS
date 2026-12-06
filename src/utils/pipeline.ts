import { ProductMaster, ProductionStage } from '../types/domain';

export function buildStagesForProduct(product: ProductMaster): ProductionStage[] {
  const stages: ProductionStage[] = ['Sourcing', 'Fabric Cutting'];

  if (product.dyeingRequired) {
    stages.push('Dyeing');
  }
  if (product.printingRequired) {
    stages.push('Printing');
  }
  if (product.embroideryMode !== 'None') {
    stages.push('Embroidery');
  }

  stages.push(
    'Stitching',
    'Fitting',
    'Trial',
    'Order Completion',
    'Dispatched'
  );

  return stages;
}

export function getNextStage(
  stages: ProductionStage[],
  currentStage: ProductionStage
): ProductionStage | null {
  const idx = stages.indexOf(currentStage);
  if (idx === -1 || idx >= stages.length - 1) return null;
  return stages[idx + 1];
}

export function getPreviousStage(
  stages: ProductionStage[],
  currentStage: ProductionStage
): ProductionStage | null {
  const idx = stages.indexOf(currentStage);
  if (idx <= 0) return null;
  return stages[idx - 1];
}

export function getStageColorClasses(stage: ProductionStage): string {
  switch (stage) {
    case 'Sourcing':
      return 'stage-sourcing';
    case 'Fabric Cutting':
      return 'stage-cutting';
    case 'Printing':
      return 'stage-printing';
    case 'Dyeing':
      return 'stage-dyeing';
    case 'Embroidery':
      return 'stage-embroidery';
    case 'Stitching':
      return 'stage-stitching';
    case 'Fitting':
      return 'stage-fitting';
    case 'Trial':
      return 'stage-trial';
    case 'Order Completion':
      return 'stage-completion';
    case 'Dispatched':
      return 'stage-dispatched';
  }
}

export function getStageDotHex(stage: ProductionStage): string {
  switch (stage) {
    case 'Sourcing':
      return '#E81123';
    case 'Fabric Cutting':
    case 'Printing':
      return '#D83B01';
    case 'Dyeing':
      return '#0078D7';
    case 'Embroidery':
      return '#5C2D91';
    case 'Stitching':
      return '#FFB900';
    case 'Fitting':
    case 'Trial':
      return '#008272';
    case 'Order Completion':
    case 'Dispatched':
      return '#107C10';
  }
}
