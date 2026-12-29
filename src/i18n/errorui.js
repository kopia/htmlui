/**
 * errorui.js — error / confirmation dialogs.
 *
 * English keeps the original browser alert()/confirm() behavior. In Chinese,
 * errors from the server would otherwise be raw English text, so this module
 * renders a card with:
 *   - a localized title and summary (dict ZH_ERRORS, with a generic fallback);
 *   - a collapsible "Show original message" block with the raw server message,
 *     HTTP status, error code and a copy button;
 *   - the same card for confirmations (delete policy / notification profile).
 */
import { getLocale, t, translateErrorMessage } from "./index";

const ERROR_CODES = {
  NOT_CONNECTED: "仓库尚未连接",
  NOT_FOUND: "未找到对应内容",
  INTERNAL_ERROR: "服务器内部错误",
  ACCESS_DENIED: "权限不足，操作被拒绝",
  INVALID_REQUEST: "请求参数有误",
  NOT_INITIALIZED: "仓库尚未初始化",
  ALREADY_EXISTS: "同名对象已存在",
  INVALID_PASSWORD: "密码不正确",
};

function isChinese(s) {
  return /[\u4e00-\u9fff]/.test(s);
}

/** 把各种形态的错误拆成「中文摘要 + 原文 + 技术信息」 */
export function splitError(err) {
  let raw = "";
  let code = "";
  let status = "";

  if (err == null) {
    raw = "";
  } else if (typeof err === "string") {
    raw = err;
  } else {
    const resp = err.response;
    if (resp) {
      status = resp.status ? String(resp.status) : "";
      const data = resp.data;
      if (data && typeof data === "object") {
        code = data.code || "";
        raw = data.error || data.message || "";
      } else if (typeof data === "string") {
        raw = data;
      }
    }
    if (!raw && err.message) raw = err.message;
    if (!raw) {
      try {
        raw = JSON.stringify(err);
      } catch {
        raw = String(err);
      }
    }
  }

  raw = String(raw || "").trim();

  const zh = getLocale() === "zh";
  let summary = translateErrorMessage(raw);
  if (!summary && zh && code && ERROR_CODES[code]) summary = ERROR_CODES[code];
  // English mode shows the server message as-is; Chinese mode only falls back
  // to raw text when the message is already Chinese.
  if (!summary && raw && (!zh || isChinese(raw))) summary = raw;
  if (!summary) summary = t("Operation failed, see details for the original message.");

  const tech = [];
  if (status) tech.push("HTTP " + status);
  if (code) tech.push("code: " + code);

  return { summary, raw, code, status, tech: tech.join(" · ") };
}

/** 行内展示用：只要一句中文 */
export function errorSummary(err, fallback) {
  const s = splitError(err).summary;
  if (fallback && s === t("Operation failed, see details for the original message.")) return fallback;
  return s;
}

function el(tag, cls, textContent) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (textContent !== undefined) n.textContent = textContent;
  return n;
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    return;
  }
  fallbackCopy(text);
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "readonly");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } catch {
    /* 忽略：复制失败也不影响主流程 */
  }
  document.body.removeChild(ta);
}

/**
 * 轻提示（成功类回调，例如"测试通知已发送"）：与错误卡片同款样式，但用中性标题。
 * @param {string} message
 * @param {{title?: string}} [opts]
 */
export function showNotice(message, opts = {}) {
  // English keeps the original browser alert; the card UI is part of the
  // Chinese experience.
  if (getLocale() !== "zh") {
    window.alert(message);
    return;
  }

  const host = el("div", "kopia-dialog-host");
  const card = el("div", "kopia-dialog");
  card.setAttribute("role", "status");

  const head = el("div", "kopia-dialog-head");
  head.appendChild(el("span", "kopia-dialog-title kopia-dialog-title-info", opts.title || t("Notice")));
  head.appendChild(el("span", "kopia-dialog-spacer"));
  const closeX = el("button", "kopia-dialog-x", "×");
  closeX.type = "button";
  closeX.setAttribute("aria-label", t("Close"));
  head.appendChild(closeX);
  card.appendChild(head);
  card.appendChild(el("p", "kopia-dialog-msg", message));

  const footer = el("div", "kopia-dialog-foot");
  const ok = el("button", "btn btn-sm btn-primary", t("OK"));
  ok.type = "button";
  footer.appendChild(ok);
  card.appendChild(footer);
  host.appendChild(card);
  document.body.appendChild(host);

  const close = () => host.remove();
  ok.addEventListener("click", close);
  closeX.addEventListener("click", close);
  host.addEventListener("click", (ev) => {
    if (ev.target === host) close();
  });
  ok.focus();
}

/**
 * 弹出一个错误卡片。
 * @param {*} err  axios error / Error / 字符串
 * @param {{title?: string, fallback?: string}} [opts]
 */
export function showError(err, opts = {}) {
  if (getLocale() !== "zh") {
    window.alert(typeof err === "string" ? err : (err && err.message) || String(err));
    return;
  }

  const info = splitError(err);
  const summary = opts.fallback && !info.raw ? opts.fallback : info.summary;
  const title = opts.title || t("Something went wrong");

  const host = el("div", "kopia-dialog-host");
  const card = el("div", "kopia-dialog");
  card.setAttribute("role", "alertdialog");
  card.setAttribute("aria-label", title);

  const head = el("div", "kopia-dialog-head");
  head.appendChild(el("span", "kopia-dialog-title", title));
  const closeX = el("button", "kopia-dialog-x", "×");
  closeX.type = "button";
  closeX.setAttribute("aria-label", t("Close"));
  head.appendChild(closeX);

  const msg = el("p", "kopia-dialog-msg", summary);

  card.appendChild(head);
  card.appendChild(msg);

  if (info.raw) {
    const det = el("details", "kopia-dialog-raw");
    const sum = el("summary", null, t("Show original message"));
    det.appendChild(sum);
    if (info.tech) det.appendChild(el("div", "kopia-dialog-tech", info.tech));
    det.appendChild(el("pre", null, info.raw));
    const copyBtn = el("button", "btn btn-sm btn-outline-secondary", t("Copy original message"));
    copyBtn.type = "button";
    copyBtn.addEventListener("click", () => {
      copyText(info.raw + (info.tech ? "\n" + info.tech : ""));
      copyBtn.textContent = t("Copied");
      window.setTimeout(() => (copyBtn.textContent = t("Copy original message")), 1500);
    });
    det.appendChild(copyBtn);
    card.appendChild(det);
  }

  const footer = el("div", "kopia-dialog-foot");
  const ok = el("button", "btn btn-sm btn-primary", t("OK"));
  ok.type = "button";
  footer.appendChild(ok);
  card.appendChild(footer);

  host.appendChild(card);
  document.body.appendChild(host);

  const close = () => host.remove();
  ok.addEventListener("click", close);
  closeX.addEventListener("click", close);
  host.addEventListener("click", (e) => {
    if (e.target === host) close();
  });
  const onKey = (e) => {
    if (e.key === "Escape") {
      window.removeEventListener("keydown", onKey);
      close();
    }
  };
  window.addEventListener("keydown", onKey);
  ok.focus();
}

/**
 * 中文确认框。
 *   showConfirm("确定删除…？").then(yes => { if (!yes) return; ... })
 */
export function showConfirm(message, opts = {}) {
  if (getLocale() !== "zh") {
    return Promise.resolve(window.confirm(message));
  }

  return new Promise((resolve) => {
    const title = opts.title || t("Please confirm");
    const host = el("div", "kopia-dialog-host kopia-dialog-host-modal");
    const card = el("div", "kopia-dialog");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", title);

    const head = el("div", "kopia-dialog-head");
    head.appendChild(el("span", "kopia-dialog-title", title));
    card.appendChild(head);
    card.appendChild(el("p", "kopia-dialog-msg", message));

    const footer = el("div", "kopia-dialog-foot");
    const cancel = el("button", "btn btn-sm btn-secondary", opts.cancelText || t("Cancel"));
    const ok = el(
      "button",
      "btn btn-sm " + (opts.danger ? "btn-danger" : "btn-primary"),
      opts.confirmText || t("Confirm"),
    );
    cancel.type = "button";
    ok.type = "button";
    footer.appendChild(ok);
    footer.appendChild(cancel);
    card.appendChild(footer);
    host.appendChild(card);
    document.body.appendChild(host);

    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      window.removeEventListener("keydown", onKey);
      host.remove();
      resolve(v);
    };
    const onKey = (e) => {
      if (e.key === "Escape") finish(false);
      if (e.key === "Enter") finish(true);
    };
    ok.addEventListener("click", () => finish(true));
    cancel.addEventListener("click", () => finish(false));
    host.addEventListener("click", (e) => {
      if (e.target === host) finish(false);
    });
    window.addEventListener("keydown", onKey);
    ok.focus();
  });
}
