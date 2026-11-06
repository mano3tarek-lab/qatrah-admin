const configuredBaseUrl = import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev'
const baseUrl = configuredBaseUrl.replace(/\/+$/, '')
const apiBaseUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`

const menuItems = [
  { key: 'home', label: 'الرئيسية', icon: 'home', badge: null, path: '/dashboard' },
  { key: 'users', label: 'المستخدمين', icon: 'user', badge: null, path: '/users' },
  { key: 'reports', label: 'البلاغات', icon: 'alert', badge: null, path: '/reports' },
  { key: 'deleted', label: 'الحسابات المحذوفة', icon: 'ban', badge: null, path: '/deleted' },
  { key: 'notifications', label: 'الإشعارات', icon: 'bell', badge: null, path: '/notifications' },
  { key: 'admins', label: 'إدارة المشرفين', icon: 'shield', badge: null, path: '/admins' },
]

const statCards = [
  {
    key: 'totalUsers',
    title: 'إجمالي المستخدمون',
    hint: 'اجمالي الحسابات المسجلة',
    tone: 'green',
    icon: 'users',
    fields: ['total_users', 'totalUsers', 'users_count', 'users_total', 'total_accounts'],
  },
  {
    key: 'activeEmergencies',
    title: 'الاستغاثات النشطة',
    hint: 'للمستخدمين النشطين حالياً',
    tone: 'red',
    icon: 'drop',
    fields: ['active_emergencies', 'active_blood_requests', 'active_requests', 'activeBloodRequests', 'activeEmergencies'],
  },
  {
    key: 'newReports',
    title: 'البلاغات الجديدة',
    hint: 'بلاغات تحتاج إلى مراجعة',
    tone: 'amber',
    icon: 'alert',
    fields: ['new_reports', 'pending_reports', 'pending_reports_count', 'newReports'],
  },
  {
    key: 'bannedAccounts',
    title: 'الحسابات المحظورة',
    hint: 'إجمالي الحسابات المحظورة',
    tone: 'maroon',
    icon: 'ban',
    fields: ['banned_accounts', 'banned_users', 'banned_count', 'bannedAccounts'],
  },
]

async function request(path, { method = 'GET', body, authenticated = true } = {}) {
  const headers = {
    Accept: 'application/json',
    'ngrok-skip-browser-warning': 'true',
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (authenticated) {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const text = await response.text()
  let payload
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      if (response.ok) throw new Error('استجابة غير صالحة من الخادم')
      payload = { message: text }
    }
  }

  if (!response.ok) {
    const validationErrors = payload?.errors
      ? Object.values(payload.errors).flat().join(' ')
      : ''
    throw new Error(validationErrors || payload?.message || 'تعذر تنفيذ الطلب')
  }

  return payload
}

const get = (path) => request(path)
const post = (path, body) => request(path, { method: 'POST', body })
const put = (path, body) => request(path, { method: 'PUT', body })
const del = (path) => request(path, { method: 'DELETE' })

function unwrap(payload) {
  let value = payload
  while (value && !Array.isArray(value) && Object.hasOwn(value, 'data')) {
    value = value.data
  }
  return value
}

function records(payload, label) {
  const value = unwrap(payload)
  if (Array.isArray(value)) return value
  for (const key of ['items', 'users', 'reports', 'admins', 'alerts']) {
    const list = value?.[key]
    if (Array.isArray(list)) return list
    if (Array.isArray(list?.data)) return list.data
  }
  throw new Error(`صيغة قائمة ${label} غير متوقعة من الخادم`)
}

function firstValue(source, keys) {
  for (const key of keys) {
    if (source?.[key] !== undefined && source[key] !== null) return source[key]
  }
  return undefined
}

function numericValue(source, keys, label) {
  const value = firstValue(source, keys)
  const number = Number(value)
  if (value === undefined || !Number.isFinite(number)) {
    throw new Error(`استجابة الخادم لا تحتوي على ${label}`)
  }
  return number
}

function statusKey(value) {
  if (['under_review', 'pending_review', 'flagged', 'needs_review'].includes(value)) return 'review'
  if (['auto_banned', 'blocked'].includes(value)) return 'banned'
  return value
}

function normalizeUser(user) {
  const profile = user.profile ?? {}
  const name = firstValue(user, ['name', 'full_name']) ?? firstValue(profile, ['name', 'full_name'])
  if (!name) throw new Error('بيانات مستخدم غير مكتملة: الاسم غير موجود')
  const id = firstValue(user, ['id', 'user_id'])
  if (id === undefined) throw new Error('بيانات مستخدم غير مكتملة: المعرف غير موجود')

  const rawStatus = firstValue(user, ['status', 'account_status'])
  const status = statusKey(rawStatus ?? (user.is_flagged ? 'review' : 'active'))
  const colors = { review: '#FF6900', verified: '#00A63E', active: '#2B7FFF', banned: '#82181A' }

  return {
    ...user,
    id,
    name,
    city: firstValue(user, ['city', 'governorate', 'city_name']) ?? firstValue(profile, ['city', 'governorate', 'city_name']) ?? '—',
    joinedAt: firstValue(user, ['joinedAt', 'joined_at', 'created_at']) ?? '—',
    nationalId: firstValue(user, ['nationalId', 'national_id']) ?? firstValue(profile, ['nationalId', 'national_id']) ?? '—',
    bloodType: firstValue(user, ['bloodType', 'blood_type', 'blood_group']) ?? firstValue(profile, ['bloodType', 'blood_type', 'blood_group']) ?? '—',
    risk: numericValue(user, ['risk', 'risk_score'], 'مؤشر خطر المستخدم'),
    trust: numericValue(user, ['trust', 'trust_score', 'trust_points'], 'نقاط ثقة المستخدم'),
    status,
    avatarColor: user.avatarColor ?? colors[status] ?? '#2B7FFF',
  }
}

function normalizeReview(review, index) {
  return {
    id: firstValue(review, ['id', 'rating_id']) ?? index,
    author: firstValue(review, ['author', 'reviewer_name', 'user_name']) ?? '—',
    date: firstValue(review, ['date', 'created_at']) ?? '—',
    rating: numericValue(review, ['rating', 'score'], 'تقييم المراجعة'),
    comment: firstValue(review, ['comment', 'review', 'content']) ?? '',
  }
}

function normalizeNoShow(item, index) {
  return {
    id: firstValue(item, ['id', 'request_id']) ?? index,
    date: firstValue(item, ['date', 'created_at']) ?? '—',
    hospital: firstValue(item, ['hospital', 'hospital_name']) ?? '—',
    bloodType: firstValue(item, ['bloodType', 'blood_type', 'blood_group']) ?? '—',
    patient: firstValue(item, ['patient', 'patient_name']) ?? '—',
  }
}

function normalizeUserDetails(payload) {
  const user = payload?.user ?? payload
  const profile = user.profile ?? {}
  const normalized = normalizeUser({
    ...user,
    risk: firstValue(user, ['risk', 'risk_score']) ?? firstValue(user?.ai_monitoring, ['risk_score']),
    trust: firstValue(user, ['trust', 'trust_score', 'trust_points']),
  })
  const stats = user.stats ?? {}
  const ai = user.ai ?? user.ai_monitoring ?? {}
  const documents = user.kyc ?? user.id_documents ?? user.documents ?? {}
  const warnings = firstValue(ai, ['warnings', 'ai_reasons', 'reasons'])
    ?? firstValue(user, ['ai_reasons'])
    ?? []
  const reviews = firstValue(user, ['reviews', 'ratings']) ?? []
  const noShows = firstValue(user, ['noShows', 'no_shows', 'no_show_records']) ?? []

  return {
    ...normalized,
    email: firstValue(user, ['email']) ?? firstValue(profile, ['email']) ?? '—',
    phone: firstValue(user, ['phone']) ?? firstValue(profile, ['phone']) ?? '—',
    stats: {
      donations: firstValue(stats, ['donations', 'donation_count', 'donations_count']) ?? 0,
      noShows: firstValue(stats, ['noShows', 'no_shows', 'no_show_count']) ?? noShows.length,
    },
    ai: {
      warnings: Array.isArray(warnings) ? warnings : [warnings],
      recommendation: firstValue(ai, ['recommendation', 'ai_recommendation'])
        ?? firstValue(user, ['ai_recommendation'])
        ?? null,
    },
    kyc: {
      front: firstValue(documents, ['front', 'front_id', 'front_id_url', 'front_image'])
        ?? firstValue(user, ['front_id_url', 'national_id_front_url'])
        ?? null,
      back: firstValue(documents, ['back', 'back_id', 'back_id_url', 'back_image'])
        ?? firstValue(user, ['back_id_url', 'national_id_back_url'])
        ?? null,
    },
    reviews: Array.isArray(reviews) ? reviews.map(normalizeReview) : [],
    noShows: Array.isArray(noShows) ? noShows.map(normalizeNoShow) : [],
  }
}

function normalizeAlert(alert) {
  const user = alert.user ?? {}
  const name = firstValue(alert, ['name', 'user_name', 'full_name']) ?? firstValue(user, ['name', 'full_name'])
  const userId = firstValue(alert, ['userId', 'user_id']) ?? firstValue(user, ['id', 'user_id'])
  if (!name || userId === undefined) {
    throw new Error('بيانات تنبيه غير مكتملة من الخادم')
  }

  return {
    ...alert,
    id: firstValue(alert, ['id', 'user_id']),
    userId,
    name,
    initial: alert.initial ?? name.trim()[0] ?? '',
    description: firstValue(alert, ['description', 'reason', 'flag_reason']) ?? '—',
    risk: numericValue(alert, ['risk', 'risk_score'], 'مؤشر خطر التنبيه'),
  }
}

function normalizeDistribution(summary, stats) {
  const raw = firstValue(summary, [
    'distribution',
    'user_status_breakdown',
    'user_status_counts',
    'account_status_counts',
    'account_status_breakdown',
    'status_breakdown',
    'users_by_status',
  ]) ?? firstValue(stats, [
    'distribution',
    'user_status_breakdown',
    'user_status_counts',
    'account_status_counts',
    'account_status_breakdown',
    'status_breakdown',
    'users_by_status',
  ]) ?? summary
  const entries = Array.isArray(raw)
    ? raw.reduce((result, item) => {
        const key = statusKey(firstValue(item, ['key', 'status', 'account_status']))
        if (key) result[key] = firstValue(item, ['count', 'total', 'value'])
        return result
      }, {})
    : raw

  if (!entries || typeof entries !== 'object') {
    throw new Error('استجابة إحصائيات لوحة التحكم لا تحتوي على توزيع حالات الحسابات')
  }

  const categories = [
    { key: 'verified', label: 'موثّقة وسليمة', fields: ['verified', 'verified_users', 'verified_count'], color: '#00A63E' },
    { key: 'active', label: 'نشطة', fields: ['active_users', 'active_accounts', 'active_count', 'active'], color: '#3B82F6' },
    { key: 'review', label: 'تحت المراجعة', fields: ['review', 'under_review', 'under_review_users', 'under_review_count', 'pending_review', 'flagged'], color: '#F97316' },
    { key: 'banned', label: 'محظورة', fields: ['banned', 'banned_users', 'banned_count'], color: '#7F1D1D' },
  ]
  const total = numericValue(stats, statCards[0].fields, 'إجمالي المستخدمين')

  return categories.map((category) => {
    const count = numericValue(entries, category.fields, `عدد الحسابات ${category.label}`)
    return {
      key: category.key,
      label: category.label,
      count,
      percent: total > 0 ? (count / total) * 100 : 0,
      color: category.color,
    }
  })
}

export async function getShell() {
  const admin = await getProfile()
  return {
    admin: { name: admin.name, email: admin.email, initial: admin.name?.trim()[0] },
    menu: menuItems,
  }
}

export async function getDashboardData() {
  const [statsResponse, alertsResponse] = await Promise.all([
    get('/admin/dashboard/stats'),
    get('/admin/dashboard/urgent-alerts'),
  ])
  const summary = unwrap(statsResponse)
  const rawStats = summary?.stats ?? summary
  const stats = Array.isArray(rawStats)
    ? rawStats.reduce((result, item) => {
        const key = firstValue(item, ['key', 'name', 'metric'])
        if (key) result[key] = firstValue(item, ['value', 'count', 'total'])
        return result
      }, {})
    : rawStats
  const alerts = records(alertsResponse, 'التنبيهات').map(normalizeAlert)

  const cards = statCards.map((card) => ({
    key: card.key,
    title: card.title,
    hint: card.hint,
    tone: card.tone,
    icon: card.icon,
    value: numericValue(stats, card.fields, card.title),
    trend: firstValue(stats, [`${card.key}_trend`, `${card.key}Trend`, 'trend']) ?? null,
  }))

  return { stats: cards, alerts, distribution: normalizeDistribution(summary, stats) }
}

export async function getUsers() {
  return records(await get('/admin/users?page=1'), 'المستخدمين').map(normalizeUser)
}

export async function getUserDetails(id) {
  return normalizeUserDetails(unwrap(await get(`/admin/users/${encodeURIComponent(id)}`)))
}

export async function banUser(id) {
  await post(`/admin/users/${encodeURIComponent(id)}/ban`)
  return { status: 'banned' }
}

export async function unbanUser(id) {
  await post(`/admin/users/${encodeURIComponent(id)}/unban`)
  return { status: 'active' }
}

export async function dismissFlag(id) {
  await post(`/admin/users/${encodeURIComponent(id)}/dismiss-flag`)
  return { status: 'active' }
}

function normalizeReport(report) {
  const reporter = report.reporter
  const reportedUser = report.reported_user ?? report.reportedUser
    ?? (typeof report.reported === 'object' ? report.reported : {})
  const reportedName = typeof report.reported === 'object' ? undefined : report.reported
  return {
    ...report,
    id: firstValue(report, ['id', 'report_id']),
    reporter: (typeof reporter === 'object' ? firstValue(reporter, ['name', 'full_name']) : reporter)
      ?? firstValue(report, ['reporter_name', 'reporter_full_name'])
      ?? '—',
    reported: firstValue(report, ['reported_user_name', 'reported_name']) ?? reportedName
      ?? firstValue(reportedUser, ['name', 'full_name'])
      ?? '—',
    reportedUserId: firstValue(report, ['reportedUserId', 'reported_user_id'])
      ?? firstValue(reportedUser, ['id', 'user_id']),
    reason: firstValue(report, ['reason', 'report_reason', 'reason_label']) ?? '—',
    details: firstValue(report, ['details', 'description', 'message']) ?? '—',
    date: firstValue(report, ['date', 'created_at']) ?? '—',
    status: firstValue(report, ['status']) ?? 'pending',
  }
}

export async function getReports() {
  return records(await get('/admin/reports?status=pending&page=1'), 'البلاغات').map(normalizeReport)
}

export async function approveReport(id) {
  await post(`/admin/reports/${encodeURIComponent(id)}/approve`)
  return { status: 'approved' }
}

export async function rejectReport(id) {
  await post(`/admin/reports/${encodeURIComponent(id)}/reject`)
  return { status: 'rejected' }
}

export async function getDeletedAccounts() {
  return records(await get('/admin/users/deleted-accounts?page=1'), 'الحسابات المحذوفة').map((account) => {
    const user = account.user ?? account
    return {
      ...account,
      id: firstValue(account, ['id', 'user_id']) ?? firstValue(user, ['id', 'user_id']),
      name: firstValue(account, ['name', 'full_name']) ?? firstValue(user, ['name', 'full_name']) ?? '—',
      email: firstValue(account, ['email']) ?? firstValue(user, ['email']) ?? '—',
      deletedAt: firstValue(account, ['deletedAt', 'deleted_at']) ?? '—',
      reason: firstValue(account, ['reason', 'deletion_reason']) ?? '—',
    }
  })
}

export async function sendBroadcast({ title, body, target_topic = 'all_users' }) {
  return post('/admin/broadcast', { title, body, target_topic })
}

export async function getProfile() {
  const response = unwrap(await get('/admin/profile'))
  const data = response?.admin ?? response?.profile ?? response
  if (!data || typeof data !== 'object') {
    throw new Error('صيغة بيانات الملف الشخصي غير متوقعة من الخادم')
  }
  const profile = { ...data }
  if (!profile.name || !profile.email) {
    throw new Error('استجابة الملف الشخصي لا تحتوي على اسم المشرف وبريده الإلكتروني')
  }
  profile.phone ??= ''
  profile.role ??= profile.role_name ?? 'مشرف النظام'
  profile.permissions ??= []
  if (!Array.isArray(profile.permissions)) profile.permissions = []
  if (profile?.name && profile?.email) saveAdmin(profile)
  return profile
}

function saveAdmin(admin) {
  const name = admin?.name
  const email = admin?.email
  if (name && email) localStorage.setItem('admin', JSON.stringify({ name, email }))
}

export async function updateProfile({ name, email, phone }) {
  const response = unwrap(await put('/admin/profile', { name, email, phone }))
  const profile = response?.admin ?? response?.profile ?? response
  const saved = {
    ...profile,
    name: profile?.name ?? name,
    email: profile?.email ?? email,
    phone: profile?.phone ?? phone,
  }
  saveAdmin(saved)
  return saved
}

export async function changePassword({ current_password, password, password_confirmation }) {
  return post('/auth/change-password', {
    current_password,
    new_password: password,
    new_password_confirmation: password_confirmation,
  })
}

export async function login({ email, password, remember = true }) {
  const response = await request('/auth/login', {
    method: 'POST',
    authenticated: false,
    body: { login: email, password, remember },
  })
  const result = unwrap(response)
  const token = firstValue(result, ['token', 'access_token'])
  if (!token) throw new Error('استجابة تسجيل الدخول لا تحتوي على رمز الدخول')

  localStorage.removeItem('token')
  sessionStorage.removeItem('token')
  if (remember) localStorage.setItem('token', token)
  else sessionStorage.setItem('token', token)
  saveAdmin(result.admin ?? result.user)
  return result
}

export async function logout() {
  try {
    return await post('/auth/logout', {})
  } finally {
    localStorage.removeItem('token')
    sessionStorage.removeItem('token')
    localStorage.removeItem('admin')
  }
}

export async function getAdmins() {
  return records(await get('/admin/admins'), 'المشرفين').map(normalizeAdmin)
}

function normalizeAdmin(admin) {
  let currentAdmin
  try {
    currentAdmin = JSON.parse(localStorage.getItem('admin') || 'null')
  } catch {
    currentAdmin = null
  }
  const status = firstValue(admin, ['status'])
    ?? (admin.is_active === false || admin.is_active === 0 ? 'disabled' : 'active')
  const id = firstValue(admin, ['id', 'admin_id'])
  if (id === undefined) throw new Error('بيانات مشرف غير مكتملة: المعرف غير موجود')
  return {
    ...admin,
    id,
    name: firstValue(admin, ['name', 'full_name']) ?? '—',
    email: firstValue(admin, ['email']) ?? '—',
    phone: firstValue(admin, ['phone']) ?? '—',
    status: status === 'inactive' ? 'disabled' : status,
    created_at: firstValue(admin, ['created_at', 'createdAt']) ?? '—',
    is_self: Boolean(admin.is_self || (currentAdmin?.email && currentAdmin.email === admin.email)),
  }
}

export async function createAdmin(payload) {
  const result = unwrap(await post('/admin/admins', payload))
  const admin = result?.admin ?? result
  if (!admin || typeof admin !== 'object' || !firstValue(admin, ['id', 'admin_id'])) {
    throw new Error('استجابة إنشاء المشرف غير مكتملة من الخادم')
  }
  return normalizeAdmin(admin)
}

export async function disableAdmin(id) {
  return post(`/admin/admins/${encodeURIComponent(id)}/disable`)
}

export async function enableAdmin(id) {
  return post(`/admin/admins/${encodeURIComponent(id)}/enable`)
}

export async function deleteAdmin(id) {
  return del(`/admin/admins/${encodeURIComponent(id)}`)
}

export async function requestPasswordReset({ email }) {
  return request('/auth/forgot-password', {
    method: 'POST',
    authenticated: false,
    body: { email },
  })
}

export async function resetPassword({ email, otp, password, password_confirmation }) {
  return request('/auth/reset-password', {
    method: 'POST',
    authenticated: false,
    body: { email, otp, password, password_confirmation },
  })
}
