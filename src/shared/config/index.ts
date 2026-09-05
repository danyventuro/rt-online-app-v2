import { paths } from 'src/routes/paths';

import packageJson from '../../../package.json';

export type ConfigValue = {
  appName: string;
  appVersion: string;
  serverUrl: string;
  assetsDir: string;
  useLocalData: boolean;
  /** Base URL untuk BE share-report (Google Sheets / WhatsApp bot). Kosong = pakai data demo lokal. */
  reportServerUrl: string;
  /** Default share token (= Google Sheet ID) dipakai saat URL tidak membawa `?token=`. */
  reportToken: string;
  auth: {
    method: 'jwt';
    skip: boolean;
    redirectPath: string;
  };
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
  };
};

export const CONFIG: ConfigValue = {
  appName: 'RT Online',
  appVersion: packageJson.version,
  serverUrl: import.meta.env.VITE_SERVER_URL ?? '',
  // Aset di public/ dilayani di bawah `base` (vite.config.ts). `||` bukan `??`:
  // .env.* mengisi VITE_ASSETS_DIR sebagai string kosong, dan itu harus tetap
  // jatuh ke BASE_URL. Base '/' -> '' persis seperti perilaku sebelumnya.
  assetsDir: import.meta.env.VITE_ASSETS_DIR || import.meta.env.BASE_URL.replace(/\/$/, ''),
  useLocalData: import.meta.env.VITE_USE_LOCAL_DATA !== 'false',
  reportServerUrl: import.meta.env.VITE_REPORT_SERVER_URL ?? '',
  reportToken: import.meta.env.VITE_REPORT_TOKEN ?? '',
  auth: {
    method: 'jwt',
    skip: false,
    redirectPath: paths.dashboard.root,
  },
  firebase: {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  },
};
