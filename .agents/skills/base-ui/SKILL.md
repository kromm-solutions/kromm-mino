---
name: base-ui
description: Build and refine Krommino interfaces with the installed Base UI primitives, shadcn components, ReUI, and the project's design tokens. Use for frontend work in Krommino, especially when composing controls, dialogs, menus, toolbars, forms, data grids, or feature pages.
---

# Base UI in Krommino

Use this skill for UI implementation in this repository. Follow the repository's `AGENTS.md`, feature boundaries, and existing design system. Base UI provides behavior and accessibility; Krommino's shadcn components provide the visual system.

Do not confuse Base UI with the separate `ui-sdk` package: `.agents/skills/ui-sdk/SKILL.md` applies only when the project or task uses `@ui-sdk/*`, not to `@base-ui/react`.

## Inspect before building

1. Read the relevant feature and route composition, then inspect `src/components/ui/`, `src/components/reui/`, and shared app-shell components for existing building blocks.
2. Reuse an installed shadcn or ReUI component before creating a new primitive or custom control.
3. For a missing primitive, follow the repository's shadcn CLI workflow. Do not add a one-off component to `src/components/ui/`; compose it inside its feature.
4. Keep the component staircase clear: primitive → shared or feature composition → page. Keep routes as composition only. Do not duplicate shell components such as `WorkspaceHeader` or add a second generic header when the feature already has its own contextual toolbar.
5. When an existing wrapper does not cover a Base UI behavior, consult the installed `@base-ui/react` documentation or type definitions before using its API.

## Compose controls

- Use the existing components from `@/components/ui` and `@/components/reui`; do not hand-roll the behavior of Base UI controls.
- Keep Base UI compound parts within their required root and group context. For example, menu group parts belong inside `Menu.Group` or `Menu.RadioGroup` as appropriate.
- Use `ToggleGroup` and `ToggleGroupItem` for a compact segmented choice when the existing control fits; use `Tabs` for tab panels or navigation between tab contents.
- Put Lucide icons in buttons on the correct side and mark them with `data-icon="inline-start"` or `data-icon="inline-end"`. This activates the button component's icon spacing rules.
- Use `InputGroup` when an input and its adornment or action make one composed control. Use `ButtonGroup` only when buttons form one cohesive control, such as a segmented choice; do not wrap unrelated toolbar actions or bulk actions just to group them visually.
- Use the existing tabs, toolbar, dropdown, dialog, and form components. Preserve their established dimensions, radius, focus, hover, disabled, and selected states; use tokens and component variants instead of arbitrary replacements.
- Keep shared component contracts intact: do not restyle `Badge`, `TabsList`, or other contracted primitives with one-off classes. When a page needs a distinct presentation, compose a feature-specific component around the existing primitives or use a feature-local presentation element.
- Use the existing ReUI `DataGrid` for data tables. Preserve its virtualized scrolling, sticky header/footer, selection, and column behavior rather than building a parallel HTML table.

## Build a feature page

1. Keep domain data, feature state, and page composition in their established feature files.
2. Extract repeated feature UI into focused feature components. Promote a component to `src/components/` only when at least two features need it and its own issue authorizes that shared change.
3. Keep the global app header, feature toolbar, page metrics, and feature content as distinct layers. Do not add a repeated app header to imitate a reference.
4. Implement only the behavior and content requested. Use a supplied reference to compare layout and states; do not infer extra controls or copy source code from the reference product.

## Verify the result

- Work on one page at a time and compare the same viewport, theme, and interaction state against the reference.
- Inspect default, hover, focus, selected, and scroll states for the changed controls, including both scroll axes when the data grid needs them.
- Check a narrow viewport when the page is responsive. Confirm sticky and virtualized regions still fit their intended container.
- Run the repository's required `pnpm factory:check` before handoff. Report which visual states were inspected and any remaining mismatch.

