import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

export const isLiveSupabase = Boolean(supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('mock'));
export const BYPASS_AUTH = !isLiveSupabase;

const liveClient = isLiveSupabase
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      },
    })
  : null;
const MOCK_USER = {
  id: 'manager-user-001',
  email: 'nurhasan@gmail.com',
  user_metadata: { full_name: 'Nur Hasan' }
};

const MOCK_SESSION = {
  user: MOCK_USER,
  access_token: 'mock-token-local',
};

const getTodayDate = () => new Date().toISOString().split('T')[0];

const INITIAL_DB: Record<string, any[]> = {
  hostels: [
    {
      id: 1,
      name: 'Ami Bachelor Mess',
      security_code: 'BACH26',
      owner_id: 'manager-user-001',
      status: 'active',
      transaction_id: 'TRX_INIT_DEMO',
      payment_method: 'bKash',
      payment_phone: '01700-000000',
      allow_member_expense_form: false,
      meal_cutoff_time: null,
      meal_weights: { breakfast: 1, lunch: 1, dinner: 1 },
      bazar_rotation: null,
      created_at: new Date('2026-10-01').toISOString(),
      last_active_at: new Date().toISOString()
    }
  ],
  months: [
    {
      id: 'month-current',
      name: 'October 2026',
      owner_id: 'manager-user-001',
      hostel_id: 1,
      security_code: 'BACH26',
      show_actions_to_members: true,
      created_at: new Date().toISOString()
    }
  ],
  roommates: [
    { id: '1', name: 'Nur Hasan', user_id: 'manager-user-001', month_id: 'month-current', role: 'manager', email: 'nurhasan@gmail.com', phone: '01711-000000', joined_date: '2026-10-01' },
    { id: '2', name: 'Tanvir', user_id: 'user-002', month_id: 'month-current', role: 'member', email: 'tanvir@gmail.com', phone: '01811-000000', joined_date: '2026-10-01' },
    { id: '3', name: 'Siam', user_id: 'user-003', month_id: 'month-current', role: 'member', email: 'siam@gmail.com', phone: '01911-000000', joined_date: '2026-10-01' },
    { id: '4', name: 'Rakib', user_id: 'user-004', month_id: 'month-current', role: 'member', email: 'rakib@gmail.com', phone: '01611-000000', joined_date: '2026-10-01' }
  ],
  fixed_costs: [
    { id: 'fc1', category: 'Rent', amount: 16000, month_id: 'month-current' },
    { id: 'fc2', category: 'WiFi', amount: 1000, month_id: 'month-current' },
    { id: 'fc3', category: 'Gas', amount: 1080, month_id: 'month-current' },
    { id: 'fc4', category: 'Electricity', amount: 1800, month_id: 'month-current' },
    { id: 'fc5', category: 'Chef', amount: 4000, month_id: 'month-current' }
  ],
  food_deposits: [
    { id: 'd1', person: 'Nur Hasan', amount: 3000, date: '2026-10-01', month_id: 'month-current' },
    { id: 'd2', person: 'Tanvir', amount: 3000, date: '2026-10-01', month_id: 'month-current' },
    { id: 'd3', person: 'Siam', amount: 3000, date: '2026-10-01', month_id: 'month-current' },
    { id: 'd4', person: 'Rakib', amount: 3000, date: '2026-10-01', month_id: 'month-current' },
    { id: 'd5', person: 'Nur Hasan', amount: 1500, date: '2026-10-05', month_id: 'month-current' },
    { id: 'd6', person: 'Tanvir', amount: 1200, date: '2026-10-08', month_id: 'month-current' }
  ],
  expenses: [
    { id: 'e1', description: 'Monthly Rice & Spices', amount: 4800, category: 'Grocery', paidBy: 'Meal', date: '2026-10-02', month_id: 'month-current' },
    { id: 'e2', description: 'Fish & Meat', amount: 2400, category: 'Grocery', paidBy: 'Nur Hasan', date: '2026-10-04', month_id: 'month-current' },
    { id: 'e3', description: 'Vegetables & Oil', amount: 1150, category: 'Grocery', paidBy: 'Tanvir', date: '2026-10-06', month_id: 'month-current' },
    { id: 'e4', description: 'Morning Groceries & Eggs', amount: 620, category: 'Grocery', paidBy: 'Rakib', date: '2026-10-08', month_id: 'month-current' },
    { id: 'e5', description: 'Chicken & Masala', amount: 1350, category: 'Grocery', paidBy: 'Siam', date: '2026-10-09', month_id: 'month-current' },
    { id: 'e6', description: 'Cooking Oil & Salt', amount: 840, category: 'Grocery', paidBy: 'Nur Hasan', date: '2026-10-10', month_id: 'month-current' }
  ],
  daily_meals: [
    { id: 'm1', date: '2026-10-01', month_id: 'month-current', meals: { 'Nur Hasan': 2, 'Tanvir': 2, 'Siam': 2, 'Rakib': 2 } },
    { id: 'm2', date: '2026-10-02', month_id: 'month-current', meals: { 'Nur Hasan': 2, 'Tanvir': 3, 'Siam': 2, 'Rakib': 1 } },
    { id: 'm3', date: '2026-10-03', month_id: 'month-current', meals: { 'Nur Hasan': 2, 'Tanvir': 2, 'Siam': 3, 'Rakib': 2 } }
  ],
  manual_adjustments: [],
  history_logs: [
    { id: 'h1', person: 'Nur Hasan', action: 'Created workspace and started month', created_at: new Date().toISOString(), month_id: 'month-current' }
  ],
  bazar_list: [
    { id: 1, date: getTodayDate(), item_name: 'Eggs (1 Dozen)', is_completed: false, month_id: 'month-current' },
    { id: 2, date: getTodayDate(), item_name: 'Onions & Green Chilies', is_completed: true, completed_by: 'Nur Hasan', month_id: 'month-current' }
  ],
  meal_schedules: [
    { id: 1, date: getTodayDate(), breakfast: 'Roti + Dal', lunch: 'Rice + Fish', dinner: 'Rice + Chicken', month_id: 'month-current' }
  ],
  member_availability: [
    { id: 1, user_id: 'manager-user-001', name: 'Nur Hasan', status: 'in', month_id: 'month-current' },
    { id: 2, user_id: 'user-002', name: 'Tanvir', status: 'in', month_id: 'month-current' },
    { id: 3, user_id: 'user-003', name: 'Siam', status: 'out', month_id: 'month-current' },
    { id: 4, user_id: 'user-004', name: 'Rakib', status: 'in', month_id: 'month-current' }
  ],
  join_requests: [],
  pending_transactions: [],
  notifications: [],
  app_feedback: [],
  platform_settings: [{ id: 'global', auto_approve_hostels: false }]
};

const DB_KEY = '__AMI_BACHELOR_LOCAL_DB__';

function getLocalDB(): Record<string, any[]> {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      localStorage.setItem(DB_KEY, JSON.stringify(INITIAL_DB));
      return JSON.parse(JSON.stringify(INITIAL_DB));
    }
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(JSON.stringify(INITIAL_DB));
  }
}

function saveLocalDB(db: Record<string, any[]>) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('Failed to save to localStorage:', e);
  }
}

interface MockChannelListener {
  event: string;
  table?: string;
  filter?: string;
  cb: (payload: any) => void;
}

const mockChannels = new Set<{ name: string; listeners: MockChannelListener[] }>();

function notifyMockSubscribers(tableName: string, eventType: 'INSERT' | 'UPDATE' | 'DELETE', newRow?: any, oldRow?: any) {
  mockChannels.forEach((ch) => {
    ch.listeners.forEach((l) => {
      if (l.table && l.table !== tableName) return;
      if (l.event !== '*' && l.event !== eventType) return;
      if (l.filter && l.filter.includes('=eq.')) {
        const [col, val] = l.filter.split('=eq.');
        const row = newRow || oldRow;
        if (row && String(row[col]) !== String(val)) return;
      }
      setTimeout(() => {
        l.cb({ eventType, table: tableName, new: newRow || null, old: oldRow || null });
      }, 10);
    });
  });
}

class MockQueryBuilder {
  private tableName: string;
  private filters: Array<(item: any) => boolean> = [];
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private insertPayload: any = null;
  private updatePayload: any = null;
  private selectColumns: string = '*';
  private sortFn: ((a: any, b: any) => number) | null = null;
  private limitCount: number | null = null;
  private isSingle = false;
  private isMaybeSingle = false;
  private countMode: string | null = null;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(columns: string = '*', options?: { count?: string; head?: boolean }) {
    if (this.action !== 'insert' && this.action !== 'update' && this.action !== 'delete') {
      this.action = 'select';
    }
    this.selectColumns = columns;
    if (options?.count) this.countMode = options.count;
    return this;
  }

  insert(payload: any | any[]) {
    this.action = 'insert';
    this.insertPayload = Array.isArray(payload) ? payload : [payload];
    return this;
  }

  update(payload: any) {
    this.action = 'update';
    this.updatePayload = payload;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push(item => item && String(item[column]) === String(value));
    return this;
  }

  in(column: string, values: any[]) {
    const strVals = values.map(v => String(v));
    this.filters.push(item => item && strVals.includes(String(item[column])));
    return this;
  }

  order(column: string, { ascending = true }: { ascending?: boolean } = {}) {
    this.sortFn = (a, b) => {
      const valA = a[column];
      const valB = b[column];
      if (valA === valB) return 0;
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;
      if (ascending) return valA > valB ? 1 : -1;
      return valA < valB ? 1 : -1;
    };
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }

  private execute() {
    const db = getLocalDB();
    if (!db[this.tableName]) {
      db[this.tableName] = [];
    }
    let table = db[this.tableName];

    if (this.action === 'insert') {
      const inserted: any[] = [];
      const hostelsTable = db['hostels'] || [];
      for (const rawItem of this.insertPayload) {
        const item = {
          id: rawItem.id || (typeof rawItem.id === 'number' ? Date.now() : String(Date.now() + Math.random().toString(36).substring(2, 6))),
          created_at: rawItem.created_at || new Date().toISOString(),
          ...rawItem
        };
        if (this.tableName === 'hostels') {
          const ps = (db['platform_settings'] || [])[0];
          if (ps?.auto_approve_hostels) {
            item.status = 'active';
            item.approved_at = item.approved_at || new Date().toISOString();
            item.approved_by = item.approved_by || 'auto';
          } else {
            item.status = 'pending';
          }
        }
        table.push(item);
        inserted.push(item);
      }
      saveLocalDB(db);
      inserted.forEach((it) => notifyMockSubscribers(this.tableName, 'INSERT', it, null));

      // Handle relations if needed (e.g. months -> hostels)
      if (this.tableName === 'months') {
        inserted.forEach(m => {
          m.hostels = hostelsTable.find((h: any) => h.id === m.hostel_id) || null;
        });
      }

      return {
        data: this.isSingle || this.isMaybeSingle ? inserted[0] : inserted,
        error: null,
        count: inserted.length
      };
    }

    if (this.action === 'update') {
      const updated: any[] = [];
      const olds: any[] = [];
      table.forEach((item: any, idx: number) => {
        if (this.filters.every(fn => fn(item))) {
          olds.push(item);
          table[idx] = { ...item, ...this.updatePayload };
          updated.push(table[idx]);
        }
      });
      saveLocalDB(db);
      updated.forEach((it, i) => notifyMockSubscribers(this.tableName, 'UPDATE', it, olds[i]));
      return {
        data: this.isSingle || this.isMaybeSingle ? updated[0] || null : updated,
        error: null,
        count: updated.length
      };
    }

    if (this.action === 'delete') {
      const beforeCount = table.length;
      const deletedRows = table.filter((item: any) => this.filters.every(fn => fn(item)));
      db[this.tableName] = table.filter((item: any) => !this.filters.every(fn => fn(item)));
      saveLocalDB(db);
      deletedRows.forEach((it: any) => notifyMockSubscribers(this.tableName, 'DELETE', null, it));
      return {
        data: null,
        error: null,
        count: beforeCount - db[this.tableName].length
      };
    }

    // Default: 'select'
    let results = table.filter((item: any) => this.filters.every(fn => fn(item)));
    const totalCount = results.length;

    // Attach hostels if querying months
    if (this.tableName === 'months' && this.selectColumns.includes('hostels')) {
      const hostelsTable = db['hostels'] || [];
      results = results.map((m: any) => ({
        ...m,
        hostels: hostelsTable.find((h: any) => h.id === m.hostel_id) || null
      }));
    }

    if (this.sortFn) {
      results.sort(this.sortFn);
    }
    if (this.limitCount !== null) {
      results = results.slice(0, this.limitCount);
    }

    let returnData: any = results;
    if (this.isSingle) {
      returnData = results[0] || null;
    } else if (this.isMaybeSingle) {
      returnData = results[0] || null;
    }

    return {
      data: returnData,
      error: null,
      count: totalCount
    };
  }

  // Promise resolution support so `await supabase.from(...)` works seamlessly
  then(resolve: (value: any) => any, reject?: (reason: any) => any) {
    try {
      const res = this.execute();
      return Promise.resolve(resolve(res));
    } catch (err) {
      if (reject) return Promise.reject(reject(err));
      return Promise.reject(err);
    }
  }
}

const mockSupabase = {
  from(tableName: string) {
    return new MockQueryBuilder(tableName);
  },
  async rpc(fnName: string, params: Record<string, any> = {}) {
    const db = getLocalDB();
    const uid = MOCK_USER.id;

    if (fnName === 'lookup_hostel_by_security_code') {
      const code = String(params.p_code || '').trim().toUpperCase();
      const hostel = (db.hostels || []).find(
        (h: any) => String(h.security_code || '').trim().toUpperCase() === code && h.status === 'active' && !h.deleted_at
      );
      if (!hostel) return { data: [], error: null };
      const months = (db.months || [])
        .filter((m: any) => m.hostel_id === hostel.id)
        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return {
        data: [{ ...hostel, latest_month_id: months[0]?.id || null }],
        error: null
      };
    }

    if (fnName === 'check_username_available') {
      const clean = String(params.p_username || '').trim().replace(/^@+/, '').toLowerCase();
      if (!/^[a-z0-9._]{3,24}$/.test(clean)) return { data: false, error: null };
      const profiles = db.user_profiles || [];
      const taken = profiles.some((p: any) => String(p.username || '').toLowerCase() === clean && p.user_id !== uid);
      return { data: !taken, error: null };
    }

    if (fnName === 'claim_or_set_username') {
      const clean = String(params.p_username || '').trim().replace(/^@+/, '').toLowerCase();
      if (!/^[a-z0-9._]{3,24}$/.test(clean)) {
        return { data: null, error: { message: 'Username must be 3-24 characters using a-z, 0-9, ., or _.' } };
      }
      db.user_profiles = db.user_profiles || [];
      const taken = db.user_profiles.some((p: any) => String(p.username || '').toLowerCase() === clean && p.user_id !== uid);
      if (taken) {
        return { data: null, error: { message: `Username "@${clean}" is already taken.` } };
      }
      const idx = db.user_profiles.findIndex((p: any) => p.user_id === uid);
      const genCode = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
      let userCode = idx >= 0 ? db.user_profiles[idx].user_code : '';
      if (!userCode) userCode = genCode();
      if (idx >= 0) {
        db.user_profiles[idx].username = clean;
        db.user_profiles[idx].user_code = userCode;
      } else {
        db.user_profiles.push({ user_id: uid, username: clean, user_code: userCode });
      }
      (db.roommates || []).forEach((r: any) => {
        if (r.user_id === uid) {
          r.username = clean;
          r.user_code = userCode;
        }
      });
      (db.join_requests || []).forEach((jr: any) => {
        if (jr.user_id === uid) {
          jr.username = clean;
          jr.user_code = userCode;
        }
      });
      saveLocalDB(db);
      return { data: clean, error: null };
    }

    if (fnName === 'check_join_name_status') {
      const clean = String(params.p_name || '').trim().replace(/\s+/g, ' ');
      const roommates = (db.roommates || []).filter((r: any) => r.month_id === params.p_month_id);
      const reqs = (db.join_requests || []).filter((jr: any) => jr.hostel_id === params.p_hostel_id);
      const selfRoom = roommates.find((r: any) => r.user_id === uid);
      if (selfRoom) return { data: { status: 'already_member', existing_name: selfRoom.name }, error: null };
      const selfReq = reqs.find((jr: any) => jr.user_id === uid);
      if (selfReq) return { data: { status: 'pending_self', existing_name: selfReq.name }, error: null };
      const matchRoom = roommates.find((r: any) => r.name.trim().toLowerCase() === clean.toLowerCase());
      if (matchRoom) {
        if (!matchRoom.user_id) {
          return { data: { status: 'unclaimed', existing_name: matchRoom.name, claim_roommate_id: matchRoom.id }, error: null };
        }
        const suggestions = [2, 3, 4]
          .map((n) => `${clean} ${n}`)
          .filter((cand) => !roommates.some((r: any) => r.name.toLowerCase() === cand.toLowerCase()));
        return { data: { status: 'taken', existing_name: matchRoom.name, suggestions }, error: null };
      }
      const matchReq = reqs.find((jr: any) => jr.user_id !== uid && jr.name.trim().toLowerCase() === clean.toLowerCase());
      if (matchReq) {
        const suggestions = [2, 3, 4].map((n) => `${clean} ${n}`);
        return { data: { status: 'pending_other', existing_name: matchReq.name, suggestions }, error: null };
      }
      return { data: { status: 'ok' }, error: null };
    }

    if (fnName === 'rename_roommate_in_month') {
      const cleanNew = String(params.p_new_name || '').trim().replace(/\s+/g, ' ');
      const roommates = db.roommates || [];
      const target = roommates.find((r: any) => r.id === params.p_roommate_id && r.month_id === params.p_month_id);
      if (!target) return { data: null, error: { message: 'Flatmate not found.' } };
      const oldName = target.name;
      if (roommates.some((r: any) => r.month_id === params.p_month_id && r.id !== target.id && r.name.toLowerCase() === cleanNew.toLowerCase())) {
        return { data: null, error: { message: `Another flatmate named "${cleanNew}" already exists.` } };
      }
      target.name = cleanNew;
      (db.daily_meals || []).forEach((dm: any) => {
        if (dm.month_id === params.p_month_id && dm.meals) {
          const nextMeals: Record<string, any> = {};
          Object.entries(dm.meals).forEach(([k, v]) => {
            nextMeals[k.toLowerCase() === oldName.toLowerCase() ? cleanNew : k] = v;
          });
          dm.meals = nextMeals;
        }
      });
      (db.expenses || []).forEach((e: any) => {
        if (e.month_id === params.p_month_id && String(e.paidBy).toLowerCase() === oldName.toLowerCase()) e.paidBy = cleanNew;
      });
      (db.food_deposits || []).forEach((d: any) => {
        if (d.month_id === params.p_month_id && String(d.person).toLowerCase() === oldName.toLowerCase()) d.person = cleanNew;
      });
      (db.manual_adjustments || []).forEach((a: any) => {
        if (a.month_id === params.p_month_id && String(a.person).toLowerCase() === oldName.toLowerCase()) a.person = cleanNew;
      });
      saveLocalDB(db);
      return { data: cleanNew, error: null };
    }

    if (fnName === 'soft_delete_hostel') {
      const h = (db.hostels || []).find((item: any) => String(item.id) === String(params.p_hostel_id));
      if (!h) return { data: null, error: { message: 'Hostel not found.' } };
      h.deleted_at = h.deleted_at || new Date().toISOString();
      h.deleted_by = h.deleted_by || uid;
      h.deleted_by_role = h.deleted_by_role || (params.p_actor_role === 'SA' ? 'SA' : 'M');
      saveLocalDB(db);
      return { data: null, error: null };
    }

    if (fnName === 'get_super_admin_managers_directory') {
      const hostels = db.hostels || [];
      const months = db.months || [];
      const roommates = db.roommates || [];
      const profiles = db.user_profiles || [];
      const ownerIds = Array.from(new Set(hostels.map((h: any) => h.owner_id).filter(Boolean)));
      const res = ownerIds.map((ownerId: any) => {
        const prof = profiles.find((p: any) => p.user_id === ownerId);
        const owned = hostels
          .filter((h: any) => h.owner_id === ownerId)
          .map((h: any) => {
            const hMonths = months.filter((m: any) => m.hostel_id === h.id);
            const mIds = new Set(hMonths.map((m: any) => m.id));
            const hRooms = roommates.filter((r: any) => mIds.has(r.month_id));
            return {
              id: h.id,
              name: h.name,
              security_code: h.security_code,
              status: h.status || 'active',
              deleted_at: h.deleted_at || null,
              deleted_by_role: h.deleted_by_role || null,
              created_at: h.created_at,
              total_months: hMonths.length,
              total_members: hRooms.length,
            };
          });
        return {
          owner_id: ownerId,
          email: MOCK_USER.email,
          username: prof?.username || null,
          user_code: prof?.user_code || null,
          manager_name: MOCK_USER.user_metadata.full_name,
          hostels: owned,
        };
      });
      return { data: res, error: null };
    }

    if (fnName === 'super_admin_sync_manager_hostels') {
      const ids = Array.from(new Set((params.p_active_hostel_ids || []).map((x: any) => String(x))));
      if (ids.length > 3) return { data: null, error: { message: 'Maximum 3 hostels can be active/restored under a single manager.' } };
      (db.hostels || []).forEach((h: any) => {
        if (h.owner_id !== params.p_owner_id) return;
        if (ids.includes(String(h.id))) {
          h.deleted_at = null;
          h.deleted_by = null;
          h.deleted_by_role = null;
          if (h.status !== 'active') h.status = 'active';
        } else if (!h.deleted_at) {
          h.deleted_at = new Date().toISOString();
          h.deleted_by = uid;
          h.deleted_by_role = 'SA';
        }
      });
      saveLocalDB(db);
      return { data: { ok: true, active_count: ids.length }, error: null };
    }

    if (fnName === 'transfer_hostel_ownership') {
      const target = (db.roommates || []).find((r: any) => r.id === params.p_new_owner_roommate_id);
      if (!target || !target.user_id) {
        return { data: null, error: { message: 'Cannot transfer ownership to an unlinked flatmate.' } };
      }
      const hostel = (db.hostels || []).find((h: any) => h.id === params.p_hostel_id);
      const oldOwner = hostel?.owner_id;
      if (hostel) hostel.owner_id = target.user_id;
      (db.months || []).forEach((m: any) => {
        if (m.hostel_id === params.p_hostel_id) m.owner_id = target.user_id;
      });
      const hostelMonthIds = (db.months || []).filter((m: any) => m.hostel_id === params.p_hostel_id).map((m: any) => m.id);
      (db.roommates || []).forEach((r: any) => {
        if (hostelMonthIds.includes(r.month_id)) {
          if (r.user_id === oldOwner) r.role = 'member';
          if (r.user_id === target.user_id) r.role = 'manager';
        }
      });
      saveLocalDB(db);
      return { data: null, error: null };
    }

    if (fnName === 'update_hostel_feature_settings') {
      const hostel = (db.hostels || []).find((h: any) => h.id === params.p_hostel_id);
      if (hostel) {
        if (params.p_allow_member_expense_form !== undefined && params.p_allow_member_expense_form !== null) {
          hostel.allow_member_expense_form = params.p_allow_member_expense_form;
        }
        if (params.p_clear_cutoff) {
          hostel.meal_cutoff_time = null;
        } else if (params.p_meal_cutoff_time !== undefined && params.p_meal_cutoff_time !== null) {
          hostel.meal_cutoff_time = params.p_meal_cutoff_time;
        }
        if (params.p_meal_weights) hostel.meal_weights = params.p_meal_weights;
        if (params.p_bazar_rotation) hostel.bazar_rotation = params.p_bazar_rotation;
        saveLocalDB(db);
        notifyMockSubscribers('hostels', 'UPDATE', hostel, null);
      }
      return { data: { ok: true }, error: null };
    }

    if (fnName === 'review_pending_transaction') {
      const list = db.pending_transactions || [];
      const tx = list.find((t: any) => String(t.id) === String(params.p_id));
      if (!tx) return { data: null, error: { message: 'Pending entry not found' } };
      if (params.p_action === 'approve') {
        tx.status = 'approved';
        if (tx.category === 'Daily Meal') {
          db.daily_meals = db.daily_meals || [];
          let day = db.daily_meals.find((d: any) => d.month_id === tx.month_id && d.date === tx.date);
          if (!day) {
            day = { id: `m-${Date.now()}`, date: tx.date, meals: {}, guest_meals: {}, month_id: tx.month_id };
            db.daily_meals.push(day);
          }
          day.meals = day.meals || {};
          day.guest_meals = day.guest_meals || {};
          if (tx.meal_count > 0) day.meals[tx.submitted_by_name] = (Number(day.meals[tx.submitted_by_name]) || 0) + Number(tx.meal_count);
          if (tx.guest_meal_count > 0) day.guest_meals[tx.submitted_by_name] = (Number(day.guest_meals[tx.submitted_by_name]) || 0) + Number(tx.guest_meal_count);
        } else if (tx.category === 'Meal' || tx.category === 'Deposit') {
          db.food_deposits = db.food_deposits || [];
          db.food_deposits.push({
            id: `d-${Date.now()}`,
            person: tx.submitted_by_name,
            amount: tx.amount,
            date: tx.date,
            month_id: tx.month_id,
          });
        } else {
          db.expenses = db.expenses || [];
          db.expenses.push({
            id: `e-${Date.now()}`,
            description: tx.description,
            amount: tx.amount,
            category: tx.category,
            paidBy: tx.submitted_by_name,
            date: tx.date,
            split_among: tx.split_among || null,
            month_id: tx.month_id,
          });
        }
        db.notifications = db.notifications || [];
        db.notifications.push({
          id: `n-${Date.now()}`,
          month_id: tx.month_id,
          message:
            tx.category === 'Daily Meal'
              ? `${tx.submitted_by_name} (Daily Meal): ${tx.meal_count || 0} Meal${tx.guest_meal_count ? ` +${tx.guest_meal_count} Guest` : ''}`
              : `${tx.submitted_by_name} added ৳${tx.amount} (${tx.category}: ${tx.description}) — approved by ${params.p_reviewer_name || 'Manager'}`,
          category: 'Transaction',
          silent: true,
          created_at: new Date().toISOString(),
        });
      } else if (params.p_action === 'reject') {
        tx.status = 'rejected';
      } else if (params.p_action === 'comment') {
        tx.status = 'needs_revision';
        tx.manager_comment = params.p_comment || '';
      }
      tx.updated_at = new Date().toISOString();
      saveLocalDB(db);
      notifyMockSubscribers('pending_transactions', 'UPDATE', tx, null);
      if (params.p_action === 'approve') {
        const lastNoti = (db.notifications || [])[db.notifications.length - 1];
        if (lastNoti) notifyMockSubscribers('notifications', 'INSERT', lastNoti, null);
      }
      return { data: { ok: true }, error: null };
    }

    if (fnName === 'resubmit_pending_transaction') {
      const tx = (db.pending_transactions || []).find((t: any) => String(t.id) === String(params.p_id));
      if (tx) {
        tx.category = params.p_category;
        tx.amount = params.p_amount;
        tx.description = params.p_description;
        tx.date = params.p_date;
        tx.split_among = params.p_split_among || null;
        tx.meal_count = params.p_meal_count || 0;
        tx.guest_meal_count = params.p_guest_meal_count || 0;
        tx.status = 'pending';
        tx.manager_comment = null;
        tx.updated_at = new Date().toISOString();
        saveLocalDB(db);
        notifyMockSubscribers('pending_transactions', 'UPDATE', tx, null);
      }
      return { data: { ok: true }, error: null };
    }

    if (fnName === 'set_auto_approve_hostels') {
      db.platform_settings = db.platform_settings || [{ id: 'global', auto_approve_hostels: false }];
      db.platform_settings[0] = {
        ...db.platform_settings[0],
        id: 'global',
        auto_approve_hostels: Boolean(params.p_enabled),
        updated_at: new Date().toISOString(),
      };
      saveLocalDB(db);
      return { data: Boolean(params.p_enabled), error: null };
    }

    return { data: null, error: null };
  },
  channel(name: string) {
    const chObj = { name, listeners: [] as MockChannelListener[] };
    const api = {
      on(_type: string, opts: { event?: string; table?: string; filter?: string }, cb: (payload: any) => void) {
        chObj.listeners.push({ event: opts.event || '*', table: opts.table, filter: opts.filter, cb });
        return api;
      },
      subscribe() {
        mockChannels.add(chObj);
        return chObj;
      },
    };
    return api;
  },
  removeChannel(ch: any) {
    if (ch) mockChannels.delete(ch);
  },
  auth: {
    async getSession() {
      return { data: { session: MOCK_SESSION }, error: null };
    },
    onAuthStateChange(callback: (event: string, session: any) => void) {
      // Notify immediately with mock session
      setTimeout(() => callback('SIGNED_IN', MOCK_SESSION), 10);
      return {
        data: {
          subscription: {
            unsubscribe: () => {}
          }
        }
      };
    },
    async signOut() {
      return { error: null };
    }
  }
};

export const supabase = (liveClient || mockSupabase) as any;