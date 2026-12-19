---
eyebrow: MongoDB
order: 2
title: MongoDB, but familiar
points:
  - Documents open as editable rows
  - The same staged review as SQL
  - Pipelines built stage by stage
image: ../../assets/screenshots/home/mongo-aggregation.png
alt: 'The aggregation builder on an orders collection with three stages: match paid orders, unwind items, and group by SKU with a total. The result grid shows one row per SKU.'
proof:
  - crates/dh-core/src/db/mongodb/edit.rs
  - src/features/aggregation-builder/components/pipeline-canvas.tsx
---
Collections open as rows you can edit, with the same staged review as SQL tables. Build aggregation pipelines stage by stage, with no syntax to remember.
