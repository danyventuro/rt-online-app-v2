import { useState } from 'react';
import { useNavigate } from 'react-router';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { registerRt, type RegisterRtPayload } from './api';

const initial: RegisterRtPayload = { nama_rt: '', no_telepon: '', alamat_rt: '', nomor_rt: '', nomor_rw: '', provinsi: '', kecamatan: '', kabupaten: '', desa: '', pin: '', konfirmasi_pin: '', password: '', konfirmasi_password: '' };
const fields: Array<[keyof RegisterRtPayload, string, boolean]> = [
  ['nama_rt', 'Nama RT', false], ['no_telepon', 'Nomor Telepon / WA RT', false], ['alamat_rt', 'Alamat RT', false], ['nomor_rt', 'Nomor RT', false], ['nomor_rw', 'Nomor RW', false], ['provinsi', 'Provinsi', false], ['kecamatan', 'Kecamatan', false], ['kabupaten', 'Kabupaten / Kota', false], ['desa', 'Desa / Kelurahan', false], ['pin', 'PIN (4 digit)', true], ['konfirmasi_pin', 'Konfirmasi PIN', true], ['password', 'Password (minimal 8 karakter)', true], ['konfirmasi_password', 'Konfirmasi Password', true],
];

export default function RtRegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError('');
    if (form.pin !== form.konfirmasi_pin) { setError('PIN dan konfirmasi PIN tidak sama.'); return; }
    if (form.password !== form.konfirmasi_password) { setError('Password dan konfirmasi password tidak sama.'); return; }
    setLoading(true); try { const result = await registerRt(form); navigate(result.signInPath); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }
  return <Box sx={{ minHeight: '100dvh', py: 5, px: 2, bgcolor: 'background.neutral' }}><Box component="form" onSubmit={submit} sx={{ maxWidth: 520, mx: 'auto', p: 3, bgcolor: 'background.paper', borderRadius: 2 }}><Stack spacing={2}><Typography variant="h4">Daftar RT Baru</Typography><Typography color="text.secondary">Buat akun RT dan siapkan laporan serta WhatsApp otomatis.</Typography>{error && <Alert severity="error">{error}</Alert>}{fields.map(([name, label, secret]) => <TextField key={name} label={label} value={form[name]} required fullWidth multiline={name === 'alamat_rt'} minRows={name === 'alamat_rt' ? 2 : undefined} type={secret ? 'password' : name === 'no_telepon' ? 'tel' : 'text'} inputProps={name.includes('pin') ? { inputMode: 'numeric', maxLength: 4 } : undefined} onChange={(e) => setForm((state) => ({ ...state, [name]: name.includes('pin') || name === 'no_telepon' ? e.target.value.replace(/\D/g, '') : e.target.value }))} />)}<Button type="submit" size="large" variant="contained" disabled={loading}>{loading ? 'Menyiapkan RT…' : 'Daftar RT'}</Button></Stack></Box></Box>;
}
