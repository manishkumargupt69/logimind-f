const secretKey = 'b5c721820ba59d6aca1f67b708b61452';

export const environment = {
  production: false,
  useDummyTrackingData: true,
  baseUrls: {
    api: 'https://7p95z44d-5012.inc1.devtunnels.ms/',
    //api: 'http://192.168.1.43:5012/',
    ai: 'http://34.100.253.156:8000/',
  },
  secretKey,
} as const;

export type BaseUrlKey = keyof typeof environment.baseUrls;