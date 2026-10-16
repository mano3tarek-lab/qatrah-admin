import idFront from '../assets/id-front.jpg'
import idBack from '../assets/id-back.jpg'
// بيانات افتراضية للوحة التحكم — هتتبدل ببيانات الـ API لاحقاً (شوف services/api.js)

export const adminUser = {
  name: 'مدير النظام',
  email: 'admin@qatrah.app',
  initial: 'م',
}

// الملف الشخصي للمشرف  —  GET /api/admin/profile
export const adminProfile = {
  name: 'مدير النظام',
  email: 'midoo3abed@gmail.com',
  phone: '01000000000',
  role: 'مدير النظام الرئيسي',
  initial: 'م',
  permissions: [
    'إدارة المستخدمين',
    'مراجعة الاحصائيات',
    'حظر وتبرئة الحسابات',
    'إرسال الإشعارات العامة',
    'مراجعة البلاغات',
  ],
}

// path = الصفحة اللي بيفتحها العنصر (null = لسه مفيش صفحة)
export const menuItems = [
  { key: 'home', label: 'الرئيسية', icon: 'home', badge: null, path: '/dashboard' },
  { key: 'users', label: 'المستخدمين', icon: 'user', badge: 12, path: '/users' },
  { key: 'reports', label: 'البلاغات', icon: 'alert', badge: 8, path: '/reports' },
  { key: 'deleted', label: 'الحسابات المحذوفة', icon: 'ban', badge: 8, path: '/deleted' },
  { key: 'notifications', label: 'الإشعارات', icon: 'bell', badge: 20, path: '/notifications' },
  { key: 'admins', label: 'إدارة المشرفين', icon: 'shield', badge: null, path: '/admins' },
]

// tone: green | red | amber | maroon
export const stats = [
  {
    key: 'totalUsers',
    title: 'إجمالي المستخدمون',
    value: 18921,
    hint: 'اجمالي الحسابات المسجلة',
    trend: 10,
    tone: 'green',
    icon: 'users',
  },
  {
    key: 'activeEmergencies',
    title: 'الاستغاثات النشطة',
    value: 23,
    hint: 'للمستخدمين النشطين حالياً',
    trend: 10,
    tone: 'red',
    icon: 'drop',
  },
  {
    key: 'newReports',
    title: 'البلاغات الجديدة',
    value: 23,
    hint: 'بلاغات تحتاج إلى مراجعة',
    trend: 10,
    tone: 'amber',
    icon: 'alert',
  },
  {
    key: 'bannedAccounts',
    title: 'الحسابات المحظورة',
    value: 156,
    hint: 'إجمالي الحسابات المحظورة',
    trend: 10,
    tone: 'maroon',
    icon: 'ban',
  },
]

export const alerts = [
  {
    id: 1,
    userId: 1, // id المستخدم — الـ API لازم يرجّعه عشان زر "مراجعة" يفتح صفحته
    initial: 'أ',
    name: 'أحمد محمد علي السيد',
    description: 'إنشاء 3 حسابات من نفس الجهاز خلال أسبوعين',
    risk: 87,
  },
  {
    id: 2,
    userId: 3,
    initial: 'م',
    name: 'محمد عبد الرحمن كمال',
    description: 'إلغاء 5 مطابقات متتالية بدون إشعار مسبق',
    risk: 72,
  },
  {
    id: 3,
    userId: 12,
    initial: 'ع',
    name: 'عبدالحليم محمود السيد',
    description: 'إلغاء 4 مطابقات متتالية بدون إشعار مسبق',
    risk: 67,
  },
]

// percent = عرض الشريط
export const distribution = [
  { key: 'verified', label: 'موثّقة وسليمة', count: 8236, percent: 62, color: '#00A63E' },
  { key: 'active', label: 'نشطة', count: 3893, percent: 40, color: '#3B82F6' },
  { key: 'review', label: 'تحت المراجعة', count: 36, percent: 1.5, color: '#F97316' },
  { key: 'banned', label: 'محظورة', count: 184, percent: 3, color: '#7F1D1D' },
]

// status: review (مراجعة AI) | verified (موثق) | active (نشط) | banned (محظور)
// risk / trust: من 0 لـ 100
export const users = [
  { id: 1, name: 'أحمد محمد علي السيد', city: 'القاهرة', joinedAt: '15-03-2024', nationalId: '29512156789023', bloodType: 'A+', risk: 80, trust: 23, status: 'review', avatarColor: '#FF6900' },
  { id: 2, name: 'فاطمة حسن إبراهيم', city: 'الإسكندرية', joinedAt: '20-11-2023', nationalId: '30012078901234', bloodType: 'O-', risk: 12, trust: 94, status: 'verified', avatarColor: '#00A63E' },
  { id: 3, name: 'محمد عبد الرحمن كمال', city: 'الجيزة', joinedAt: '08-01-2024', nationalId: '29512156789023', bloodType: 'B+', risk: 72, trust: 41, status: 'review', avatarColor: '#FF6900' },
  { id: 4, name: 'نورا سيد أحمد عبد العزيز', city: 'القاهرة', joinedAt: '10-06-2023', nationalId: '30212345988034', bloodType: 'AB+', risk: 5, trust: 98, status: 'verified', avatarColor: '#00A63E' },
  { id: 5, name: 'كريم علاء الدين رشدي', city: 'الإسكندرية', joinedAt: '22-05-2024', nationalId: '29712345978904', bloodType: 'O+', risk: 45, trust: 62, status: 'active', avatarColor: '#2B7FFF' },
  { id: 6, name: 'سارة يوسف منصور', city: 'الجيزة', joinedAt: '01-07-2024', nationalId: '30312145678905', bloodType: 'A-', risk: 91, trust: 8, status: 'banned', avatarColor: '#82181A' },
  { id: 7, name: 'إيهاب عبدالحليم السيد', city: 'الإسكندرية', joinedAt: '22-05-2024', nationalId: '30312145678905', bloodType: 'A-', risk: 72, trust: 41, status: 'review', avatarColor: '#2B7FFF' },
  { id: 8, name: 'ممدوح إبراهيم عبدالله', city: 'الجيزة', joinedAt: '08-01-2024', nationalId: '30312145678905', bloodType: 'AB+', risk: 5, trust: 98, status: 'verified', avatarColor: '#FF6900' },
  { id: 9, name: 'عبدالرحمن محمد مروان', city: 'القاهرة', joinedAt: '10-06-2023', nationalId: '30312145678905', bloodType: 'O+', risk: 45, trust: 98, status: 'active', avatarColor: '#00A63E' },
  { id: 10, name: 'شادي أحمد إبراهيم', city: 'الجيزة', joinedAt: '01-07-2024', nationalId: '30312145678905', bloodType: 'B+', risk: 91, trust: 8, status: 'banned', avatarColor: '#82181A' },
  { id: 11, name: 'كريم علاء الدين رشدي', city: 'الإسكندرية', joinedAt: '22-05-2024', nationalId: '30312145678905', bloodType: 'B+', risk: 87, trust: 23, status: 'review', avatarColor: '#2B7FFF' },
  { id: 12, name: 'عبدالحليم محمود السيد', city: 'القاهرة', joinedAt: '03-02-2024', nationalId: '29810125678901', bloodType: 'O+', risk: 67, trust: 38, status: 'review', avatarColor: '#FF6900' },
]

/* ---------- تفاصيل المستخدم (صفحة /users/:id) ----------
   الأساس بييجي من قائمة users فوق، وده الجزء الإضافي لكل مستخدم.
   أي مستخدم مالوش تفاصيل هنا بياخد قوايم فاضية. */
const HIGH_RISK_NOTE =
  'احتمالية مرتفعة للمخالفة — يُنصح بالمراجعة اليدوية الفورية واتخاذ القرار المناسب'

export const userExtras = {
  1: {
    kyc: { front: idFront, back: idBack },
    email: 'ahmed.ali@gmail.com',
    phone: '01012345678',
    stats: { donations: 2, noShows: 8 },
    ai: {
      warnings: [
        'إنشاء 3 حسابات من نفس الجهاز خلال أسبوعين',
        'معدل إلغاء مرتفع جداً 8 إلغاءات متتالية بدون مبرر',
        'بيانات متضاربة مع السجل المدني الرسمي',
        'نشاط مشبوه في أوقات متأخرة من الليل',
      ],
      recommendation: HIGH_RISK_NOTE,
    },
    reviews: [
      { id: 1, author: 'فاطمة حسن', date: '2024-09-01', rating: 1, comment: 'لم يحضر رغم وعده المتكرر' },
      { id: 2, author: 'نورا سيد', date: '2024-08-15', rating: 2, comment: 'متأخر جداً وسلوكه غير مناسب' },
    ],
    noShows: [
      { id: 1, date: '2024-09-10', hospital: 'مستشفى قصر العيني', bloodType: 'A+', patient: 'محمود أحمد' },
      { id: 2, date: '2024-08-22', hospital: 'مستشفى السلام الدولي', bloodType: 'A+', patient: 'أميرة محمود' },
      { id: 3, date: '2024-08-05', hospital: 'مستشفى المعادي العسكري', bloodType: 'A+', patient: 'منة الله محمد' },
    ],
  },
  3: {
    kyc: { front: idFront, back: idBack },
    email: 'mohamed.kamal@gmail.com',
    phone: '01123456789',
    stats: { donations: 1, noShows: 1 },
    ai: {
      warnings: ['إلغاء متكرر للطلبات في آخر لحظة', 'بيانات متضاربة مع السجل المدني الرسمي'],
      recommendation: HIGH_RISK_NOTE,
    },
    reviews: [{ id: 1, author: 'كريم علاء', date: '2024-07-02', rating: 2, comment: 'اعتذر في آخر لحظة' }],
    noShows: [
      { id: 1, date: '2024-07-01', hospital: 'مستشفى الدمرداش', bloodType: 'B+', patient: 'سلمى عادل' },
    ],
  },
  2: {
    kyc: { front: idFront, back: idBack },
    email: 'fatma.hassan@gmail.com',
    phone: '01234567890',
    stats: { donations: 15, noShows: 0 },
    ai: { warnings: [], recommendation: null },
    reviews: [{ id: 1, author: 'أحمد محمد', date: '2024-06-12', rating: 5, comment: 'ملتزمة جداً وتعاملها راقي' }],
    noShows: [],
  },
  6: {
    email: 'sara.mansour@gmail.com',
    phone: '01012345678',
    reviews: [{ id: 1, author: 'منى سعيد', date: '2024-06-30', rating: 1, comment: 'هددتني بعد ما رفضت طلبها' }],
    noShows: [
      { id: 1, date: '2024-06-28', hospital: 'مستشفى الهرم', bloodType: 'A-', patient: 'عمر خالد' },
      { id: 2, date: '2024-06-15', hospital: 'مستشفى فيصل', bloodType: 'A-', patient: 'هالة يوسف' },
      { id: 3, date: '2024-06-02', hospital: 'مستشفى الشيخ زايد', bloodType: 'A-', patient: 'ياسر محمود' },
    ],
    stats: { donations: 0, noShows: 3 },
    ai: {
      warnings: [
        'انتحال هوية شخص آخر وتقديم وثائق رسمية مزورة',
        'تهديد متبرعين عبر الرسائل الخاصة بعد رفض الطلب',
        'بيانات متضاربة مع السجل المدني الرسمي',
        'التحايل على نظام المراجعة باستخدام حسابات متعددة',
      ],
      recommendation: HIGH_RISK_NOTE,
    },
  },
  7: {
    email: 'ehab.abdelhalim@gmail.com',
    phone: '01098765432',
    stats: { donations: 3, noShows: 4 },
    ai: {
      warnings: ['إنشاء حسابين من نفس الجهاز', 'نشاط مشبوه في أوقات متأخرة من الليل'],
      recommendation: HIGH_RISK_NOTE,
    },
  },
  11: {
    email: 'karim.rushdy@gmail.com',
    phone: '01156781234',
    stats: { donations: 0, noShows: 5 },
    ai: {
      warnings: ['معدل إلغاء مرتفع جداً بدون مبرر', 'بيانات متضاربة مع السجل المدني الرسمي', 'نشاط مشبوه في أوقات متأخرة من الليل'],
      recommendation: HIGH_RISK_NOTE,
    },
  },
}

/* ---------- البلاغات والشكاوى (صفحة /reports) ----------
   status: pending | approved | rejected
   reportedUserId: بيفتح صفحة تفاصيل المستخدم (لو null الاسم مش لينك) */
export const reports = [
  {
    id: 1,
    reporter: 'منه حسن أحمد',
    reported: 'أحمد علي السيد',
    reportedUserId: 1,
    reason: 'سلوك مسيء وتحرش',
    details: 'قام المستخدم بإرسال رسائل مزعجة وتهديدية عبر المنصة بعد رفض طلب التبرع',
    date: '2024-09-20',
    status: 'pending',
  },
  {
    id: 2,
    reporter: 'نورا سيد أحمد',
    reported: 'كريم علاء الدين',
    reportedUserId: 5,
    reason: 'سلوك مسيء وتحرش',
    details: 'وافق على التبرع 3 مرات خلال شهر واحد ولم يحضر في أي مرة دون إخطار مسبق',
    date: '2024-09-15',
    status: 'pending',
  },
  {
    id: 3,
    reporter: 'محمد أحمد',
    reported: 'سارة يوسف منصور',
    reportedUserId: 6,
    reason: 'انتحال هوية مزيفة',
    details: 'تدعي أن فصيلة دمها O- لكن الفحص الطبي أثبت خلاف ذلك وبطاقتها مزيفة',
    date: '2024-09-15',
    status: 'approved',
  },
  {
    id: 4,
    reporter: 'خالد عبد الله',
    reported: 'مريم محمد السيد',
    reportedUserId: null,
    reason: 'إساءة استخدام المنصة',
    details: 'تدعي أن فصيلة دمها O- لكن الفحص الطبي أثبت خلاف ذلك وبطاقتها مزيفة',
    date: '2024-09-12',
    status: 'rejected',
  },
]

/* ---------- الحسابات المحذوفة (صفحة /deleted) ---------- */
export const deletedAccounts = [
  { id: 1, name: 'عمر خالد السيد مرسي', email: 'omar.khaled@gmail.com', deletedAt: '2026-09-10', reason: 'انتهاك متكرر لشروط الاستخدام وتهديد مستخدمين آخرين' },
  { id: 2, name: 'منى إبراهيم طه', email: 'mona.ibrahim@gmail.com', deletedAt: '2027-01-10', reason: 'طلب المستخدم حذف حسابها شخصياً' },
  { id: 3, name: 'يوسف رمضان علي نجم', email: 'yousef.ramadan@outlook.com', deletedAt: '2027-10-30', reason: 'تقديم بيانات وهوية مزيفة وانتحال شخصية آخر' },
  { id: 4, name: 'ريم أسامة شوقي', email: 'reem.osama@gmail.com', deletedAt: '2028-09-01', reason: 'المستخدم انتقل لمنطقة أخرى ويريد إعادة التسجيل' },
]

/* ---------- الإشعارات العامة / صندوق الوارد (صفحة /inbox) ----------
   type: alert | report | ai | success   (بيحدد الأيقونة واللون)
   link: الصفحة اللي بيفتحها "فتح الصفحة" (null = مفيش زرار)
   time: نص جاهز للعرض (الـ API الحقيقي هيرجّع تاريخ وهنحوله) */
export const inboxNotifications = [
  { id: 1, type: 'alert', unread: true, title: 'تنبيه AI عاجل: مؤشر خطر 87', body: 'الحساب "أحمد محمد علي السيد" تجاوز حد الخطر بعد رصد 3 حسابات من نفس الجهاز.', time: 'منذ 6 دقائق', link: '/users/1' },
  { id: 2, type: 'report', unread: true, title: 'بلاغ جديد بانتظار المراجعة', body: 'قدّم خالد عبد الله بلاغاً ضد "محمد عبد الرحمن كمال" بسبب إساءة استخدام المنصة.', time: 'منذ 32 دقيقة', link: '/reports' },
  { id: 3, type: 'alert', unread: true, title: 'نشاط مشبوه في أوقات متأخرة', body: 'رصد النظام محاولات تسجيل دخول متكررة على حساب محظور سابقاً.', time: 'منذ ساعتين', link: '/users/6' },
  { id: 4, type: 'ai', unread: false, title: 'تحديث نموذج الذكاء الاصطناعي', body: 'تم تحديث نموذج كشف الاحتيال إلى الإصدار 2.4 وزادت دقة الكشف بنسبة 6%.', time: 'أمس، 09:15', link: null },
  { id: 5, type: 'success', unread: false, title: 'تم إرسال الإشعار العام', body: 'وصل إشعار "حملة التبرع الشتوية" إلى 12,431 مستخدماً بنجاح.', time: 'أمس، 08:40', link: '/notifications' },
  { id: 6, type: 'report', unread: false, title: 'بلاغ تم قبوله تلقائياً', body: 'اكتمل التحقق من البلاغ رقم #3 وتم اتخاذ الإجراء ضد الحساب المُبلَّغ عنه.', time: 'قبل يومين', link: '/reports' },
  { id: 7, type: 'success', unread: false, title: 'تم إرسال الإشعار العام', body: 'وصل إشعار "حملة التبرع الشتوية" إلى 12,431 مستخدماً بنجاح.', time: 'قبل أسبوعين', link: '/notifications' },
]

// المشرفين  —  GET /api/admin/admins
// is_self = المشرف الحالي (مفيش ليه تعطيل أو حذف)  |  status: active | disabled
export const admins = [
  { id: 1, name: 'مدير النظام', email: 'mano3tarek@gmail.com', phone: '01000000000', status: 'active', created_at: '2023-01-10', is_self: true },
  { id: 2, name: 'هبة محمود الشريف', email: 'heba.sherif@qatrah.app', phone: '01098765432', status: 'active', created_at: '2023-06-18', is_self: false },
  { id: 3, name: 'طارق سمير فؤاد', email: 'tarek.fouad@qatrah.app', phone: '01155512345', status: 'active', created_at: '2024-02-03', is_self: false },
  { id: 4, name: 'دينا عادل حجازي', email: 'dina.hegazy@qatrah.app', phone: '01234567890', status: 'disabled', created_at: '2024-05-27', is_self: false },
  { id: 5, name: 'ياسر إبراهيم نصار', email: 'yasser.nassar@qatrah.app', phone: '01512348765', status: 'disabled', created_at: '2024-08-14', is_self: false },
]