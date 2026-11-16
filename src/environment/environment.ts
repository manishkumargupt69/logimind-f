const secretKey = 'b5c721820ba59d6aca1f67b708b61452';

export const environment = {
  production: false,
  useDummyTrackingData: true,
  baseUrls: {
    // api: 'https://dev.jivonex.com/api/',
    api: 'http://192.168.1.48:5012/',
    ai: 'http://34.100.253.156:8000/',
  },
  secretKey,
} as const;

export type BaseUrlKey = keyof typeof environment.baseUrls;