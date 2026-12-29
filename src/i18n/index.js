/**
 * Minimal, dependency-free i18n layer for Kopia UI.
 *
 * Design:
 *   - The source language is English and the English string is the key, so
 *     \`t("Snapshots")\` needs no english dictionary and is a no-op when the
 *     active locale is "en" (the default). Existing tests keep asserting the
 *     original English copy.
 *   - Chinese is opt-in ("zh") via the language switcher; translations live in
 *     dict.zh.js (a plain object plus a few regex rules for server messages).
 *   - t() supports {name} interpolation.
 *   - installDomTranslator() is an opt-in safety net for strings we do not
 *     control (server-provided status words, third-party widgets). It is only
 *     active for "zh" and only when explicitly installed.
 */
import { ZH, ZH_PATTERNS, ZH_ERRORS } from "./dict.zh";

export const LOCALES = ["en", "zh"];

let locale = "en";
let dict = null;
let patterns = [];
let errorPatterns = [];
const listeners = new Set();

export function getLocale() {
  return locale;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) fn(locale);
}

/**
 * Switch the active locale. English is the default; unknown values fall back
 * to English. When Chinese is selected, the DOM translator is installed as a
 * safety net (unless it has been explicitly disabled).
 */
export function setLocale(lang) {
  const next = LOCALES.includes(lang) ? lang : "en";
  if (next === locale) return;

  locale = next;

  if (next === "zh") {
    dict = ZH;
    patterns = ZH_PATTERNS;
    errorPatterns = ZH_ERRORS;
  } else {
    dict = null;
    patterns = [];
    errorPatterns = [];
  }

  if (typeof document !== "undefined") {
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  }

  if (next === "zh") {
    installDomTranslator();
  } else {
    uninstallDomTranslator();
  }

  notify();
}

function lookup(key) {
  if (!dict) return undefined;

  const hit = dict[key];
  if (hit !== undefined) return hit;

  for (const [re, rep] of patterns) {
    if (re.test(key)) return key.replace(re, rep);
  }

  return undefined;
}

export function interpolate(text, params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, name) => (params[name] === undefined ? m : String(params[name])));
}

/**
 * Translate a string.
 *   t("Snapshots")                          -> "Snapshots" (en) / "快照" (zh)
 *   t("Delete Selected ({count})", {count}) -> "Delete Selected (3)"
 * Unknown keys fall through to the source string, so no placeholder ever
 * reaches the UI.
 */
export function t(s, params) {
  if (typeof s !== "string") return s;
  const key = s.trim();
  if (!key) return s;

  const hit = lookup(key);
  if (hit !== undefined) return interpolate(s.replace(key, hit), params);

  return interpolate(s, params);
}

/**
 * Map an error message to the active locale. Returns null when there is no
 * match, so callers can fall back to the original message.
 */
export function translateErrorMessage(msg) {
  if (!msg || locale !== "zh") return null;
  const key = String(msg).trim();
  if (!key) return null;

  const hit = dict[key];
  if (hit !== undefined) return hit;

  for (const [re, rep] of errorPatterns) {
    if (re.test(key)) return key.replace(re, rep);
  }

  return null;
}

const ATTRS = ["placeholder", "title", "aria-label", "alt", "data-title"];

function translateTextNode(node) {
  const v = node.nodeValue;
  if (!v || !/[A-Za-z]/.test(v)) return;
  const out = t(v);
  if (out !== v) node.nodeValue = out;
}

function translateAttributes(el) {
  if (!el.getAttribute) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v || !/[A-Za-z]/.test(v)) continue;
    const out = t(v);
    if (out !== v) el.setAttribute(a, out);
  }
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);

function walk(node) {
  if (!node) return;
  if (node.nodeType === Node.TEXT_NODE) {
    translateTextNode(node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  translateAttributes(node);
  if (SKIP_TAGS.has(node.tagName)) return;
  for (const child of node.childNodes) walk(child);
}

let observer = null;

/**
 * Install the fallback translator. Only runs for Chinese; English rendering is
 * never touched. Idempotent: repeated calls keep a single observer.
 */
export function installDomTranslator(root) {
  if (typeof window === "undefined" || locale !== "zh" || observer) return;

  const target = root || document.body;

  const start = () => {
    walk(target);
    observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") {
          translateTextNode(r.target);
        } else if (r.type === "attributes") {
          translateAttributes(r.target);
        } else {
          for (const n of r.addedNodes) walk(n);
        }
      }
    });
    observer.observe(target, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
}

export function uninstallDomTranslator() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}
