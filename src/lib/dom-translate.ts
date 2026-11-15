import { translate, type Lang } from './prefs';

/**
 * Whole-page translation: every visible Arabic text and label in the document is swapped for the
 * chosen language, including text rendered deep inside components that never call useT().
 * React keeps owning the nodes; when it writes new Arabic text we translate it again.
 */
const AR = /[\u0600-\u06FF]/;
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;
const SKIP = '[data-user-content],[data-no-translate],script,style,textarea,code,pre,[contenteditable="true"]';
const source = new WeakMap<Node, string>(); // Arabic original of a text node
const shown = new WeakMap<Node, string>(); // value this module last wrote
const attrSource = new WeakMap<Element, Record<string, string>>();
const attrShown = new WeakMap<Element, Record<string, string>>();
let lang: Lang = 'ar';
let observer: MutationObserver | null = null;

const skipped = (el: Element | null) => !el || !!el.closest(SKIP);

function text(n: Text) {
  const v = n.nodeValue ?? '';
  if (shown.get(n) === v) return; // our own write
  if (!AR.test(v) || skipped(n.parentElement)) { source.delete(n); shown.delete(n); return; }
  source.set(n, v);
  const out = translate(v, lang);
  shown.set(n, out);
  if (out !== v) n.nodeValue = out;
}
function attrs(el: Element) {
  if (skipped(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a); if (v === null) continue;
    const mine = attrShown.get(el) ?? {};
    if (mine[a] === v) continue;
    if (!AR.test(v)) continue;
    const src = attrSource.get(el) ?? {}; src[a] = v; attrSource.set(el, src);
    const out = translate(v, lang); mine[a] = out; attrShown.set(el, mine);
    if (out !== v) el.setAttribute(a, out);
  }
}
function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) { text(root as Text); return; }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  attrs(el);
  const it = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && (n as Element).matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = it.nextNode(); n; n = it.nextNode()) n.nodeType === Node.TEXT_NODE ? text(n as Text) : attrs(n as Element);
}
/** Put the Arabic originals back (switching to Arabic or between languages). */
function restore(root: Element) {
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = root; n; n = it.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const src = source.get(n); if (src !== undefined && shown.get(n) === n.nodeValue) { n.nodeValue = src; } source.delete(n); shown.delete(n);
    } else {
      const el = n as Element; const src = attrSource.get(el); const mine = attrShown.get(el);
      if (src && mine) for (const a of Object.keys(src)) if (el.getAttribute(a) === mine[a]) el.setAttribute(a, src[a] ?? '');
      attrSource.delete(el); attrShown.delete(el);
    }
  }
}

let hydrated = false;
let waiting: Lang | null = null;
/** Pages call this once React finished hydrating them; touching server HTML earlier breaks hydration. */
export function markHydrated() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  requestAnimationFrame(() => { if (waiting) { const l = waiting; waiting = null; applyDomLanguage(l); } });
}
export function applyDomLanguage(next: Lang) {
  if (typeof document === 'undefined') return;
  if (!hydrated) {
    waiting = next;
    // Pages without a shared frame still get translated shortly after load.
    setTimeout(markHydrated, 2500);
    return;
  }
  const root = document.documentElement;
  if (lang !== 'ar') { observer?.disconnect(); observer = null; restore(root); }
  lang = next;
  if (next === 'ar') return;
  walk(root);
  observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') text(r.target as Text);
      else if (r.type === 'attributes') attrs(r.target as Element);
      else r.addedNodes.forEach(walk);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
}
