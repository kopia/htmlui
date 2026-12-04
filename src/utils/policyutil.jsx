import { t } from "../i18n";

export function isAbsolutePath(p) {
  // Unix-style path.
  if (p.startsWith("/")) {
    return true;
  }

  // Windows-style X:\... path.
  if (p.length >= 3 && p.substring(1, 3) === ":\\") {
    const letter = p.substring(0, 1).toUpperCase();

    return letter >= "A" && letter <= "Z";
  }

  // Windows UNC path.
  if (p.startsWith("\\\\")) {
    return true;
  }

  return false;
}

// Refer to kopia/snapshot/source.go:ParseSourceInfo
export function checkPolicyPath(path) {
  if (path === "(global)") {
    return "Cannot create the global policy, it already exists.";
  }

  // Check for a path before anything else and short-circuit
  // On Windows this avoids issues with the colon in C:/path
  if (isAbsolutePath(path)) {
    return null;
  }

  const p1 = path.indexOf("@");
  const p2 = path.indexOf(":");

  // user@host without path (no colon)
  if (p1 >= 0 && p2 < 0) {
    if (p1 + 1 < path.length) {
      // @host and user@host without path
      return null;
    }

    return "Policies must have a hostname.";
  }

  // We already know it isn't an absolute path,
  // nor is it a fully specified policy target,
  // so it's either completely invalid, or a relative path
  return "Policies can not be defined for relative paths.";
}

export function PolicyTypeName(s) {
  if (!s.host && !s.userName) {
    return t("Global Policy");
  }

  if (!s.userName) {
    return t("Host: {owner}", { owner: s.host });
  }

  if (!s.path) {
    return t("User: {owner}", { owner: s.userName + "@" + s.host });
  }

  return t("Directory: {owner}:{path}", {
    owner: s.userName + "@" + s.host,
    path: s.path,
  });
}

export function sourceQueryStringParams(src) {
  return (
    "userName=" +
    encodeURIComponent(src.userName) +
    "&host=" +
    encodeURIComponent(src.host) +
    "&path=" +
    encodeURIComponent(src.path)
  );
}

export function policyEditorURL(s) {
  return "/policies/edit?" + sourceQueryStringParams(s);
}
