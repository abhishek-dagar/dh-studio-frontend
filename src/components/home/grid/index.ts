import CommandPalettePreview from './CommandPalettePreview.astro';
import ComparePreview from './ComparePreview.astro';
import KeychainPreview from './KeychainPreview.astro';
import QueryBuilderPreview from './QueryBuilderPreview.astro';
import SchemaPreview from './SchemaPreview.astro';
import SqlEditorPreview from './SqlEditorPreview.astro';

// The small drawn peek of each tool on Home's feature grid (spec 0014.2), keyed by
// the feature's slug (featureSlug). A feature without one shows its icon instead.
export const gridPreviews: Readonly<Record<string, typeof SqlEditorPreview>> = {
  'sql-editor': SqlEditorPreview,
  'schema-designer': SchemaPreview,
  'query-builder': QueryBuilderPreview,
  'compare-tables': ComparePreview,
  'command-palette': CommandPalettePreview,
  keychain: KeychainPreview,
};
