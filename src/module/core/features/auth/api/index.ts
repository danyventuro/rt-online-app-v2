import type {
  TokenPair,
  MeResponse,
  ApiEnvelope,
  SignInParams,
  SignUpParams,
  SignInResponse,
  SignUpResponse,
  CompanyMembership,
  GoogleSignInParams,
  GoogleSignInResponse,
  SwitchCompanyResponse,
} from '../types';

import { CONFIG } from 'src/shared/config';
import axios, { endpoints, withoutAuthRefresh } from 'src/shared/lib/axios';
import {
  localMe,
  localSignIn,
  localCompanies,
  localSwitchCompany,
} from 'src/shared/lib/local-data';

async function unwrap<T>(promise: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  const res = await promise;
  const payload = res.data;
  if (payload.data === null || payload.data === undefined) {
    throw new Error(payload.errors || payload.message || 'Empty response');
  }
  return payload.data;
}

export function signIn(params: SignInParams) {
  if (CONFIG.useLocalData) return Promise.resolve(localSignIn());
  return unwrap<SignInResponse>(axios.post(endpoints.auth.signIn, params));
}

export function signUp(params: SignUpParams) {
  if (CONFIG.useLocalData) {
    const session = localSignIn();
    return Promise.resolve({
      message: 'Akun berhasil dibuat',
      user: session.user,
      company: session.company!,
    });
  }
  return unwrap<SignUpResponse>(axios.post(endpoints.auth.signUp, params));
}

export function signInWithGoogle(params: GoogleSignInParams) {
  if (CONFIG.useLocalData) return Promise.resolve({ ...localSignIn(), is_new_user: false });
  return unwrap<GoogleSignInResponse>(axios.post(endpoints.auth.google, params));
}

export function refreshTokens(refresh_token: string) {
  if (CONFIG.useLocalData) {
    const { access_token, refresh_token: nextRefresh, token_type, expires_in } = localSignIn();
    return Promise.resolve({ access_token, refresh_token: nextRefresh, token_type, expires_in });
  }
  return unwrap<TokenPair>(
    axios.post(endpoints.auth.refresh, { refresh_token }, withoutAuthRefresh())
  );
}

export function logout(refresh_token: string) {
  if (CONFIG.useLocalData) return Promise.resolve();
  return axios.post(endpoints.auth.logout, { refresh_token });
}

export function logoutAll() {
  if (CONFIG.useLocalData) return Promise.resolve();
  return axios.post(endpoints.auth.logoutAll);
}

export function switchCompany(company_id: string) {
  if (CONFIG.useLocalData) return Promise.resolve(localSwitchCompany(company_id));
  return unwrap<SwitchCompanyResponse>(axios.post(endpoints.auth.switchCompany, { company_id }));
}

export function getMe() {
  if (CONFIG.useLocalData) return Promise.resolve(localMe());
  return unwrap<MeResponse>(axios.get(endpoints.auth.me));
}

export function getMyCompanies() {
  if (CONFIG.useLocalData) return Promise.resolve(localCompanies());
  return unwrap<CompanyMembership[]>(axios.get(endpoints.auth.companies));
}
