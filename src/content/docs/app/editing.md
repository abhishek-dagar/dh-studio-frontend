---
title: Editing and reviewing data
description: How DH Studio stages your edits in the grid, shows each change with its old and new value, and writes nothing until you choose Apply.
sidebarLabel: Editing and review
order: 0
appVersion: 0.5.9
updated: 2026-12-18
screenshot: true
screenshotAlt: DH Studio's Review changes dialog with three staged changes to the products table. Rows 2 and 8 show their old price above the new one (29.50 to 27.00, 179.00 to 169.00), row 5 is marked for deletion in red, and the counts read +0 ~2 -1 above the Cancel and Apply 3 changes buttons.
shots:
  edit-cell: The products table in DH Studio with the price of row 2 open in the cell editor, holding 27.00, while row 8's price of 169.00 is already staged and tinted. The Review button reads Review (2).
  fill-with: A right click menu on a price cell in DH Studio's products table, with Fill with… open beside it listing NULL, Current timestamp, UUID and Increment, above Clone row, View JSON, the Copy as options and Delete row.
  delete-rows: DH Studio's products table with row 5, Braided cable 2m, crossed out on a red background, marked for deletion, next to two staged price edits. The Review button reads Review (3).
  add-row: DH Studio's products table after Add Row, with a new row at the top whose cells all show NULL, the editor open on its id cell and a bin icon at its start, above a row crossed out in red for deletion.
  bulk-edit: DH Studio's Bulk edit dialog on the Selection (3) tab, with Accessories typed as the value, a Set to NULL checkbox, and the Cancel and Set 3 cells buttons.
---

## Edits are staged first

When you change data in a table's grid, nothing is written to the database straight away. Each change is staged: it waits in the grid, highlighted, until you review it and choose **Apply**. You can make as many changes as you like, check them all in one place, and drop any you didn't mean.

Staged changes stay with their rows while you move between pages, and the table's tab shows a dot while anything is waiting.

## Make a change

Every change below is staged. Edited cells are tinted, and the **Review** button counts what's waiting, for example **Review (3)**.

### Edit a cell

Double click the cell, or select it and press Enter. Type the new value and press Enter. Press Escape to stop editing without keeping what you typed. A true or false cell flips with a double click.

{screenshot:edit-cell}

### Fill cells with a value

Select the cells, right click one, and choose **Fill with…**. Pick **NULL**, the **Current timestamp**, a **UUID**, or **Increment** to fill them all at once. The same menu has **Edit cell** if you'd rather not double click.

{screenshot:fill-with}

### Delete rows

Select a cell in each row you want gone and choose **Delete Row(s)** in the toolbar, or right click a row and choose **Delete row**. The rows stay on screen, crossed out in red, until you apply.

{screenshot:delete-rows}

### Add a row

Choose **Add Row** in the toolbar. A new row appears at the top with every cell set to NULL and the editor open on its first cell, ready for you to type. The bin icon at the start of the row removes it again. To start from an existing row instead, right click it and choose **Clone row**. The copy leaves its primary key empty, so the database gives it a fresh one.

{screenshot:add-row}

### Change many cells at once

Select the cells, choose **Bulk Edit**, type the value on the **Selection** tab (or tick **Set to NULL**), and choose **Set 3 cells** (the number matches your selection). The new values are staged like any other edit.

{screenshot:bulk-edit}

The **Condition** tab works differently: it writes straight to the database, with no review. It updates every row in the table that matches the conditions you set. It needs at least one condition, and **Update** only unlocks after you choose **Preview** to see how many rows match. Use it when you mean it.

## Review your changes

Choose **Review** to open the **Review changes** window. It lists every staged change, one line per row:

- An edited row shows each changed column with the old value on a red line (**−**) and the new value on a green line (**+**) below it.
- A deleted row shows its values on one red line.
- A new row shows its values on one green line.

The counts at the top tell you how many rows you're adding (**+**), changing (**~**) and deleting (**−**).

{screenshot}

Every row has a checkbox. Uncheck anything you don't want, or use **Select all** to start again. Anything you uncheck isn't written, and it is cleared from the grid along with the rest once Apply finishes, so leave it out only if you're done with it.

## Apply or discard

- **Apply:** choose **Apply 3 changes** (the number matches what's checked). DH Studio writes the changes and updates the grid in place.
- **Close without writing:** choose **Cancel**. Your changes stay staged, so you can keep editing and review again later.
- **Discard everything:** choose **Undo** in the toolbar. It drops every staged change on that table at once, and nothing is written.

If you've already checked your changes, the arrow next to **Review** has **Apply**, which writes everything without opening the review window.

## See the exact statements first

The arrow next to **Review** also has **Copy to SQL**. It opens the statements your changes would run in a SQL editor, so you can read them, edit them, or keep them for later before anything runs. On MongoDB, **Copy to NoSQL** does the same, opening the commands in a query tab.

## When something fails

Changes to rows are sent one by one, not as a single transaction. If one fails, DH Studio shows an **Operation failed** notice with the database's message and keeps your changes staged. Any that went through before the failure are already written, though. Choose **Undo**, then **Refresh**, to see what the table holds now, and redo only what's missing.

## Protected connections

On a connection marked read only, the editing buttons are turned off and say **Read only connection: writes are refused**. On a connection marked Production, or one with **Confirm before writes** turned on, using **Apply** straight from the menu asks you to confirm first. The **Review changes** window counts as that confirmation, since you've just seen every change.

## Changing a table's structure

Changes to a table's structure work the same way. Switch the view at the top left of the table from **data** to **schema**, make your changes, and choose **Review** to open **Review schema changes**. Here you apply all of them or none: they run as one transaction, so if one fails, none of them land.

MySQL and MariaDB can't roll back structure changes. For them, the review window lists the exact statements that will run, in order, and stops at the first failure. Any table changed before that stays changed.
