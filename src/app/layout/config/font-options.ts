export interface FontOption {
    label: string;
    value: string;
    category: 'System' | 'Sans-Serif';
}

export const ERP_FONT_OPTIONS: readonly FontOption[] = [
    {
        label: 'System UI',
        value: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        category: 'System'
    },
    {
        label: 'Inter',
        value: '"Inter", "Segoe UI", Roboto, Arial, sans-serif',
        category: 'Sans-Serif'
    },
    {
        label: 'Roboto',
        value: '"Roboto", "Segoe UI", Arial, sans-serif',
        category: 'Sans-Serif'
    },
    {
        label: 'Open Sans',
        value: '"Open Sans", "Segoe UI", Arial, sans-serif',
        category: 'Sans-Serif'
    },
    {
        label: 'Source Sans 3',
        value: '"Source Sans 3", "Segoe UI", Arial, sans-serif',
        category: 'Sans-Serif'
    },
    {
        label: 'IBM Plex Sans',
        value: '"IBM Plex Sans", "Segoe UI", Arial, sans-serif',
        category: 'Sans-Serif'
    }
] as const;

export const DEFAULT_ERP_FONT_FAMILY = ERP_FONT_OPTIONS[1].value;

const FONT_GOOGLE_URLS: Record<string, string> = {
    'Roboto': 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap',
    'Open Sans': 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700&display=swap',
    'Source Sans 3': 'https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap',
    'IBM Plex Sans': 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap',
};

export function ensureFontLoaded(fontFamily?: string | null): void {
    if (!fontFamily || typeof document === 'undefined') return;
    for (const [name, url] of Object.entries(FONT_GOOGLE_URLS)) {
        if (fontFamily.includes(name)) {
            const id = `dynamic-font-${name.toLowerCase().replace(/\s+/g, '-')}`;
            if (!document.getElementById(id)) {
                const link = document.createElement('link');
                link.id = id;
                link.rel = 'stylesheet';
                link.href = url;
                document.head.appendChild(link);
            }
            break;
        }
    }
}

export function normalizeFontFamily(fontFamily?: string | null): string {
    if (!fontFamily) {
        return DEFAULT_ERP_FONT_FAMILY;
    }

    return ERP_FONT_OPTIONS.some((option) => option.value === fontFamily)
        ? fontFamily
        : DEFAULT_ERP_FONT_FAMILY;
}
