import path from "node:path";
/** Find missing local Markdown link targets and paths escaping a documentation root. */
export const run = ({ files }) => {
  if (!files || typeof files !== "object" || Array.isArray(files))
    throw Error("files required");
  const known = new Set(Object.keys(files)),
    issues = [];
  for (const [file, text] of Object.entries(files)) {
    if (!file.endsWith(".md")) continue;
    if (typeof text !== "string") throw Error("File text required");
    const cleaned = text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, "");
    for (const match of cleaned.matchAll(
      /!?\[[^\]\n]*\]\(\s*(<[^>]*>|[^\s)]+)(?:\s+[^)]*)?\)/g,
    )) {
      let target = match[1].replace(/^<|>$/g, "");
      if (/^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(target)) continue;
      target = target.split(/[?#]/)[0];
      if (!target) continue;
      let decoded;
      try {
        decoded = decodeURIComponent(target);
      } catch {
        issues.push({ file, target, reason: "invalid encoding" });
        continue;
      }
      const full = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), decoded),
      );
      if (decoded.startsWith("/") || full === ".." || full.startsWith("../"))
        issues.push({ file, target, reason: "outside root" });
      else if (!known.has(full))
        issues.push({ file, target, reason: "missing file" });
    }
  }
  return issues;
};
