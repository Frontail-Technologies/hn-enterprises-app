export type DprTaskId =
  | 'survey'
  | 'gi'
  | 'gc'
  | 'laying'
  | 'valve'
  | 'pre'
  | 'conversion'
  | 'jmr'
  | 'testing'
  | 'route'
  | 'commissioning';

export type DprTaskTemplate = {
  id: DprTaskId;
  label: string;
  /** Unit shown next to the quantity (laying is in metres). */
  unit?: 'm';
};

export const dprTaskTemplates: DprTaskTemplate[] = [
  { id: 'survey', label: 'Survey' },
  { id: 'gi', label: 'GI' },
  { id: 'gc', label: 'GC' },
  { id: 'laying', label: 'Laying', unit: 'm' },
  { id: 'valve', label: 'Valve Chamber' },
  { id: 'pre', label: 'Pre Commissioning' },
  { id: 'conversion', label: 'Conversion' },
  { id: 'jmr', label: 'JMR' },
  { id: 'testing', label: 'Flushing / Testing' },
  { id: 'route', label: 'Route / Pole Marker' },
  { id: 'commissioning', label: 'Commissioning' },
];

/** "GI 12", "Laying 80 m" (short task summary text). */
export function taskQtyText(id: string, qty: string) {
  const task = dprTaskTemplates.find((item) => item.id === id);
  return `${task?.label ?? id} ${qty}${task?.unit ? ` ${task.unit}` : ''}`;
}
