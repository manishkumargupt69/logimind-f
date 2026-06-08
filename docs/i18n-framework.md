# Angular 19 i18n Framework (Signals + IndexedDB)

This project now has a standalone multilingual framework under `src/app/core/i18n` that runs in parallel with the existing `uiLabel` pipe implementation.

## What Is Included

- `default-language.ts`
- `deep-merge-language.util.ts`
- `indexeddb-language.service.ts`
- `language.store.ts`
- `translation.service.ts`
- `translate.directive.ts`
- `placeholder.directive.ts`
- `tooltip.directive.ts`
- `title.directive.ts`
- `notification.service.ts`

## Runtime Flow

### App Startup

1. `TranslationService.initializeLanguage()` runs from app initializer.
2. Active language is loaded from IndexedDB.
3. Data is merged with `DEFAULT_LANGUAGE`.
4. `LanguageStore` signal updates before the app renders.

### Login Success

1. Backend language dictionary is read from login response (`uiLabels`).
2. Dictionary is merged with `DEFAULT_LANGUAGE`.
3. Merged dictionary is persisted in IndexedDB.
4. `LanguageStore` updates and UI reacts immediately.

### Language Switch

1. If language exists in IndexedDB, it is loaded from cache.
2. If not, backend dictionary is merged and stored.
3. Store updates automatically refresh directives.

## TypeScript Usage

```ts
import { inject } from '@angular/core';
import { TranslationService } from '@/core/i18n/translation.service';
import { NotificationService } from '@/core/i18n/notification.service';

export class ExampleComponent {
  private t = inject(TranslationService);
  private notify = inject(NotificationService);

  saveButton = this.t.button('save');
  customerName = this.t.label('customerName');

  loadingMessage = this.t.translate(
    'dialogs.loadingTab',
    undefined,
    { tabName: 'Customer' }
  );

  onSuccess(): void {
    this.notify.success('common.userCreatedSuccessfully');
  }
}
```

## HTML Usage

Import directives in a standalone component `imports` array.

```html
<h2 [appTranslate]="'tabs.details'"></h2>

<input
  pInputText
  [appPlaceholder]="'placeholder.enterName'"
/>

<button
  pButton
  [appTranslate]="'buttons.save'"
  [appTooltipTranslate]="'tooltips.refresh'"
></button>

<span
  [appTitleTranslate]="'dialogs.confirmDelete'"
  [appTranslate]="'common.info'"
></span>
```

## Enterprise Practices

- Add every new key in `DEFAULT_LANGUAGE` first.
- Keep backend dictionary shape aligned with required root keys.
- Always merge backend payload with `DEFAULT_LANGUAGE`.
- Avoid direct dictionary reads in components; use `TranslationService`.
- Prefer directives for template text/placeholder/tooltip/title.
- Use `NotificationService` to keep toast messages localization-safe.
- Keep language payloads in IndexedDB only.
