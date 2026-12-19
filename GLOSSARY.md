# Meal Planning

Weekly meal planning for a household — keep a free-text week plan of what to cook and buy.

## Language

**Week plan**:
The household's current meal scratch pad — a simple grid of what you intend to cook or buy this week. Not tied to calendar dates.
_Avoid_: Calendar, schedule

**This week**:
The upper active main grid on the week plan — the household's current scratch pad.
_Avoid_: Current week, active week, rank-0

**Previous week**:
The lower active main grid on the week plan — the prior This week kept on the page until archived.
_Avoid_: Last week, old plan, rank-1

**Past plans**:
Read-only history of archived main grids and custom plans.
_Avoid_: Archive list, plan history

**Archive**:
Move an active plan section into Past plans. Does not delete content. Distinct from clearing a grid.
_Avoid_: Delete, dismiss, remove

**Week plan line**:
One row in the week plan — a weekday (Saturday through Friday), a backlog entry, a weekly row (weekly lunch, weekly breakfast), or a custom plan line.
_Avoid_: Slot, cell

**Backlog line**:
A week plan line with no day label — a meal idea not yet assigned to a weekday.
_Avoid_: Queue item, todo

**Custom plan line**:
A row in the Custom plans section below the main grid. The user names it (stored field `category`, e.g. "Baking projects") and fills dish and grocery columns.
_Avoid_: Custom category, tag, label row

**Shopping list**:
The household's current buy checklist. One list for the household, shared live across devices. On a phone, this is the default home page. The list stands on its own: items can be typed, edited, checked, reordered, and removed one at a time. Identical item names are one item with a count. A trailing count such as `milk x 2` is the same item as `milk`. Adding `milk` to `milk x 2` makes `milk x 3`. Adding typed `milk x 2` adds two. Editing an item and confirming keeps the text as entered. Similar names and written quantities stay separate. Week-plan changes do not rewrite or clear it.
_Avoid_: Grocery list, cart

**Add to list**:
Copy grocery text from This week, Previous week, or Custom plans onto the shopping list, after a confirmation. Identical text already on the list raises that item's count. Past plans and dish text are not sources.
_Avoid_: Gather, sync, import
