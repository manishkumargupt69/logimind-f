const secretKey = 'Innolabs';

export const environment = {
  production: false,
  baseUrls: {
    api: 'http://dev.loginetra.com/api/',
    // api: 'http://192.168.1.38:5012/',
    ai:  'http://34.100.253.156:8000/',
  },
  secretKey,
} as const;

export type BaseUrlKey = keyof typeof environment.baseUrls;