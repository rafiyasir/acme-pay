# Design

Designed before implementation. Rules for building the UI: [design-system.md](design-system.md).

| Mockup | Implemented in |
|---|---|
| [people.html](mockups/people.html) | Specs 09, 10 |
| [pay-bands.html](mockups/pay-bands.html) | Spec 11 |
| [people-mobile.html](mockups/people-mobile.html) | Specs 09, 10 (responsive) |
| [pay-bands-mobile.html](mockups/pay-bands-mobile.html) | Spec 11 (responsive) |
| [employee-form.html](mockups/employee-form.html) | Spec 10 |
| [employee-form-mobile.html](mockups/employee-form-mobile.html) | Spec 10 (responsive) |
| [filter-menu.html](mockups/filter-menu.html) | Spec 09 |
| [states.html](mockups/states.html) | Specs 09 to 11 (every screen) |
| [command-palette.html](mockups/command-palette.html) | Stretch goal |

The mockups use a template runtime (`support.js`) that is not included, so they do not open on their own. Use them as a visual and markup reference only (see `design-system.md`). Numbers and logic inside them are illustrative: `docs/business-rules.md` is the source of truth (for example P4 includes exactly ±2%).

## Screens without a mockup
- Status page (spec 08): a developer-facing health check, left without a mockup on purpose. It uses `AppFrame`, `TopBar`, a title, one white card, `Skeleton` and `ErrorBanner`.

## Shown in mockups but not in v1
- Row checkboxes and select all (no bulk action in scope).
- Columns picker and Group by.
- "All people" view menu, and the mobile view pills (All, India engineering, Outliers): both are saved views, a nice-to-have. In v1 the country, job title and department filters do this job.
- Pay bands "Gross salary" and department dropdowns.
- The full command palette: the ⌘K pill only focuses the People search box in v1.
- Advanced filters (sliders) button: hidden; the filter pills cover v1.

## Export and ⌘K
- Export downloads a CSV of the current filtered list (spec 07b, button in spec 09).
- ⌘K (or clicking the pill) focuses the People search box. On Pay bands it goes to People first.

## Change to the mockups
- In the employee form, Department is read-only and follows the selected job title (rule E4).
- The form has no "Preview after saving" box. The API has no preview and the web app computes no net salary or position (spec 10, decision 7). The detail card shows the result after saving.

## People screen, where it differs from the mockups (spec 09)
- "Outliers only" is a checkbox at the bottom of the Pay position menu. No mockup shows a control for it.
- The Pay position menu button reads "Apply", because there are no counts per position.
- Only Name, Gross salary and vs median can be sorted. The other headers have no arrows.
- Gross and net both show the currency code (rule DP2).
- Mobile uses the same notched panel as desktop (wrapping filter pills, search box, icon-only Export), the compact list and the desktop pager. No search icon in the header, and no way to change the sort.
- The headcount bar always shows the whole organisation.
- The search shortcut reads `Ctrl K` on devices that are not Apple's.
- The add button and row click open the detail card and the form (spec 10).

## Detail card and forms (spec 10)
- The open card or form is in the URL: `employee=<id>` and `form=add|edit`, next to the list's own parameters.
- The card is beside the table above 1024px, under it from 640 to 1024px, and a bottom sheet below 640px. The form takes the card's place, and on a phone it is a full-height sheet with a sticky Save bar.
- The card has no email, code, hire date or employment type: they are in the edit form.
- The min to max bar needs a group of 5 or more (P6). A smaller group shows "Too few people for a range" with the median and the delta.
- The deduction amount shows the currency code (DP2).
- Closing a changed form asks "Discard changes?". There is no mockup for it; it uses the delete dialog's look.
- The country change (S5) empties the salary and explains it; choosing the original country restores the salary.
- Toasts and dialogs are cards with a bold title and a smaller detail line, not the pills of `states.html` section 07 (spec 10, decision 16).
- Dropdowns on the dark form are the lighter box with a chevron. Department is drawn the same way with a lock, and Job title has a full-width row.
- A group of 5 or more with one salary shows "Everyone in this group earns the same" instead of a bar.

## Pay bands screen (spec 11)
- The country figures have no mockup. They are a white "By country" table above the matrix: People, Total payroll, Minimum, Average, Median and Maximum per country, each amount with its code. A table, because an INR total is too long for a tile. On a phone they are one summary card under the country tabs.
- The matrix sits in a plain rounded panel, not a notched one: Filters, Export and the Gross salary and department dropdowns are not in v1, so the notch would have nothing in it.
- The drill-down keeps the compact amounts of the mockup on its plot axis (DP3 allows this) and shows full amounts with the currency code everywhere else, including the median, which carries its code as a small unit.
- Below 5 people a tile shows the median, a dashed band and "band needs 5" (`states.html`, section 08).
- A tile or row is selected by choosing it, and the choice is in the URL. On a wide screen the largest group is selected at first.
- On a phone a row opens a dark bottom sheet with the drill-down and the outliers, as the People detail does. The mobile mockup draws no sheet.
- The outlier names open that employee's card in People (`employee=<id>`); the ↗ buttons open People for the group, with outliers only on the outliers card.

## What the ↗ buttons do
There is no separate record page.
- Detail card: the notch button is a pencil, not ↗, and opens the edit form (spec 10, decision 15). An arrow suggests going elsewhere, and the Edit button does the same.
- Pay bands drill-down card ↗ opens People filtered to that job title and country.
- Pay bands outliers card ↗ opens People filtered to that job title and country, outliers only (P5).

## Decisions
- Amounts always in local currency with the code shown (business rule DP2).
- Pay bands matrix uses a separate scale per country column, because currencies differ.
- Outliers follow the 1.5 × IQR rule and are presented as "review", not as a verdict.
- Visual style inspired by the Crextio HR dashboard concept by Nixtio (Dribbble), with a mint and lime palette.

## What the design needs from the API
- Each employee in list and detail responses includes the median of their role and country (vs median, band bar).
- Each employee row also includes net salary and pay position (above, at, below).
- Per role and country: headcount, min, max, average, median, 25th and 75th percentile, whisker low and high, outlier count.
- Outlier list per role and country.
- Headcount per country (segmented bar).
- Filter option counts (headcount per country, title and department under the other active filters).
- Reference lists for dropdowns (job titles with their department, countries with currency).
- Validation errors with field names, so the form can show them inline; 409 for duplicate email.
