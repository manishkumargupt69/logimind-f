const secretKey = 'Innolabs';

export const environment = {
  production: false,
  baseUrls: {
    api: '/api/',
    ai:  'http://34.100.253.156:8000/',
  },
  secretKey,
} as const;

export type BaseUrlKey = keyof typeof environment.baseUrls;