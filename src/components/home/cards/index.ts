import AutocompleteCard from './AutocompleteCard.astro';
import ColumnCard from './ColumnCard.astro';
import CompareCard from './CompareCard.astro';
import FilterCard from './FilterCard.astro';
import JoinCard from './JoinCard.astro';
import KeychainCard from './KeychainCard.astro';
import PipelineStageCard from './PipelineStageCard.astro';
import ShellResultCard from './ShellResultCard.astro';
import ShortcutCard from './ShortcutCard.astro';

// The popup card component for each CARD_KINDS key (spec 0008, AC-5), drawn over
// the features page screenshots. Home's feature browser used more kinds; it left
// with spec 0014.2 (AC-8), and so did the cards only it drew.
export const cardComponents = {
  filter: FilterCard,
  autocomplete: AutocompleteCard,
  column: ColumnCard,
  join: JoinCard,
  shortcut: ShortcutCard,
  compare: CompareCard,
  keychain: KeychainCard,
  pipelineStage: PipelineStageCard,
  shellResult: ShellResultCard,
} as const;
