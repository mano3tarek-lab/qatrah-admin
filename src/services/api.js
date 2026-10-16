import {
  adminUser,
  menuItems,
  stats,
  alerts,
  distribution,
  users,
  userExtras,
  reports,
  deletedAccounts,
  inboxNotifications,
  adminProfile,
  admins,
} from '../data/mockData'

// خليها true لحد ما الـ API يجهز، وبعدين خليها false
const USE_MOCK = true

// بيتستخدم في صفحة نسيت كلمة المرور لإظهار كود التجربة (بيختفي أول ما USE_MOCK = false)
export const IS_MOCK = USE_MOCK
export const MOCK_OTP = '123456'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// عدّل الرابط حسب الباك إند بتاعك (وحط VITE_API_URL في ملف .env)
// الـ token بيتقري من localStorage (key: token) — غيّره لو بتخزنه في مكان تاني
function authHeaders() {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function get(path) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    headers: { Accept: 'application/json', ...authHeaders() },
  })
  if (!res.ok) throw new Error('تعذر تحميل البيانات')
  return res.json()
}

async function post(path, body) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...authHeaders(),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error('تعذر تنفيذ العملية')
  return res.json()
}

async function put(path, body) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method: 'PUT',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error('تعذر حفظ التغييرات')
  return res.json()
}

async function del(path) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json', ...authHeaders() },
  })
  if (!res.ok) throw new Error('تعذر تنفيذ العملية')
  return res.status === 204 ? {} : res.json()
}

// بيانات الإطار المشترك: المشرف الحالي + عناصر القائمة الجانبية
// بيانات المشرف اللي داخل الموقع (بتتحفظ في المتصفح بعد تسجيل الدخول)
function storedAdmin() {
  try {
    return JSON.parse(localStorage.getItem('admin')) || null
  } catch {
    return null
  }
}

function saveAdmin(a) {
  localStorage.setItem('admin', JSON.stringify({ name: a.name, email: a.email }))
}

// الاسم والإيميل بتوع المشرف الحالي في السايد بار والشريط العلوي
// مع الـ API: بتتجاب من GET /api/admin/profile
export async function getShell() {
  if (USE_MOCK) return { admin: { ...adminUser, ...storedAdmin() }, menu: menuItems }
  const me = await get('/admin/profile')
  return { admin: { name: me.name, email: me.email }, menu: menuItems }
}

export async function getDashboardData() {
  if (USE_MOCK) {
    await delay(400) // محاكاة وقت تحميل الشبكة
    return { stats, alerts, distribution }
  }
  return get('/admin/dashboard')
}

export async function getUsers() {
  if (USE_MOCK) {
    await delay(400)
    return users
  }
  return get('/admin/users')
}

// تفاصيل مستخدم واحد  —  GET /api/admin/users/{id}
export async function getUserDetails(id) {
  if (USE_MOCK) {
    await delay(400)
    const user = users.find((u) => String(u.id) === String(id))
    if (!user) throw new Error('المستخدم غير موجود')
    const extra = userExtras[user.id] ?? {}
    return {
      ...user,
      email: extra.email ?? '—',
      phone: extra.phone ?? '—',
      reviews: extra.reviews ?? [],
      noShows: extra.noShows ?? [],
      // الشكل المتوقع من الـ API: kyc: { front: 'رابط الصورة', back: 'رابط الصورة' }
      stats: extra.stats ?? { donations: 0, noShows: 0 },
      ai: extra.ai ?? { warnings: [], recommendation: null },
      kyc: extra.kyc ?? { front: null, back: null },
    }
  }
  return get(`/admin/users/${id}`)
}

// حظر المستخدم  —  POST /api/admin/users/{id}/ban
export async function banUser(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'banned' }
  }
  return post(`/admin/users/${id}/ban`)
}

// فك الحظر  —  POST /api/admin/users/{id}/unban
export async function unbanUser(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'active' }
  }
  return post(`/admin/users/${id}/unban`)
}

// تبرئة وإزالة الراية  —  POST /api/admin/users/{id}/dismiss-flag
export async function dismissFlag(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'active' }
  }
  return post(`/admin/users/${id}/dismiss-flag`)
}

// قائمة البلاغات  —  GET /api/admin/reports   (اختياري: ?status=pending|approved|rejected)
export async function getReports() {
  if (USE_MOCK) {
    await delay(400)
    return reports
  }
  return get('/admin/reports')
}

// قبول بلاغ  —  POST /api/admin/reports/{id}/approve
export async function approveReport(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'approved' }
  }
  return post(`/admin/reports/${id}/approve`)
}

// رفض بلاغ  —  POST /api/admin/reports/{id}/reject
export async function rejectReport(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'rejected' }
  }
  return post(`/admin/reports/${id}/reject`)
}

// الحسابات المحذوفة  —  GET /api/admin/users/deleted-accounts
export async function getDeletedAccounts() {
  if (USE_MOCK) {
    await delay(400)
    return deletedAccounts
  }
  return get('/admin/users/deleted-accounts')
}

// إرسال إشعار عام  —  POST /api/admin/broadcast
// target_topic اختياري (الافتراضي all_users)
export async function sendBroadcast({ title, body, target_topic = 'all_users' }) {
  if (USE_MOCK) {
    await delay(600)
    return { message: 'sent' }
  }
  return post('/admin/broadcast', { title, body, target_topic })
}

/* ---------- صندوق الإشعارات (الجرس فوق) ----------
   ملحوظة: ملف الـ endpoints اللي بعتهولي مفيهوش endpoints للصندوق ده،
   فالمسارات اللي تحت مؤقتة — عدّلها لما الباك إند يحددها. */
export async function getInbox() {
  if (USE_MOCK) {
    await delay(400)
    return inboxNotifications
  }
  return get('/admin/notifications')
}

export async function markNotificationRead(id) {
  if (USE_MOCK) return { ok: true }
  return post(`/admin/notifications/${id}/read`)
}

export async function markAllNotificationsRead() {
  if (USE_MOCK) return { ok: true }
  return post('/admin/notifications/read-all')
}

/* ---------- الملف الشخصي ---------- */
// بيانات المشرف الحالي  —  GET /api/admin/profile
export async function getProfile() {
  if (USE_MOCK) {
    await delay(400)
    return { ...adminProfile, ...storedAdmin() }
  }
  return get('/admin/profile')
}

// حفظ البيانات الشخصية  —  PUT /api/admin/profile   body: { name, email, phone }
export async function updateProfile({ name, email, phone }) {
  if (USE_MOCK) {
    await delay(500)
    saveAdmin({ name, email })
    return { ...adminProfile, ...storedAdmin(), phone }
  }
  const saved = await put('/admin/profile', { name, email, phone })
  saveAdmin({ name: saved.name ?? name, email: saved.email ?? email })
  return saved
}

// تغيير كلمة المرور
// ملحوظة: ملف الـ endpoints مفيهوش مسار لده، فالمسار مؤقت — عدّله لما الباك إند يحدده
// (ممكن يكون نفس PUT /admin/profile مع حقول كلمة المرور)
export async function changePassword({ current_password, password, password_confirmation }) {
  if (USE_MOCK) {
    await delay(500)
    return { message: 'updated' }
  }
  return put('/admin/profile/password', { current_password, password, password_confirmation })
}

// تسجيل الدخول — مسار مؤقت (POST /api/admin/login) ومش موجود في ملف الـ endpoints
// المتوقع من الـ API: { token, admin: { name, email } }
export async function login({ email, password }) {
  if (USE_MOCK) {
    await delay(500)
    // في الوضع التجريبي الاسم بيتاخد من أول الإيميل
    const mail = email.trim()
    localStorage.setItem('token', 'mock-token')
    saveAdmin({ name: mail.split('@')[0], email: mail })
    return { ok: true }
  }
  const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/login`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة')
  const data = await res.json()
  localStorage.setItem('token', data.token)
  if (data.admin) saveAdmin(data.admin)
  return data
}

// تسجيل الخروج — مسار مؤقت (POST /api/admin/logout) ومش موجود في ملف الـ endpoints
// الـ token بيتمسح من المتصفح في كل الأحوال حتى لو الطلب فشل
export async function logout() {
  try {
    if (!USE_MOCK) await post('/admin/logout')
  } catch {
    /* مش مهم لو فشل */
  } finally {
    localStorage.removeItem('token')
    localStorage.removeItem('admin')
  }
}

/* ---------- إدارة المشرفين ---------- */
// قائمة المشرفين  —  GET /api/admin/admins
export async function getAdmins() {
  if (USE_MOCK) {
    await delay(400)
    // صف المشرف الحالي بياخد اسمه وإيميله من اللي داخل الموقع
    const me = storedAdmin()
    return admins.map((a) => (a.is_self && me ? { ...a, ...me } : { ...a }))
  }
  return get('/admin/admins')
}

// إنشاء مشرف  —  POST /api/admin/admins
// body: { name, email, phone, password, password_confirmation }  (الأسماء ممكن تتعدل حسب الباك إند)
export async function createAdmin(payload) {
  if (USE_MOCK) {
    await delay(500)
    if (admins.some((a) => a.email.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error('هذا البريد الإلكتروني مستخدم بالفعل')
    }
    return {
      id: Date.now(),
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      status: 'active',
      created_at: new Date().toISOString().slice(0, 10),
      is_self: false,
    }
  }
  return post('/admin/admins', payload)
}

// تعطيل مشرف  —  POST /api/admin/admins/{id}/disable
export async function disableAdmin(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'disabled' }
  }
  return post(`/admin/admins/${id}/disable`)
}

// تفعيل مشرف  —  POST /api/admin/admins/{id}/enable
export async function enableAdmin(id) {
  if (USE_MOCK) {
    await delay(300)
    return { status: 'active' }
  }
  return post(`/admin/admins/${id}/enable`)
}

// حذف مشرف  —  DELETE /api/admin/admins/{id}
export async function deleteAdmin(id) {
  if (USE_MOCK) {
    await delay(300)
    return {}
  }
  return del(`/admin/admins/${id}`)
}

/* ---------- نسيت كلمة المرور ----------
   ملحوظة: المسارات دي مش موجودة في ملف الـ endpoints، فهي مؤقتة — عدّلها لما الباك إند يحددها.
   الخطوات: 1) إرسال الرمز على الإيميل  2) التحقق من الرمز  3) تعيين كلمة مرور جديدة */

// 1) إرسال رمز التحقق  —  POST /api/admin/forgot-password   body: { email }
export async function requestPasswordReset({ email }) {
  if (USE_MOCK) {
    await delay(600)
    return { message: 'sent' }
  }
  return post('/admin/forgot-password', { email })
}

// 2) التحقق من الرمز  —  POST /api/admin/verify-otp   body: { email, code }
// المتوقع يرجّع reset_token (لو الباك إند بيستخدمه) لاستخدامه في الخطوة الجاية
export async function verifyResetCode({ email, code }) {
  if (USE_MOCK) {
    await delay(500)
    if (code !== MOCK_OTP) throw new Error('رمز التحقق غير صحيح')
    return { reset_token: 'mock-reset-token' }
  }
  const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/verify-otp`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  })
  if (!res.ok) throw new Error('رمز التحقق غير صحيح')
  return res.json()
}

// 3) كلمة المرور الجديدة  —  POST /api/admin/reset-password
// body: { email, code, reset_token, password, password_confirmation }
export async function resetPassword(payload) {
  if (USE_MOCK) {
    await delay(600)
    return { message: 'updated' }
  }
  return post('/admin/reset-password', payload)
}