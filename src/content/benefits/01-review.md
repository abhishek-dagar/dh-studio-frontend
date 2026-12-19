---
eyebrow: Safe edits
order: 1
title: Review before you commit
points:
  - Every edit staged and highlighted
  - Old and new value side by side
  - Copy to SQL before you apply
image: ../../assets/screenshots/home/review-diff.png
alt: The Review changes dialog showing three staged edits to the products table, each row with its old value and new value side by side, and an Apply button.
# Renders once the editing and review guide (scope #26) is in the docs collection at this path.
link:
  label: How editing and review works
  href: /docs/app/editing/
proof:
  - src/shared/components/apply-changes-dialog.tsx
  - src/shared/components/data-grid/grid-action-bar.tsx
---
Edits stay staged and highlighted in the grid. Review lists each one with its old and new value, Copy to SQL shows the exact statements, and nothing is written until you press Apply.
