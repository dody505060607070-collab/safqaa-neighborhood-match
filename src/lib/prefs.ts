import { useSyncExternalStore, type ReactNode } from "react";
import SCREENS_EN from "./i18n-en.json";

export type Lang = "ar" | "en";
export type Theme = "light" | "dark";
export interface UiPrefs { lang: Lang; theme: Theme }
const KEY = "safqa-ui-v1";
const DEFAULTS: UiPrefs = { lang: "ar", theme: "light" };
let prefs: UiPrefs = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

function apply() {
  if (typeof document === "undefined") return;
  const h = document.documentElement;
  h.lang = prefs.lang; h.dir = prefs.lang === "ar" ? "rtl" : "ltr";
  h.classList.toggle("dark", prefs.theme === "dark");
}
/** Call from an effect on the client only. */
export function loadUiPrefs() {
  if (loaded) return; loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) prefs = { ...DEFAULTS, ...JSON.parse(raw) }; } catch { /* ignore */ }
  apply(); subs.forEach((f) => f());
}
export function setUiPrefs(p: Partial<UiPrefs>) {
  prefs = { ...prefs, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
  apply(); subs.forEach((f) => f());
}
export function useUiPrefs(): UiPrefs {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => prefs, () => DEFAULTS);
}

const EN: Record<string, string> = {
'ملف المكتب': 'Office profile', 'ملف المكتب العقاري': 'Real estate office profile', 'زيارات الملف': 'Profile views', 'زوار الملف': 'Profile visitors', 'جلسات المكتب': 'Office sessions', 'عملاء المحادثات': 'Conversation clients', 'عروض مرسلة': 'Sent offers', 'رسائل المحادثات': 'Chat messages', 'بيانات المنشأة': 'Business details', 'رقم واتساب لاستقبال الطلبات': 'WhatsApp number for requests', 'المسؤول غير محدد': 'Manager not specified', 'لم تُضف نبذة عن المكتب': 'No office description added', 'اتصال': 'Call', 'الاشتراك ونطاق الخدمة': 'Subscription & coverage', 'ينتهي في': 'Ends on', 'الأيام المتبقية': 'Days remaining', 'لا يوجد اشتراك نشط': 'No active subscription', 'موقع المكتب': 'Office location', 'العنوان غير مضاف': 'Address not added', 'الموقع غير مضاف': 'Location not added', 'فتح الخريطة': 'Open map', 'عقارات المكتب': 'Office properties', 'لا توجد عقارات مسجلة': 'No registered properties', 'مستندات المكتب': 'Office documents', 'مراجعة المكتب': 'Review office', 'حُفظ القرار': 'Decision saved', 'تعذّر تحميل ملف المكتب': 'Unable to load office profile',
  'سجل إرسال واتساب': 'WhatsApp send history', 'إرسال المهمة مجددًا': 'Resend task', 'توقف الإرسال بعد المحاولات؛ أعد الإرسال يدويًا': 'Retries exhausted; resend manually', 'تمت معالجة طلب الإرسال؛ راجع السجل': 'Send request processed; check history', 'إعادة الإرسال قد تكرر رسالة وصلت بالفعل. هل تريد المتابعة؟': 'Resending may duplicate a received message. Continue?',
  'الموظفون': 'Employees', 'الموظفون والمهام': 'Employees & tasks', 'مهام مفتوحة': 'Open tasks', 'مهام مكتملة': 'Completed tasks', 'مهمة جديدة': 'New task', 'تعديل المهمة': 'Edit task', 'إضافة موظف': 'Add employee', 'تعديل الموظف': 'Edit employee', 'اسم الموظف': 'Employee name', 'المسمى الوظيفي (اختياري)': 'Job title (optional)', 'تفاصيل المهمة': 'Task details', 'مهمة عاجلة': 'Urgent task', 'روابط (اختياري)': 'Links (optional)', 'صورة أو ملف (اختياري)': 'Image or file (optional)', 'حفظ المهمة': 'Save task', 'حفظ الموظف': 'Save employee', 'بحث المهام': 'Search tasks', 'غير محدد': 'Unassigned', 'عاجلة': 'Urgent', 'قيد العمل': 'In progress', 'مفتوحة': 'Open', 'مكتملة': 'Completed', 'لا توجد مهام': 'No tasks', 'لا يوجد موظفون': 'No employees', 'نشط': 'Active', 'غير نشط': 'Inactive', 'تلقائية': 'Automatic', 'بانتظار إرسال واتساب': 'WhatsApp send pending', 'قبله خادم واتساب · الوصول غير مؤكد': 'Accepted by WhatsApp server · delivery unconfirmed', 'المهام': 'Tasks', 'المسؤول': 'Assignee', 'موعد المهمة': 'Due date', 'إزالة المرفقات': 'Remove attachments', 'إغلاق': 'Close',
  ...(SCREENS_EN as Record<string, string>),
  "الرئيسية": "Home", "طلباتي": "My requests", "الرسائل": "Messages", "حسابي": "Account", "الطلبات": "Requests", "عروضي": "My offers", "عقاراتي": "Properties",
  "الإشعارات": "Notifications", "عرض كل الإشعارات": "View all notifications", "لا توجد إشعارات": "No notifications", "رسالة جديدة": "New message",
  "تعديل البيانات": "Edit profile", "الخصوصية والإشعارات": "Privacy & notifications", "لوحة المكتب": "Office dashboard", "سجّل مكتبك العقاري": "Register your office",
  "الدعم والمساعدة": "Help & support", "الأسئلة الشائعة": "FAQ", "من نحن": "About us", "الشروط والخصوصية": "Terms & privacy",
  "الإعدادات": "Settings", "اللغة": "Language", "المظهر": "Appearance", "نهاري": "Light", "ليلي": "Dark", "تسجيل الخروج": "Sign out",
  "مرحبًا بك": "Welcome", "مرحبًا": "Hello", "طلب عقار جديد": "New property request", "وش العقار\nاللي تبحث عنه؟": "What property\nare you looking for?",
  "قدّم طلبك": "Submit request", "استقبل العروض": "Get offers", "اختر الأنسب": "Pick the best", "رجوع": "Back",
};
export function useT() {
  const { lang } = useUiPrefs();
  return (s: string) => (lang === "en" ? EN[s] ?? s : s);
}
/** Translate a node only when it is a plain string. */
export function useTn() {
  const t = useT();
  return (n: ReactNode) => (typeof n === "string" ? t(n) : n);
}
