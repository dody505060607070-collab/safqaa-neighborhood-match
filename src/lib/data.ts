import type { Period } from "./format";
import type { PropType, Purpose } from "./matching";
import { useApp, getState } from './store';
import { mergeOptions, type CatalogOption } from './catalog-rules';

// بيانات تجريبية — demo data, separated from production.
// Saudi locations live in ./regions (loaded only by location screens).
export const TYPES: { id: PropType; label: string }[] = [
  { id: "apartment", label: "شقة" }, { id: "villa", label: "فيلا" }, { id: "floor", label: "دور" },
  { id: "land", label: "أرض" }, { id: "office", label: "مكتب" }, { id: "shop", label: "محل" },
  { id: "rest_house", label: "استراحة" }, { id: "chalet", label: "شاليه" }, { id: "farm", label: "مزرعة" },
];
/** Built-in types per category; admin-added types appear in both. Land fits both. */
export const COMMERCIAL_TYPES = ["office", "shop", "land"];
export const RESIDENTIAL_TYPES = ["apartment", "villa", "floor", "land", "rest_house", "chalet", "farm"];
export const typeInCategory = (id: string, category: "سكني" | "تجاري") => {
  const builtIn = TYPES.some(x => x.id === id);
  if (!builtIn) return true;
  return (category === "تجاري" ? COMMERCIAL_TYPES : RESIDENTIAL_TYPES).includes(id);
};
export const typeLabel = (t: PropType) => getState().catalogOptions?.find(x => x.kind === 'type' && x.id === t)?.label_ar ?? TYPES.find((x) => x.id === t)?.label ?? t;
export const purposeLabel = (p: Purpose) => (p === "rent" ? "للإيجار" : "للشراء");
export const FEATURES = ["مصعد", "موقف", "مطبخ راكب", "مكيفات", "مدخل خاص", "حوش", "مسبح", "غرفة خادمة"];
export const DEFAULT_OPTIONS: CatalogOption[] = [
  ...TYPES.map(x => ({ id: x.id, kind: 'type' as const, label_ar: x.label, label_en: '', label_ur: '', parent: '', active: true })),
  ...FEATURES.map(x => ({ id: x, kind: 'feature' as const, label_ar: x, label_en: '', label_ur: '', parent: '', active: true })),
];
let catalogKey: CatalogOption[] | undefined;
let catalogValue = { types: TYPES.map(x => ({ id: x.id, label: x.label })), features: FEATURES };
export function useCatalog() {
  const { catalogOptions = [] } = useApp();
  if (catalogOptions !== catalogKey) {
    catalogKey = catalogOptions;
    catalogValue = { types: mergeOptions(DEFAULT_OPTIONS, catalogOptions, 'type').map(x => ({ id: x.id, label: x.label_ar })), features: mergeOptions(DEFAULT_OPTIONS, catalogOptions, 'feature').map(x => x.label_ar) };
  }
  return catalogValue;
}

export interface Req {
  id: string; purpose: Purpose; type: PropType; region: string; city: string; districts: string[];
  min: number; max: number; period: Period; areaMin: number; areaMax: number; rooms: number; baths: number;
  family: string; features: string[]; when: string; notes: string; title?: string; category?: string; condition?: "new" | "used"; status: "active" | "closed" | "expired" | "draft";
  createdAt: string; demo?: boolean; ownerId?: string; attachments?: string[];
}
export interface Office { id: string; name: string; city: string; verified: boolean; since: string; about: string; rating?: number }
export interface Offer {
  id: string; requestId: string; officeId: string; title: string; price: number; period: Period;
  area: number; rooms: number; baths: number; district: string; features: string[]; missing: string[];
  payment: string; status: "sent" | "viewed" | "chosen" | "withdrawn"; demo?: boolean; clientId?: string;
}

export const OFFICES: Office[] = [
  { id: "aldiyar", name: "مكتب الديار العقاري", city: "بريدة", verified: true, since: "2019", about: "مكتب عقاري معتمد في مدينة بريدة، متخصص في الشقق والفلل السكنية للإيجار والبيع." },
  { id: "almaskan", name: "مكتب المسكن العقاري", city: "بريدة", verified: true, since: "2021", about: "خدمات تأجير وإدارة أملاك في أحياء شمال بريدة." },
  { id: "alofoq", name: "مكتب الأفق العقاري", city: "بريدة", verified: true, since: "2017", about: "حلول سكنية وتجارية في القصيم." },
];
const MY_OFFICE: Office = { id: "me", name: "مكتبي", city: "", verified: true, since: "2026", about: "" };
const REMOTE = new Map<string, Office>();
export function registerOffices(list: Office[]) { for (const o of list) REMOTE.set(o.id, o); }
const UNKNOWN = (id: string): Office => ({ id, name: "مكتب عقاري", city: "", verified: false, since: "", about: "" });
export const officeById = (id: string): Office | undefined => (id === "me" ? MY_OFFICE : OFFICES.find((o) => o.id === id) ?? REMOTE.get(id) ?? UNKNOWN(id || "unknown"));

export const SEED_REQUESTS: Req[] = [
  { id: "SF-1024", purpose: "rent", type: "apartment", region: "القصيم", city: "بريدة", districts: ["الريان", "سلطانة"], min: 25000, max: 35000, period: "yearly", areaMin: 120, areaMax: 180, rooms: 3, baths: 2, family: "عائلي", features: ["مصعد", "موقف", "مطبخ راكب", "مكيفات"], when: "خلال شهر", notes: "", status: "active", createdAt: "2026-11-08T10:00:00Z", demo: true },
  { id: "SF-1018", purpose: "buy", type: "villa", region: "الرياض", city: "الرياض", districts: ["الملقا"], min: 1200000, max: 1500000, period: "once", areaMin: 300, areaMax: 450, rooms: 5, baths: 4, family: "عائلي", features: ["موقف", "حوش"], when: "خلال 3 أشهر", notes: "", status: "active", createdAt: "2026-11-02T10:00:00Z", demo: true },
  { id: "SF-0991", purpose: "rent", type: "apartment", region: "القصيم", city: "بريدة", districts: ["الإسكان"], min: 18000, max: 24000, period: "yearly", areaMin: 100, areaMax: 140, rooms: 2, baths: 2, family: "عائلي", features: [], when: "فورًا", notes: "", status: "closed", createdAt: "2026-09-12T10:00:00Z", demo: true },
];

export const SEED_OFFERS: Offer[] = [
  { id: "of-1", requestId: "SF-1024", officeId: "aldiyar", title: "شقة بحي الريان", price: 32000, period: "yearly", area: 150, rooms: 3, baths: 2, district: "الريان", features: ["مصعد", "موقف", "مطبخ راكب", "مكيفات"], missing: [], payment: "دفعة سنوية", status: "sent", demo: true },
  { id: "of-2", requestId: "SF-1024", officeId: "almaskan", title: "شقة بحي سلطانة", price: 30000, period: "yearly", area: 140, rooms: 3, baths: 2, district: "سلطانة", features: ["موقف", "مطبخ راكب", "مكيفات"], missing: ["مصعد"], payment: "دفعتان", status: "sent", demo: true },
  { id: "of-3", requestId: "SF-1024", officeId: "alofoq", title: "شقة بحي الريان", price: 34000, period: "yearly", area: 170, rooms: 3, baths: 2, district: "الريان", features: ["مصعد", "موقف", "مطبخ راكب", "مكيفات"], missing: [], payment: "دفعة سنوية", status: "sent", demo: true },
  { id: "of-4", requestId: "SF-1018", officeId: "alofoq", title: "فيلا بحي الملقا", price: 1450000, period: "once", area: 380, rooms: 5, baths: 5, district: "الملقا", features: ["موقف", "حوش"], missing: [], payment: "كاش أو تمويل", status: "sent", demo: true },
  { id: "of-5", requestId: "SF-1018", officeId: "aldiyar", title: "فيلا درج داخلي", price: 1380000, period: "once", area: 340, rooms: 5, baths: 4, district: "الملقا", features: ["موقف"], missing: ["حوش"], payment: "تمويل", status: "sent", demo: true },
];

export interface Msg { from: "me" | "them"; text: string; at: string; offerId?: string; sid?: string; attachments?: string[] }
export interface Thread { id: string; officeId: string; requestId: string; unread: number; messages: Msg[] }
export const SEED_THREADS: Thread[] = [
  { id: "t-1", officeId: "aldiyar", requestId: "SF-1024", unread: 1, messages: [
    { from: "them", text: "مرحبًا، لدينا شقة مناسبة لطلبك في حي الريان بمواصفات ممتازة، هل تناسبك معاينتها هذا الأسبوع؟", at: "9:30 ص" },
    { from: "me", text: "نعم، أود معاينتها. ما هو الوقت المتاح للمعاينة؟", at: "9:36 ص" },
    { from: "them", text: "", at: "9:38 ص", offerId: "of-1" },
    { from: "them", text: "يمكننا ترتيب موعد للمعاينة يوم الثلاثاء الساعة 4:00 عصرًا في موقع العقار.", at: "9:40 ص" },
  ] },
  { id: "t-2", officeId: "almaskan", requestId: "SF-1024", unread: 0, messages: [{ from: "them", text: "مرحبًا، يمكننا ترتيب موعد لمعاينة الشقة المتاحة في حي سلطانة.", at: "9:15 ص" }] },
  { id: "t-3", officeId: "alofoq", requestId: "SF-1024", unread: 0, messages: [{ from: "them", text: "تم ترشيح عرض آخر مناسب لطلبك بمواصفات قريبة في نفس الحي.", at: "أمس" }] },
];

export interface Property { id: string; title: string; type: PropType; purpose: Purpose; city: string; district: string; price: number; period: Period; area: number; rooms: number; baths: number; features: string[]; description: string; available: boolean; adLicense: string }
export const SEED_PROPERTIES: Property[] = [
  { id: "p-1", title: "شقة بحي الريان", type: "apartment", purpose: "rent", city: "بريدة", district: "الريان", price: 32000, period: "yearly", area: 150, rooms: 3, baths: 2, features: ["مصعد", "موقف", "مطبخ راكب", "مكيفات"], description: "شقة دور ثاني بواجهة شمالية.", available: true, adLicense: "" },
  { id: "p-2", title: "شقة بحي سلطانة", type: "apartment", purpose: "rent", city: "بريدة", district: "سلطانة", price: 28000, period: "yearly", area: 135, rooms: 3, baths: 2, features: ["موقف"], description: "", available: true, adLicense: "" },
  { id: "p-3", title: "فيلا بحي الأفق", type: "villa", purpose: "buy", city: "بريدة", district: "الأفق", price: 1250000, period: "once", area: 360, rooms: 5, baths: 4, features: ["حوش", "موقف"], description: "", available: false, adLicense: "" },
];

export const FAQ: { section: string; items: [string, string][] }[] = [
  { section: "للباحثين", items: [
    ["كيف أطلب عقارًا؟", "اضغط «اطلب عقارك» وحدد الغرض والنوع والموقع والسعر، ثم راجع الطلب وأرسله بعد التحقق من جوالك."],
    ["هل يظهر رقمي للمكاتب؟", "يصل رقمك فقط للمكاتب المعتمدة المطابقة لطلبك، وبعد موافقتك عند إرسال الطلب، عشان تتواصل معك على واتساب مباشرة أو داخل التطبيق."],
    ["هل اختيار العرض يعني إتمام الصفقة؟", "لا، اختيار العرض يعني متابعة التواصل مع المكتب فقط. صفقة لا تتم عبرها عمليات بيع أو تحصيل عربون."],
  ] },
  { section: "للمكاتب", items: [
    ["متى تبدأ الفترة التجريبية؟", "تبدأ تجربة 14 يومًا بعد اعتماد المكتب، مرة واحدة لكل منشأة."],
    ["كيف تصلني الطلبات؟", "تصلك الطلبات المطابقة لمناطق وأحياء وأنواع العقار التي حددتها في نطاق الخدمة."],
  ] },
];
