import { CONFIG } from 'src/shared/config';

export type RegisterRtPayload = {
  nama_rt: string; no_telepon: string; alamat_rt: string; nomor_rt: string; nomor_rw: string;
  provinsi: string; kecamatan: string; kabupaten: string; desa: string;
  pin: string; konfirmasi_pin: string; password: string; konfirmasi_password: string;
};

export async function registerRt(payload: RegisterRtPayload) {
  const response = await fetch(`${CONFIG.reportServerUrl.replace(/\/$/, '')}/api/rt-register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => null) as { message?: string; data?: { signInPath: string } } | null;
  if (!response.ok || !body?.data) throw new Error(body?.message || 'Registrasi gagal diproses.');
  return body.data;
}
