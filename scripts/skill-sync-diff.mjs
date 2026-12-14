import { format } from "oxfmt"

const META_TAG_RE = /@componentVersion|@skill\b|@component\b/

// Drop the metadata tag lines so a pure version/skill bump is not itself seen as a code change.
export const stripMeta = (src) =>
  src
    .split("\n")
    .filter((l) => !META_TAG_RE.test(l))
    .join("\n")

// A formatter swap or upgrade rewrites whitespace, import order and class order without changing
// behaviour. Normalize both sides through the repo's oxfmt config so only real edits need a bump.
// Source the formatter cannot parse comes back unchanged, so a parse error never hides an edit.
let formatOptions
export const normalizeFormat = async (file, src) => {
  if (!formatOptions) {
    const { default: config } = await import("../oxfmt.config.mts")
    const { ignorePatterns: _ignored, ...options } = config
    formatOptions = options
  }
  const { code, errors } = await format(file, src, formatOptions)
  return errors.length > 0 ? src : code
}

// True when `src` differs from `baseSrc` in more than metadata tags and formatting.
export const codeChanged = async (file, baseSrc, src) =>
  stripMeta(baseSrc) !== stripMeta(src) &&
  stripMeta(await normalizeFormat(file, baseSrc)) !==
    stripMeta(await normalizeFormat(file, src))
