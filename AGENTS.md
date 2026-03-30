# AGENTS.md

## Project Overview

TMS Frontend is an Angular 19 single-page application for transport and logistics workflows including booking, operations, procurement, master data, and tracking.

Primary UI stack:
- Angular 19
- PrimeNG 19 with Aura preset overrides
- Ultima theme layer built on PrimeNG
- AG Grid 34
- Reactive Forms
- Dynamic JSON-driven forms
- RxJS 7
- Tailwind utility support where already present

## Core Principles

- Preserve existing business behavior unless the task explicitly requires changing it.
- Prefer small, feature-local changes over broad refactors.
- Keep code strongly typed. Avoid adding new `any` unless unavoidable.
- Match the existing structure and naming in the area you are editing.
- Reuse shared infrastructure before creating new helpers, wrappers, or components.
- Optimize for maintainability in complex business forms, permissions, and data tables.

## Workspace Structure

Important directories:
- `src/app/pages` - business feature areas
- `src/app/shared` - reusable components, directives, pipes, services, dynamic form engine
- `src/app/core` - newer shared facades and API abstractions
- `src/app/layout` - shell, layout services, app-level utilities
- `src/environment` - environment configuration
- `docs` - architecture and project documentation

Important files:
- `src/app.routes.ts` - root route composition
- `src/app.config.ts` - app providers, PrimeNG theme, router, interceptor wiring
- `src/app/apiEndPoint.ts` - endpoint constants
- `src/app/importPrimeNg.ts` - shared PrimeNG module aggregation used in existing code
- `src/app/shared/dynamic-form/dynamic-form.component.ts` - dynamic JSON form engine
- `tsconfig.json` - strict TypeScript configuration and `@/*` path alias

## Technical Baseline

- Use Angular 19 patterns.
- Strict TypeScript is enabled; keep code compatible with strict mode.
- Prefer standalone components when adding new UI unless the surrounding area clearly uses a different pattern.
- Use the `@/*` alias for app imports when it improves clarity.
- Prefer `inject()` in new Angular services/components where it fits the existing file style.
- Use `environment.baseUrls` and centralized endpoint constants instead of hardcoding API URLs.
- Prefer `ApiClientService` for new service work when possible.

## Angular Guidance

- Keep presentation logic in components and API/business orchestration in services or facades.
- Do not place heavy transformation logic directly in templates.
- Prefer `ChangeDetectionStrategy.OnPush` for new presentational components where practical.
- Keep route definitions lazy and feature-oriented.
- Use route `data` for breadcrumb/metadata when extending navigation.
- Respect existing guards and permission flow before exposing new screens or actions.
- The project follows a multilingual approach. Some pages already implement localization, and new components/screens should follow the same pattern from the design and implementation stage rather than hardcoding visible text.
- For new UI work, keep labels, headings, button text, table text, empty states, helper text, and validation/user-facing messages ready for localization.

## PrimeNG Guidance

- PrimeNG is the default UI library for forms, dialogs, notifications, tables, and overlays.
- Preserve the theme and density conventions defined in [`src/app.config.ts`](D:\Projects\Tms-frontend\src\app.config.ts).
- The application uses the Ultima theme system on top of PrimeNG, so visual styling must stay compatible with that theme layer.
- Reuse existing shared PrimeNG imports from [`src/app/importPrimeNg.ts`](D:\Projects\Tms-frontend\src\app\importPrimeNg.ts) when editing code that already depends on that pattern.
- For new standalone components, prefer importing only the PrimeNG modules actually used unless consistency with the surrounding feature requires the shared aggregate import.
- Keep form sizing, spacing, and validation messaging visually consistent with the current PrimeNG setup.
- Use PrimeNG dialogs, confirm flows, toast/message services, and inputs before introducing custom alternatives.
- Do not hardcode fonts, background colors, table header colors, or similar theme-driven visual tokens in feature code when those values are already controlled by the selected theme configuration.
- Manual tables should inherit heading, font, and background appearance from the active theme configuration unless there is a clear business requirement for an exception.
- Assume table header color is user-selectable through theme configuration, so avoid adding manual header color overrides.

## AG Grid Guidance

- Use AG Grid for data-dense, interactive tables with sorting, filtering, pagination, selection, or export-heavy workflows.
- Keep column definitions typed with AG Grid types such as `ColDef` and `GridOptions`.
- Define grid configuration close to the feature that owns the data.
- Avoid embedding complex business rules inline in cell renderers; move reusable logic into helpers or dedicated renderer components.
- Keep row actions permission-aware.
- Prefer server-backed pagination/filtering when the screen already follows that pattern.
- Do not duplicate table state logic if an existing facade/service already manages payloads and responses.

## Forms Guidance

- Treat forms as a primary product surface in this project; design them for high-volume operations, clarity, and low input error.
- Choose the form approach intentionally:
  - use normal reactive forms for stable, screen-specific workflows
  - use the dynamic form system for master/config-driven workflows
- Keep one clear source of truth for form state. Avoid mixing unrelated local variables, loose objects, and form controls for the same values.
- Define form controls, defaults, validators, disabled/read-only state, and submit mapping explicitly in the component/service layer.
- Keep create, edit, and view behavior aligned so users see the same field structure unless the business flow truly requires a different UI.
- Prefer progressive disclosure for large workflows: group fields into sections, steps, accordions, or tabs only when it reduces user confusion.
- Preserve existing business validations, derived fields, autofill rules, and inter-field dependencies when changing forms.
- Show validation at the correct level:
  - field-level errors next to the control
  - section/group errors near the affected group
  - submit-blocking issues clearly before final action
- Mark forms touched on submit when validation fails so the user can immediately see what needs attention.
- Keep computed or system-generated values read-only and clearly distinguish them from editable inputs without breaking theme consistency.
- Use PrimeNG controls as the default input system and keep sizing/density consistent with the app theme configuration.
- Do not hardcode theme-owned visual styling in forms, especially for fonts, backgrounds, section headers, table headers, and control colors.
- Use sticky action areas for long forms so primary actions remain available during scrolling.
- Keep labels, placeholders, and messages business-friendly and specific; avoid vague labels such as `Name`, `Type`, or `Value` when a domain-specific label is possible.
- For dropdowns and searchable inputs, support typeahead and server-backed loading when the option list is large or already follows that pattern in the feature.
- For nested lists inside forms, use structured `FormArray` or the existing dynamic tabular pattern instead of manually mutating loose arrays.
- Before completing form work, verify:
  - required markers and validation behavior
  - edit/view/read-only behavior
  - dependent field updates
  - option loading and patching
  - submit payload accuracy
  - theme consistency
  - mobile/desktop usability

### General

- Prefer Reactive Forms for all new forms.
- Keep form creation, defaults, patching, enable/disable state, and submit mapping explicit.
- Centralize validators and cross-field rules when they are reused or non-trivial.
- Avoid template-driven forms for new development unless the feature already depends on them.

### Standard Reactive Forms

- Use standard reactive forms for stable, screen-specific workflows where the UI shape is unlikely to be backend-driven.
- Build strongly typed form models where feasible.
- Keep submit payload mapping separate from view-only formatting.
- Avoid sprawling component classes by extracting data loading and payload translation into services/facades.

### Form Design Guidance

- Follow the existing project form patterns seen in booking forms and other operational/master forms before inventing a new layout style.
- Prefer a card-based container with a clear content area and sticky action footer for save, submit, cancel, reset, previous, and next actions where applicable.
- Group fields into logical sections such as basic info, addresses, goods, charges, documents, and review instead of presenting one long uninterrupted form.
- Use multi-step or tabbed form flows only when the data set is large, the workflow is sequential, or the business process already uses step-wise progression, as in the booking form.
- For smaller master forms, keep a single-screen grid layout similar to transport-route and other standard forms.
- Use consistent field wrappers such as `form-grid`, `form-field`, and `form-section` patterns already present in the repo. Stay aligned with the local feature’s existing structure.
- Keep labels above controls, show required markers consistently, and place validation messages directly below the relevant control.
- Use full-width PrimeNG controls inside the grid unless a compact side-by-side layout clearly improves usability.
- Prefer 2-column to 4-column desktop layouts depending on field density, and collapse cleanly on smaller screens.
- Keep related derived or auto-filled fields read-only and visually consistent with the rest of the form rather than styling them as custom disabled widgets.
- Use placeholders as supportive hints, not as the only source of meaning. Labels must remain explicit.
- Use clear section headings for arrays, subforms, summary blocks, and review areas.
- For create/edit/view flows, keep one shared form structure where practical and toggle behavior with mode/read-only state instead of building separate templates.
- Summary/review sections should present readable grouped data and table previews before final submit when the workflow is multi-step.
- For nested collections such as articles, charges, instructions, invoices, or via points, use structured subforms or FormArrays with explicit add/edit/remove flows instead of ad hoc loose objects.
- Use sticky action bars for long forms so primary actions remain accessible without excessive scrolling.
- Keep action placement predictable:
  - left side for cancel/reset/back-type actions when used
  - right side for primary save/submit/next actions
- Prefer project-standard validation behavior:
  - mark controls touched on submit
  - show inline field errors near the field
  - show cross-field validation close to the affected group or section
- For read-only/view mode, disable editing cleanly but preserve the same spacing, typography, and theme-driven styling.
- Do not manually set theme-owned colors for form headers, table headers, backgrounds, or typography in new forms.
- Avoid excessive inline styles in new implementations. Prefer component SCSS and existing utility/layout classes unless a very local one-off is unavoidable.
- If a normal reactive form becomes heavily metadata-driven, highly conditional, or reused across many masters, evaluate whether it should move into the shared dynamic-form system instead of growing a second custom engine.

### Dynamic JSON-Based Forms

- Reuse the shared dynamic form engine in [`src/app/shared/dynamic-form/dynamic-form.component.ts`](D:\Projects\Tms-frontend\src\app\shared\dynamic-form\dynamic-form.component.ts) instead of creating a parallel dynamic form system.
- Use the master field configuration flow for config-driven form creation. New dynamic forms should be defined through the existing master field config pattern and loaded via `MasterFieldConfigService` instead of hardcoding field definitions inside feature components.
- Check the existing `MasterFieldConfigService` usage in feature screens before adding new dynamic form schemas so the new config matches current master/form conventions.
- Extend the schema/config shape carefully and in a backward-compatible way.
- Prefer configuration-driven behavior over one-off hardcoded conditions when the use case is truly reusable.
- If a rule is highly domain-specific and unlikely to be reused, keep it isolated and document why it belongs in the dynamic form layer.
- When adding dynamic options, dependent dropdowns, linked fields, or tabular form behavior, preserve existing option-loading and patching conventions.
- Be careful with subscriptions, polling, and auto-fill logic in the dynamic form engine; avoid introducing memory leaks or cross-feature regressions.
- When changing shared dynamic form behavior, verify impact on create, edit, view-only, tabular, dependent field, and validation scenarios.

### Master Field Config Guidance

- Treat master field config as the source of truth for dynamic master form structure wherever that pattern already exists.
- Create new dynamic master forms by adding or extending field configuration entries rather than duplicating form markup in multiple places.
- Keep field config names, keys, tab keys, and master identifiers aligned with the corresponding backend/API configuration.
- Use stable field names because dynamic option loading, linked fields, validation, patching, tabular forms, and submit mapping depend on those keys.
- Prefer schema-driven properties for:
  - label
  - field type
  - required state
  - default value
  - visibility
  - read-only/view-only behavior
  - option source
  - dependent dropdown mapping
  - linked field population
  - tabular column definitions
  - template/autofill behavior
- Keep dynamic config backward-compatible. If adding a new config property, make sure existing forms continue to render without needing mass updates.
- For select, multi-select, and dependent dropdowns, define `optionLabel`, `optionValue`, endpoint, payload, and parent-child mapping consistently with existing config shape.
- Reuse existing config conventions for tabular sections instead of inventing a second schema format for nested rows.
- Put domain-specific exceptions behind explicit master checks only when they cannot be represented safely in reusable configuration.
- When a requirement is generic and repeatable, prefer enhancing the config schema and renderer once instead of adding repeated hardcoded conditions across masters.
- Validate any new master field config against all relevant modes:
  - add
  - edit
  - view-only
  - dependent dropdown load
  - linked field patching
  - tabular row add/edit
  - submit payload generation

## API and Service Guidance

- Prefer feature services for domain APIs and shared services only for truly cross-cutting concerns.
- Keep endpoint strings centralized.
- Use typed request/response interfaces close to the consuming feature or in shared types when reused.
- Avoid scattering direct `HttpClient` calls across components.
- Keep interceptors responsible for transport concerns, not feature-specific business decisions.
- Do not hardcode auth, company, branch, or role headers in feature code; rely on the interceptor stack.

## State and Data Flow

- Prefer unidirectional data flow: service/facade loads data, component binds state, template renders.
- Use RxJS operators for async composition instead of nested subscriptions where possible.
- Preserve existing caching/sharing behavior such as `shareReplay` where already used for expensive requests.
- Keep permission decisions centralized through existing permission/role services and facades.

## Styling and UX

- Follow the existing PrimeNG + Ultima + Aura visual system.
- Prefer local component styles or existing utility classes over global overrides unless the change is truly app-wide.
- Do not introduce inconsistent spacing, button styles, or input density.
- Do not manually style theme-owned concerns such as font family, table heading appearance, table header color, or background color unless the requirement explicitly calls for a non-theme override.
- Maintain accessibility basics: labels, disabled states, keyboard-friendly actions, and validation feedback.
- While designing new components, consider text expansion/contraction for multilingual UI so layouts remain stable across languages.

## File and Naming Conventions

- Place new feature code under the relevant domain in `src/app/pages`.
- Place reusable UI or helpers in `src/app/shared` only after confirming they are cross-feature.
- Keep filenames and class names aligned with existing Angular naming:
  - `*.component.ts`
  - `*.service.ts`
  - `*.routes.ts` or `*.route.ts` following the local feature pattern
  - `*.facade.ts`
  - `*.spec.ts`
- Prefer descriptive names tied to the business domain over generic names like `data`, `item`, or `helper`.

## Testing and Verification

- For logic-heavy changes, add or update unit tests when the surrounding area has test coverage or the change is risky.
- At minimum, verify:
  - build compatibility
  - form validation behavior
  - permission-based visibility
  - grid interactions affected by the change
  - dynamic form rendering/patching for shared engine updates
- Useful commands:
  - `npm start`
  - `npm run build`
  - `npm test`
  - `npm run format`

## Do Not

- Do not create another form framework alongside the existing reactive and dynamic-form systems.
- Do not bypass shared permission handling.
- Do not hardcode backend URLs in components.
- Do not add new global styles for a feature-specific problem.
- Do not introduce untyped payloads and response handling when interfaces can reasonably be defined.
- Do not refactor unrelated legacy code unless it is necessary for the task.

## Preferred Approach for New Work

When implementing a new screen or enhancement:

1. Add or extend route configuration in the owning feature area.
2. Build the screen with Angular standalone components unless the local feature already uses module-based structure.
3. Use PrimeNG for forms, dialogs, buttons, notifications, and common controls.
4. Use AG Grid only when the screen needs advanced grid behavior beyond standard PrimeNG table usage.
5. Use standard reactive forms for stable screens; use the dynamic form engine only when the form must be config-driven.
6. Put API integration in a service/facade and keep components lean.
7. Respect permission, interceptor, loader, and utility messaging patterns already present in the app.

When implementing a new normal reactive form:

1. Start with a feature-local standalone component unless the surrounding feature already uses another structure.
2. Build the form model first with explicit controls, defaults, validators, and mode handling.
3. Lay out fields using the same grouped grid/card approach used across booking and master forms.
4. Use PrimeNG controls for all standard inputs, selectors, date pickers, dialogs, and actions.
5. Keep manual tables and review tables theme-driven; do not manually color table headers when the theme already controls them.
6. Add inline validation, read-only handling, and sticky actions from the beginning instead of as a later patch.
7. If the form includes repeatable rows, use FormArray or an existing reusable subform pattern rather than loose template state.

When implementing a new dynamic master form:

1. Start from the existing master field config pattern and `MasterFieldConfigService`.
2. Add or extend configuration first, then only update renderer logic if the requirement cannot be expressed by the current schema.
3. Keep config keys stable and aligned with API field names and option sources.
4. Reuse existing dynamic option, dependent field, linked field, and tabular conventions.
5. Test the config in add, edit, and view-only flows before considering the work complete.

## Notes for AI/Coding Assistants

- Read the surrounding feature before editing shared infrastructure.
- If touching `dynamic-form.component.ts`, assume the change can affect many masters and tabs.
- Prefer additive, low-risk changes with clear guard conditions in shared code.
- If a feature has both legacy and newer patterns, do not force a large migration inside a small task. Keep the change consistent with the local area and gently move new code toward typed services/facades and cleaner Angular 19 patterns.
