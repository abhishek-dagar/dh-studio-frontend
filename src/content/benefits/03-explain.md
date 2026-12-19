---
eyebrow: Query plans
order: 3
title: See what your queries do
points:
  - SQLite, PostgreSQL, MySQL and MongoDB
  - Each step with its cost and rows
  - Drawn as a tree you can read
image: ../../assets/screenshots/home/explain-plan.png
alt: An explain plan for a query joining orders, order items and products with a filter, drawn as a tree of plan steps with their costs and row counts.
proof:
  - crates/dh-core/src/db/explain/
  - src/shared/components/plan-view/plan-view.tsx
---
Open the plan for a query on SQLite, PostgreSQL, MySQL or MongoDB and see where the time goes.
