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
| [mobile-v2/](mobile-v2/) | Spec 12 (mobile layout, sheets, logo, favicon, slow loading). Replaces the mobile mockups where they differ |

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
- Mobile (below 640px) was replaced in spec 12, see "Mobile, version 2" below. It keeps the compact list, the desktop pager and no way to change the sort.
- The headcount bar (desktop) always shows the whole organisation.
- The search shortcut reads `Ctrl K` on devices that are not Apple's.
- The add button and row click open the detail card and the form (spec 10).

## Detail card and forms (spec 10)
- The open card or form is in the URL: `employee=<id>` and `form=add|edit`, next to the list's own parameters.
- The card is beside the table above 1024px, under it from 640 to 1024px, and a bottom sheet below 640px. The form takes the card's place, and on a phone it is a full-height sheet with a sticky Save bar.
- The card has no email, code, hire date or employment type: they are in the edit form.
- Its notch button is an X named "Close" (spec 12, decision 4), and there is no Close button at the bottom. Edit and Delete show a pencil and a trash icon with their text.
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
- Detail card: the notch button is an X that closes the card (spec 12, decision 4; it was a pencil in spec 10, decision 15). The Edit button opens the edit form.
- Pay bands drill-down card ↗ opens People filtered to that job title and country.
- Pay bands outliers card ↗ opens People filtered to that job title and country, outliers only (P5).

## Mobile, version 2 (spec 12)
The images in `mobile-v2/` are the reference. Below 640px:
- **Header:** one row with the "acme pay" logo pill (a link to People) and 44px circles for search, Export and add (+). Export and add are on People only. The People / Pay bands nav pill is on its own full-width row. The same header, with search only, is on Pay bands and Status.
- **People:** "People" with "N people · M countries" at its right (whole organisation, from the API; a skeleton while loading). No headcount bar, no "Pay bands ↗" link and no notched panel. Then a full-width search box and one scrolling row of filter pills with a fade at the right edge. A pill with a selection is ink with a lime count.
- **Filter menu:** a white panel under the pill row, 16px from each edge whatever pill opened it.
- **Notch on the phone sheets:** the detail sheet and the Pay bands sheet keep the corner notch, with the lime X in it, 2px from the top and right of the screen.
- **Pay bands list:** the country card has Median large and tiles for minimum, maximum, average, people and total payroll. A legend row (middle 50%, median) is above the roles.
- **Pay bands sheet:** median large, a 2×2 grid (minimum, maximum, 25th and 75th percentile), the plot with a legend, one lime "Show N people ↗" button (the only ↗), then the outliers as a plain section with five rows and "See all N outliers in People" (outliers only). The bottom Close is gone.
- **Plot axis:** it does not start at 0, on any width. It covers the group's minimum to maximum in four even steps on tidy numbers (for example 6, 14, 22, 30, 38 lakh).
- **Outlier rows (all widths):** dot, avatar, name and gap to the median on the left, salary and pill stacked on the right. The salary never wraps and the name truncates first.

## Slow loading (spec 12)
Nothing technical is shown. The skeleton rows show as usual, and after 3 seconds one quiet line, "Still loading, one moment…", is added under the search box (People) or the title (Pay bands). The app also calls the health check once when it opens, so the servers start waking early.

## Logo and favicon (spec 12)
The logo pill is a link to People with a light grey fill on hover and a 2px ink ring on keyboard focus. The favicon and app icons are a lime circle with an ink "a" (drawn as shapes, so no font is needed).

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
