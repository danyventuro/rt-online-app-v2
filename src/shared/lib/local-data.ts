import type {
  User,
  UserListParams,
  CreateUserPayload,
  UpdateUserPayload,
} from 'src/module/core/features/users/types';
import type {
  Role,
  RoleListParams,
  CreateRolePayload,
  UpdateRolePayload,
} from 'src/module/core/features/roles/types';
import type {
  Company,
  CompanyListParams,
  CreateCompanyPayload,
  UpdateCompanyPayload,
} from 'src/module/core/features/companies/types';
import type {
  TranslationOverride,
  CreateTranslationOverridePayload,
  UpdateTranslationOverridePayload,
} from 'src/module/core/features/translation-override/types';
import type {
  Branch,
  BranchListParams,
  CreateBranchPayload,
  UpdateBranchPayload,
  BranchListByCompaniesParams,
} from 'src/module/core/features/branches/types';
import type {
  TokenPair,
  MeResponse,
  SignInResponse,
  User as AuthUser,
  CompanyMembership,
  SwitchCompanyResponse,
} from 'src/module/core/features/auth/types';

type PageMeta = { page: number; limit: number; total: number; total_pages: number };
type LocalDatabase = {
  companies: Company[];
  branches: Branch[];
  roles: Role[];
  users: User[];
  userRoleIds: Record<string, string>;
  translations: TranslationOverride[];
};

const STORAGE_KEY = 'rtonline.local_data.v1';
const ACTIVE_COMPANY_KEY = 'rtonline.active_company_id';
const CLIENT_ID = 'client-rtonline';
const now = '2026-07-23T08:00:00.000Z';
const permissions = {
  companies: 'admin',
  branches: 'admin',
  roles: 'admin',
  'user-management': 'admin',
  translation_overrides: 'admin',
  'audit-log': 'admin',
} as const;

const initialDatabase: LocalDatabase = {
  companies: [
    {
      id: 'company-utama',
      parent_id: null,
      name: 'PT Venturo Pro Indonesia',
      type: 'holding',
      logo_url: null,
      owner_id: 'user-admin',
      owner_name: 'Andi Pratama',
      sort: 1,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'company-niaga',
      parent_id: 'company-utama',
      name: 'PT Venturo Niaga Nusantara',
      type: 'subsidiary',
      logo_url: null,
      owner_id: 'user-admin',
      owner_name: 'Andi Pratama',
      sort: 2,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'company-digital',
      parent_id: 'company-utama',
      name: 'PT Venturo Digital Solusi',
      type: 'subsidiary',
      logo_url: null,
      owner_id: 'user-admin',
      owner_name: 'Andi Pratama',
      sort: 3,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
  ],
  branches: [
    {
      id: 'branch-jkt',
      company_id: 'company-utama',
      code: 'JKT',
      name: 'Kantor Pusat Jakarta',
      logo_url: null,
      sort: 1,
      is_default: true,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'branch-sby',
      company_id: 'company-utama',
      code: 'SBY',
      name: 'Cabang Surabaya',
      logo_url: null,
      sort: 2,
      is_default: false,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'branch-mlg',
      company_id: 'company-niaga',
      code: 'MLG',
      name: 'Cabang Malang',
      logo_url: null,
      sort: 1,
      is_default: true,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'branch-bdg',
      company_id: 'company-digital',
      code: 'BDG',
      name: 'Cabang Bandung',
      logo_url: null,
      sort: 1,
      is_default: true,
      is_active: true,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
  ],
  roles: [
    {
      id: 'role-admin',
      code: 'ADMIN',
      name: 'Administrator',
      description: 'Akses penuh pengelolaan sistem',
      permissions: { ...permissions },
      is_system: true,
      is_active: true,
      company_id: null,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'role-finance',
      code: 'FINANCE',
      name: 'Finance Manager',
      description: 'Mengelola operasional dan laporan keuangan',
      permissions: { branches: 'viewer', 'user-management': 'viewer', 'audit-log': 'viewer' },
      is_system: false,
      is_active: true,
      company_id: 'company-utama',
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'role-operator',
      code: 'OPERATOR',
      name: 'Operator Cabang',
      description: 'Mengelola kegiatan operasional cabang',
      permissions: { branches: 'viewer' },
      is_system: false,
      is_active: true,
      company_id: 'company-utama',
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'role-auditor',
      code: 'AUDITOR',
      name: 'Auditor',
      description: 'Melihat data dan riwayat aktivitas',
      permissions: {
        companies: 'viewer',
        branches: 'viewer',
        roles: 'viewer',
        'user-management': 'viewer',
        'audit-log': 'viewer',
      },
      is_system: false,
      is_active: true,
      company_id: null,
      created_by: 'user-admin',
      created_at: now,
      updated_at: now,
    },
  ],
  users: [],
  userRoleIds: {
    'user-admin': 'role-admin',
    'user-sari': 'role-finance',
    'user-budi': 'role-operator',
    'user-rina': 'role-auditor',
  },
  translations: [
    {
      id: 'translation-1',
      client_id: CLIENT_ID,
      translation_key: 'common:actions.save',
      value: 'Simpan',
      notes: 'Label aksi utama',
      created_at: now,
      created_by: 'user-admin',
      updated_at: now,
      updated_by: 'user-admin',
    },
    {
      id: 'translation-2',
      client_id: CLIENT_ID,
      translation_key: 'navigation:home',
      value: 'Beranda',
      notes: 'Navigasi utama',
      created_at: now,
      created_by: 'user-admin',
      updated_at: now,
      updated_by: 'user-admin',
    },
  ],
};

function companyInfo(db: LocalDatabase, ids: string[], owner = false) {
  return ids.map((companyId) => {
    const company = db.companies.find((item) => item.id === companyId)!;
    return { company_id: companyId, company_name: company.name, is_owner: owner };
  });
}

function branchInfo(db: LocalDatabase, ids: string[]) {
  return ids.map((branchId) => {
    const branch = db.branches.find((item) => item.id === branchId)!;
    return {
      branch_id: branchId,
      branch_code: branch.code,
      branch_name: branch.name,
      company_id: branch.company_id,
    };
  });
}

function seedUsers(db: LocalDatabase): User[] {
  return [
    [
      'user-admin',
      'admin@venturo.id',
      'admin',
      'Andi Pratama',
      '081234567801',
      'Administrator',
      ['company-utama', 'company-niaga', 'company-digital'],
      ['branch-jkt', 'branch-sby', 'branch-mlg', 'branch-bdg'],
    ],
    [
      'user-sari',
      'sari@venturo.id',
      'sari.finance',
      'Sari Wulandari',
      '081234567802',
      'Finance Manager',
      ['company-utama'],
      ['branch-jkt', 'branch-sby'],
    ],
    [
      'user-budi',
      'budi@venturo.id',
      'budi.operator',
      'Budi Santoso',
      '081234567803',
      'Operator Cabang',
      ['company-niaga'],
      ['branch-mlg'],
    ],
    [
      'user-rina',
      'rina@venturo.id',
      'rina.audit',
      'Rina Maharani',
      '081234567804',
      'Auditor',
      ['company-utama', 'company-digital'],
      ['branch-jkt', 'branch-bdg'],
    ],
  ].map((item) => ({
    id: item[0] as string,
    email: item[1] as string,
    username: item[2] as string,
    full_name: item[3] as string,
    phone: item[4] as string,
    avatar_url: null,
    is_active: true,
    is_email_verified: true,
    role_name: item[5] as string,
    companies: companyInfo(db, item[6] as string[], item[0] === 'user-admin'),
    branches: branchInfo(db, item[7] as string[]),
    last_login_at: now,
    created_at: now,
    updated_at: now,
  }));
}

function read(): LocalDatabase {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as LocalDatabase;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  const db = structuredClone(initialDatabase);
  db.users = seedUsers(db);
  write(db);
  return db;
}

function write(db: LocalDatabase) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}
function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
function activeCompanyId(db: LocalDatabase) {
  return localStorage.getItem(ACTIVE_COMPANY_KEY) ?? db.companies[0].id;
}
function paginate<T>(items: T[], page = 1, limit = 25): { data: T[]; meta: PageMeta } {
  const total = items.length;
  return {
    data: items.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)) },
  };
}
function contains(value: string | null | undefined, search?: string) {
  return !search || (value ?? '').toLowerCase().includes(search.toLowerCase());
}
function tokens(): TokenPair {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 86400 * 30 }))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return {
    access_token: `local.${payload}.session`,
    refresh_token: `local-refresh-${Date.now()}`,
    token_type: 'Bearer',
    expires_in: 2592000,
  };
}
function permissionKeys(role: Role | undefined): string[] {
  const actions: Record<string, string[]> = {
    viewer: ['read'],
    editor: ['read', 'create', 'update', 'delete'],
    admin: ['read', 'create', 'update', 'delete', 'export', 'import', 'restore'],
  };
  return Object.entries(role?.permissions ?? {}).flatMap(([resource, level]) =>
    actions[level].map((action) => `${resource}:${action}`)
  );
}

export function localSignIn(): SignInResponse {
  const db = read();
  const user = db.users[0];
  const company = db.companies.find((item) => item.id === activeCompanyId(db)) ?? db.companies[0];
  return {
    ...tokens(),
    user: user as AuthUser,
    company: { id: company.id, name: company.name },
    client: { id: CLIENT_ID, slug: 'venturo', name: 'Venturo' },
    roles: ['ADMIN'],
    permissions: permissionKeys(db.roles[0]),
  };
}
export function localMe(): MeResponse {
  const value = localSignIn();
  return {
    user: value.user,
    company: value.company,
    client: value.client,
    roles: value.roles,
    permissions: value.permissions,
    is_super_admin: true,
  };
}
export function localCompanies(): CompanyMembership[] {
  return read().companies.map((item, index) => ({
    id: item.id,
    name: item.name,
    type: item.type,
    logo_url: item.logo_url,
    parent_id: item.parent_id,
    is_primary: index === 0,
    is_owner: true,
    role_name: 'Administrator',
    role_code: 'ADMIN',
  }));
}
export function localSwitchCompany(companyId: string): SwitchCompanyResponse {
  const db = read();
  const company = db.companies.find((item) => item.id === companyId);
  if (!company) throw new Error('Perusahaan tidak ditemukan');
  return {
    ...tokens(),
    company: { id: company.id, name: company.name },
    roles: ['ADMIN'],
    permissions: permissionKeys(db.roles[0]),
  };
}

export function localListCompanies(params: CompanyListParams = {}) {
  return read().companies.filter(
    (item) =>
      contains(item.name, params.search) &&
      (!params.type || item.type === params.type) &&
      (params.parent_id === undefined || item.parent_id === params.parent_id) &&
      (params.is_active === undefined || item.is_active === params.is_active)
  );
}
export function localListCompaniesPage(params: CompanyListParams = {}) {
  return paginate(localListCompanies(params), params.page, params.limit);
}
export function localGetCompany(companyId: string) {
  const item = read().companies.find((row) => row.id === companyId);
  if (!item) throw new Error('Perusahaan tidak ditemukan');
  return item;
}
export function localCreateCompany(payload: CreateCompanyPayload) {
  const db = read();
  const item: Company = {
    id: id('company'),
    parent_id: payload.parent_id ?? null,
    name: payload.name,
    type: payload.type,
    logo_url: payload.logo_url ?? null,
    owner_id: payload.owner_id ?? null,
    owner_name: null,
    sort: db.companies.length + 1,
    is_active: true,
    created_by: 'user-admin',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.companies.push(item);
  write(db);
  return item;
}
export function localUpdateCompany(companyId: string, payload: UpdateCompanyPayload) {
  const db = read();
  const index = db.companies.findIndex((item) => item.id === companyId);
  if (index < 0) throw new Error('Perusahaan tidak ditemukan');
  db.companies[index] = {
    ...db.companies[index],
    ...payload,
    updated_at: new Date().toISOString(),
  };
  write(db);
  return db.companies[index];
}
export function localDeleteCompany(companyId: string) {
  const db = read();
  db.companies = db.companies.filter((item) => item.id !== companyId);
  write(db);
  return { id: companyId };
}

export function localListBranches(params: BranchListParams = {}) {
  const db = read();
  const companyId = activeCompanyId(db);
  return db.branches.filter(
    (item) =>
      item.company_id === companyId &&
      contains(`${item.code} ${item.name}`, params.search) &&
      (params.is_active === undefined || item.is_active === params.is_active)
  );
}
export function localListBranchesByCompanies(params: BranchListByCompaniesParams = {}) {
  const ids = params.company_ids ?? [];
  return read().branches.filter(
    (item) =>
      ids.includes(item.company_id) &&
      contains(`${item.code} ${item.name}`, params.search) &&
      (params.is_active === undefined || item.is_active === params.is_active)
  );
}
export function localListBranchesPage(params: BranchListParams = {}) {
  return paginate(localListBranches(params), params.page, params.limit);
}
export function localGetBranch(branchId: string) {
  const item = read().branches.find((row) => row.id === branchId);
  if (!item) throw new Error('Cabang tidak ditemukan');
  return item;
}
export function localCreateBranch(payload: CreateBranchPayload) {
  const db = read();
  const item: Branch = {
    id: id('branch'),
    company_id: activeCompanyId(db),
    code: payload.code || `CB${String(db.branches.length + 1).padStart(4, '0')}`,
    name: payload.name,
    logo_url: payload.logo_url ?? null,
    sort: payload.sort ?? db.branches.length + 1,
    is_default: payload.is_default ?? false,
    is_active: true,
    created_by: 'user-admin',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.branches.push(item);
  write(db);
  return item;
}
export function localUpdateBranch(branchId: string, payload: UpdateBranchPayload) {
  const db = read();
  const index = db.branches.findIndex((item) => item.id === branchId);
  if (index < 0) throw new Error('Cabang tidak ditemukan');
  db.branches[index] = { ...db.branches[index], ...payload, updated_at: new Date().toISOString() };
  write(db);
  return db.branches[index];
}
export function localDeleteBranch(branchId: string) {
  const db = read();
  db.branches = db.branches.filter((item) => item.id !== branchId);
  write(db);
  return { id: branchId };
}

export function localListRoles(params: RoleListParams = {}) {
  const db = read();
  const companyId = params.company_id ?? activeCompanyId(db);
  const rows = db.roles.filter(
    (item) =>
      (params.include_global === false
        ? item.company_id === companyId
        : item.company_id === null || item.company_id === companyId) &&
      contains(`${item.code} ${item.name}`, params.search)
  );
  return paginate(rows, params.page, params.limit ?? 100);
}
export function localGetRole(roleId: string) {
  const item = read().roles.find((row) => row.id === roleId);
  if (!item) throw new Error('Role tidak ditemukan');
  return item;
}
export function localCreateRole(payload: CreateRolePayload) {
  const db = read();
  const item: Role = {
    id: id('role'),
    code: payload.code,
    name: payload.name,
    description: payload.description ?? null,
    permissions: payload.permissions,
    is_system: false,
    is_active: payload.is_active ?? true,
    company_id: payload.company_id ?? activeCompanyId(db),
    created_by: 'user-admin',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.roles.push(item);
  write(db);
  return item;
}
export function localUpdateRole(roleId: string, payload: UpdateRolePayload) {
  const db = read();
  const index = db.roles.findIndex((item) => item.id === roleId);
  if (index < 0) throw new Error('Role tidak ditemukan');
  db.roles[index] = { ...db.roles[index], ...payload, updated_at: new Date().toISOString() };
  write(db);
  return db.roles[index];
}
export function localDeleteRole(roleId: string) {
  const db = read();
  db.roles = db.roles.filter((item) => item.id !== roleId);
  write(db);
  return { id: roleId };
}

export function localListUsers(params: UserListParams = {}) {
  const db = read();
  const companyId = activeCompanyId(db);
  const rows = db.users.filter(
    (item) =>
      item.companies?.some((company) => company.company_id === companyId) &&
      contains(`${item.full_name} ${item.username} ${item.email}`, params.search) &&
      (params.is_active === undefined || item.is_active === params.is_active) &&
      (!params.branch_id || item.branches?.some((branch) => branch.branch_id === params.branch_id))
  );
  return paginate(rows, params.page, params.limit ?? 100);
}
export function localGetUser(userId: string) {
  const item = read().users.find((row) => row.id === userId);
  if (!item) throw new Error('Pengguna tidak ditemukan');
  return item;
}
export function localCreateUser(payload: CreateUserPayload) {
  const db = read();
  const role = db.roles.find((item) => item.id === payload.role_id);
  const item: User = {
    id: id('user'),
    email: payload.email,
    username: payload.username,
    full_name: payload.full_name ?? null,
    phone: payload.phone ?? null,
    avatar_url: null,
    is_active: true,
    is_email_verified: true,
    role_name: role?.name,
    companies: companyInfo(
      db,
      payload.company_ids?.length ? payload.company_ids : [activeCompanyId(db)]
    ),
    branches: branchInfo(db, payload.branch_ids ?? []),
    last_login_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.users.push(item);
  if (payload.role_id) db.userRoleIds[item.id] = payload.role_id;
  write(db);
  return item;
}
export function localUpdateUser(userId: string, payload: UpdateUserPayload) {
  const db = read();
  const index = db.users.findIndex((item) => item.id === userId);
  if (index < 0) throw new Error('Pengguna tidak ditemukan');
  const role = payload.role_id ? db.roles.find((item) => item.id === payload.role_id) : undefined;
  db.users[index] = {
    ...db.users[index],
    ...payload,
    ...(role && { role_name: role.name }),
    ...(payload.company_ids && { companies: companyInfo(db, payload.company_ids) }),
    ...(payload.branch_ids && { branches: branchInfo(db, payload.branch_ids) }),
    updated_at: new Date().toISOString(),
  };
  if (payload.role_id) db.userRoleIds[userId] = payload.role_id;
  write(db);
  return db.users[index];
}
export function localDeleteUser(userId: string) {
  const db = read();
  db.users = db.users.filter((item) => item.id !== userId);
  delete db.userRoleIds[userId];
  write(db);
  return { id: userId };
}
export function localGetUserBranches(userId: string) {
  return localGetUser(userId).branches?.map((item) => item.branch_id) ?? [];
}
export function localSyncUserBranches(userId: string, branchIds: string[]) {
  const db = read();
  const index = db.users.findIndex((item) => item.id === userId);
  if (index < 0) throw new Error('Pengguna tidak ditemukan');
  db.users[index].branches = branchInfo(db, branchIds);
  write(db);
}

export function localListTranslations(clientId: string) {
  const items = read().translations.filter((item) => item.client_id === clientId);
  return { items, total: items.length };
}
export function localCreateTranslation(
  clientId: string,
  payload: CreateTranslationOverridePayload
) {
  const db = read();
  const item: TranslationOverride = {
    id: id('translation'),
    client_id: clientId,
    translation_key: payload.translation_key,
    value: payload.value,
    notes: payload.notes ?? null,
    created_at: new Date().toISOString(),
    created_by: 'user-admin',
    updated_at: new Date().toISOString(),
    updated_by: 'user-admin',
  };
  db.translations.push(item);
  write(db);
  return item;
}
export function localUpdateTranslation(
  clientId: string,
  key: string,
  payload: UpdateTranslationOverridePayload
) {
  const db = read();
  const index = db.translations.findIndex(
    (item) => item.client_id === clientId && item.translation_key === key
  );
  if (index < 0) throw new Error('Istilah tidak ditemukan');
  db.translations[index] = {
    ...db.translations[index],
    ...payload,
    updated_at: new Date().toISOString(),
    updated_by: 'user-admin',
  };
  write(db);
  return db.translations[index];
}
export function localDeleteTranslation(clientId: string, key: string) {
  const db = read();
  db.translations = db.translations.filter(
    (item) => item.client_id !== clientId || item.translation_key !== key
  );
  write(db);
  return { key };
}
export function localPublicTranslations() {
  return Object.fromEntries(read().translations.map((item) => [item.translation_key, item.value]));
}
