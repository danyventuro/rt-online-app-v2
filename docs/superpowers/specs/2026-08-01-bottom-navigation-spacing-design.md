# Bottom Navigation Spacing Design

## Goal

Give every navigation item's hover and active background more breathing room from the white navigation shell, while reducing the shell's total height by approximately 3–5 px. Preserve the existing navigation width exactly.

## Considered approaches

1. Add margin directly to each navigation link and rebalance its vertical size. This is the smallest change and keeps hover, active, focus, and click behavior on the same element.
2. Render the colored state on a nested wrapper or pseudo-element. This offers finer decoration control but adds unnecessary structure and state styling.
3. Add grid gaps and shrink the container padding. This changes spacing between columns and risks altering the perceived horizontal layout.

Approach 1 is selected because it changes only item spacing and height.

## Design

- Keep `width: calc(100% - 24px)` and `maxWidth: 760` unchanged.
- Add a 2 px margin around each link, increasing the visual clearance of its hover/active surface on every side.
- Reduce link vertical padding from 5/6 px to 3/4 px at mobile/desktop breakpoints.
- Reduce link minimum height from 56/62 px to 48/54 px. Including the new margins, border, and existing shell padding, the nominal total height becomes 62/72 px instead of 66/76 px: 4 px shorter at both breakpoints.
- Preserve icon size, typography, colors, labels, routing, column widths, and interaction transitions.
- Keep the mobile link's content box at 48 px minimum height.

## Verification

- Run Prettier on the edited component.
- Run ESLint and the production build.
- Inspect active and hover states at widths below and above the 600 px breakpoint, confirming the extra inset and unchanged overall width.

## Self-review

The design contains no placeholders or contradictory requirements. Scope is limited to the shared bottom navigation component, and the target dimensions are explicit.
