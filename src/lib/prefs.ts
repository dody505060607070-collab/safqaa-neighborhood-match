import { Children, Fragment, isValidElement, cloneElement, useSyncExternalStore, type ReactNode, type ReactElement } from "react";
import SCREENS_EN from "./i18n-en.json";
import SCREENS_UR from './i18n-ur.json';
import EXTRA from './i18n-extra.json';
import AUTO from './i18n-auto.json';
import { isDesignPreview } from './design-preview';

export type Lang = "ar" | "en" | "ur";
export const langDirection = (lang: Lang) => lang === 'en' ? 'ltr' : 'rtl';
export type Theme = "light" | "dark";
export interface UiPrefs { lang: Lang; theme: Theme }
// v2: the night theme became the default for everyone, so older saved "light" values are ignored once.
const KEY = "safqa-ui-v2";
const LEGACY_KEY = "safqa-ui-v1";
export const DEFAULT_THEME: Theme = "dark";
const DEFAULTS: UiPrefs = { lang: "ar", theme: DEFAULT_THEME };
let prefs: UiPrefs = DEFAULTS;
let loaded = false;
const subs = new Set<() => void>();

// English place names are large, so they load only when English is chosen.
let LOCATION_EN: Record<string, string> = {};
let locationsRequested = false;
function ensureLanguageData(lang: Lang) {
  if (lang !== 'en' || locationsRequested || typeof window === 'undefined') return;
  locationsRequested = true;
  void import('./location-labels-en.json').then((m) => { LOCATION_EN = m.default as Record<string, string>; cache.en.clear(); prefs = { ...prefs }; subs.forEach((f) => f()); }).catch(() => { locationsRequested = false; });
}
// Custom option labels come from the in-memory app state (registered by the store).
type CatalogLabel = { label_ar: string; label_en?: string; label_ur?: string };
let catalogSource: () => readonly CatalogLabel[] | undefined = () => undefined;
let catalogRef: readonly CatalogLabel[] | undefined;
let catalogMap = new Map<string, CatalogLabel>();
export function registerCatalogLabels(source: () => readonly CatalogLabel[] | undefined) { catalogSource = source; }
function catalogLabel(s: string) {
  const list = catalogSource();
  if (list !== catalogRef) { catalogRef = list; catalogMap = new Map((list ?? []).map((o) => [o.label_ar, o])); }
  return catalogMap.get(s);
}

function apply() {
  ensureLanguageData(prefs.lang);
  if (typeof document === "undefined") return;
  const h = document.documentElement;
  h.lang = prefs.lang; h.dir = langDirection(prefs.lang);
  h.classList.toggle("dark", prefs.theme === "dark");
}
/** Call from an effect on the client only. */
export function loadUiPrefs() {
  if (loaded) return; loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); prefs = { lang: ['ar','en','ur'].includes(p.lang) ? p.lang : 'ar', theme: p.theme === 'light' ? 'light' : 'dark' }; }
    else { const old = localStorage.getItem(LEGACY_KEY); const p = old ? JSON.parse(old) : {}; prefs = { lang: ['ar','en','ur'].includes(p.lang) ? p.lang : 'ar', theme: DEFAULT_THEME }; }
  } catch { /* ignore */ }
  apply(); subs.forEach((f) => f());
}
export function setUiPrefs(p: Partial<UiPrefs>) {
  prefs = { ...prefs, ...p };
  try { if (!isDesignPreview()) localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
  apply(); subs.forEach((f) => f());
}
export function useUiPrefs(): UiPrefs {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => prefs, () => DEFAULTS);
}

export function currentLang(): Lang { return prefs.lang; }
export function currentTheme(): Theme { return prefs.theme; }
export function localeFor(lang: Lang): string { return lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : lang === 'ur' ? 'ur-PK-u-nu-latn-ca-gregory' : 'en-GB'; }

const EN: Record<string, string> = {
'ملف المكتب': 'Office profile', 'ملف المكتب العقاري': 'Real estate office profile', 'زيارات الملف': 'Profile views', 'زوار الملف': 'Profile visitors', 'جلسات المكتب': 'Office sessions', 'عملاء المحادثات': 'Conversation clients', 'عروض مرسلة': 'Sent offers', 'رسائل المحادثات': 'Chat messages', 'بيانات المنشأة': 'Business details', 'رقم واتساب لاستقبال الطلبات': 'WhatsApp number for requests', 'المسؤول غير محدد': 'Manager not specified', 'لم تُضف نبذة عن المكتب': 'No office description added', 'اتصال': 'Call', 'الاشتراك ونطاق الخدمة': 'Subscription & coverage', 'ينتهي في': 'Ends on', 'الأيام المتبقية': 'Days remaining', 'لا يوجد اشتراك نشط': 'No active subscription', 'موقع المكتب': 'Office location', 'العنوان غير مضاف': 'Address not added', 'الموقع غير مضاف': 'Location not added', 'فتح الخريطة': 'Open map', 'عقارات المكتب': 'Office properties', 'لا توجد عقارات مسجلة': 'No registered properties', 'مستندات المكتب': 'Office documents', 'مراجعة المكتب': 'Review office', 'حُفظ القرار': 'Decision saved', 'تعذّر تحميل ملف المكتب': 'Unable to load office profile',
  'سجل إرسال واتساب': 'WhatsApp send history', 'إرسال المهمة مجددًا': 'Resend task', 'توقف الإرسال بعد المحاولات؛ أعد الإرسال يدويًا': 'Retries exhausted; resend manually', 'تمت معالجة طلب الإرسال؛ راجع السجل': 'Send request processed; check history', 'إعادة الإرسال قد تكرر رسالة وصلت بالفعل. هل تريد المتابعة؟': 'Resending may duplicate a received message. Continue?',
  'الموظفون': 'Employees', 'الموظفون والمهام': 'Employees & tasks', 'مهام مفتوحة': 'Open tasks', 'مهام مكتملة': 'Completed tasks', 'مهمة جديدة': 'New task', 'تعديل المهمة': 'Edit task', 'إضافة موظف': 'Add employee', 'تعديل الموظف': 'Edit employee', 'اسم الموظف': 'Employee name', 'المسمى الوظيفي (اختياري)': 'Job title (optional)', 'تفاصيل المهمة': 'Task details', 'مهمة عاجلة': 'Urgent task', 'روابط (اختياري)': 'Links (optional)', 'صورة أو ملف (اختياري)': 'Image or file (optional)', 'حفظ المهمة': 'Save task', 'حفظ الموظف': 'Save employee', 'بحث المهام': 'Search tasks', 'غير محدد': 'Unassigned', 'عاجلة': 'Urgent', 'قيد العمل': 'In progress', 'مفتوحة': 'Open', 'مكتملة': 'Completed', 'لا توجد مهام': 'No tasks', 'لا يوجد موظفون': 'No employees', 'نشط': 'Active', 'غير نشط': 'Inactive', 'تلقائية': 'Automatic', 'بانتظار إرسال واتساب': 'WhatsApp send pending', 'قبله خادم واتساب · الوصول غير مؤكد': 'Accepted by WhatsApp server · delivery unconfirmed', 'المهام': 'Tasks', 'المسؤول': 'Assignee', 'موعد المهمة': 'Due date', 'إزالة المرفقات': 'Remove attachments', 'إغلاق': 'Close',
  ...(SCREENS_EN as Record<string, string>),
  'شقة': 'Apartment', 'فيلا': 'Villa', 'دور': 'Floor', 'أرض': 'Land', 'مكتب': 'Office', 'محل': 'Shop', 'الغرض من الطلب': 'Request purpose', 'نوع العقار': 'Property type', 'أنواع العقار': 'Property types', 'المنطقة': 'Region', 'ابحث عن مدينة أو قرية': 'Search city or village', 'بحث المدن': 'Search cities', 'خريطة توضيحية': 'Illustrative map', 'بيانات تجريبية': 'Demo data', 'خيارات الطلبات': 'Request options', 'معاينة الشكل': 'Page preview', 'حفظ': 'Save', 'حذف': 'Delete', 'الاسم بالعربية': 'Arabic name', 'الاسم بالإنجليزية': 'English name', 'الاسم بالأردو': 'Urdu name', 'بحث الخيارات': 'Search options', 'الضرورية فقط': 'Necessary only', 'قبول التحليلات': 'Accept analytics', 'ملفات الارتباط': 'Cookies',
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
  return (s: string) => translate(s, lang);
}
const AR = /[\u0600-\u06FF]/;
const SEGMENT = /(\s[·•|—–-]\s|:\s|،\s|\n|\s\/\s)/;
const cache: Record<'en' | 'ur', Map<string, string>> = { en: new Map(), ur: new Map() };
type Templates = { re: RegExp; key: string }[];
let templates: Templates | null = null;
/** Sentences with {0} slots (numbers, names) match any filled-in value. */
function templateList(): Templates {
  if (templates) return templates;
  const keys = new Set<string>();
  for (const k of [...Object.keys(EXTRA), ...Object.keys(AUTO)]) if (/\{\d\}/.test(k) && AR.test(k.replace(/\{\d\}/g, ''))) keys.add(k);
  templates = [];
  for (const key of keys) { try { templates.push({ key, re: new RegExp('^' + key.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, '(?<s$1>.+?)') + '$') }); } catch { /* repeated slot */ } }
  return templates;
}
function lookup(s: string, lang: 'en' | 'ur'): string | undefined {
  const dictionary: Record<string, string> = lang === 'ur' ? SCREENS_UR : EN;
  const places = lang === 'en' ? LOCATION_EN : undefined;
  const additional = EXTRA as Record<string, { en: string; ur: string }>;
  const auto = AUTO as Record<string, { en: string; ur: string }>;
  return additional[s]?.[lang] ?? places?.[s] ?? dictionary[s] ?? auto[s]?.[lang];
}
function translateText(s: string, lang: 'en' | 'ur', depth: number): string {
  const option = catalogLabel(s); const custom = lang === 'ur' ? option?.label_ur : option?.label_en; if (custom) return custom;
  const exact = lookup(s, lang); if (exact) return exact;
  const trimmed = s.trim(); if (!trimmed) return s;
  const norm = trimmed.replace(/\s+/g, ' ');
  const hit = lookup(trimmed, lang) ?? lookup(norm, lang);
  if (hit) return s.replace(trimmed, hit);
  const count = norm.match(/^([+\d,.]+)\s+(عروض|عرض|طلب|طلبات|اليوم)$/);
  if (count) return s.replace(trimmed, `${count[1]} ${translateText(count[2] === 'عرض' ? 'عروض' : count[2] === 'طلب' ? 'طلبات' : count[2] ?? '', lang, depth + 1)}`);
  if (depth > 2) return s;
  for (const { re, key } of templateList()) {
    const m = norm.match(re); if (!m?.groups) continue;
    const out = lookup(key, lang); if (!out) continue;
    return s.replace(trimmed, out.replace(/\{(\d)\}/g, (_, i: string) => { const v = m.groups?.[`s${i}`] ?? ''; return AR.test(v) ? translateText(v, lang, depth + 1) : v; }));
  }
  const parts = norm.split(SEGMENT);
  if (parts.length > 1) {
    const joined = parts.map((p) => (AR.test(p) && !SEGMENT.test(p) ? translateText(p, lang, depth + 1) : p)).join('');
    if (joined !== norm) return s.replace(trimmed, joined);
  }
  return s;
}
export function translate(s: string, lang: Lang): string {
  if (lang === 'ar' || !s || !AR.test(s)) return s;
  if (catalogSource() !== catalogRef) { catalogLabel(''); clearTranslationCache(); }
  const c = cache[lang]; const known = c.get(s); if (known !== undefined) return known;
  const out = translateText(s, lang, 0);
  if (c.size > 5000) c.clear();
  c.set(s, out);
  return out;
}
/** Custom catalog labels can change at runtime; drop memoized results. */
export function clearTranslationCache() { cache.en.clear(); cache.ur.clear(); }
export function translateNode(node: ReactNode, lang: Lang): ReactNode {
  // Arabic is the source language: skip walking and copying the whole page.
  if (lang === 'ar') return node;
  if (typeof node === 'string') return translate(node, lang);
  if (Array.isArray(node)) return Children.map(node, n => translateNode(n, lang));
  if (isValidElement(node)) {
    const element = node as ReactElement<{ children?: ReactNode; value?: string; placeholder?: string; title?: string; 'aria-label'?: string; 'data-user-content'?: boolean; 'data-no-translate'?: boolean }>;
    const props = element.props;
    if (props['data-user-content'] || props['data-no-translate']) return node;
    const optionValue = node.type === 'option' && props.value === undefined && typeof props.children === 'string' ? { value: props.children } : {};
    return cloneElement(element, { ...props, ...optionValue, ...('children' in props ? { children: translateNode(props.children, lang) } : {}), ...(props.placeholder ? { placeholder: translate(props.placeholder, lang) } : {}), ...(props.title ? { title: translate(props.title, lang) } : {}), ...(props['aria-label'] ? { 'aria-label': translate(props['aria-label'], lang) } : {}) });
  }
  return node;
}
/** Translate a node only when it is a plain string. */
export function useTn() {
  const { lang } = useUiPrefs();
  return (n: ReactNode) => translateNode(n, lang);
}
