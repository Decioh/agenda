export interface AppEnvironment {
  production: boolean;
  apiUrl: string;
  authMode: 'bearer' | 'cookie';
}

export const environment: AppEnvironment = {
  production: true,
  apiUrl: '/api',
  authMode: 'bearer',
};
