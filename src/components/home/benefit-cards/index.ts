import PipelineCallout from './PipelineCallout.astro';
import PlanCallout from './PlanCallout.astro';
import ReviewCallout from './ReviewCallout.astro';
import WriteCallout from './WriteCallout.astro';

// The one popup card over each Home benefit's screenshot (spec 0014.2), keyed by
// the benefit file's id without its number. Every value matches its screenshot.
// A benefit without one shows its window alone.
export const benefitCallouts: Readonly<Record<string, { readonly Card: typeof ReviewCallout; readonly position: { readonly x: string; readonly y: string; readonly width: string } }>> = {
  review: { Card: ReviewCallout, position: { x: '-4%', y: '60%', width: '32%' } },
  mongodb: { Card: PipelineCallout, position: { x: '71%', y: '28%', width: '31%' } },
  explain: { Card: PlanCallout, position: { x: '-4%', y: '52%', width: '34%' } },
  // Over the write card in the docked panel of ai-assistant.png (spec 0016, AC-2).
  assistant: { Card: WriteCallout, position: { x: '70%', y: '56%', width: '32%' } },
};
