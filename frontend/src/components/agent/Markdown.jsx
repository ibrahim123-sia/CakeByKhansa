import { Fragment } from "react";
import { Link } from "react-router-dom";

// A tiny, safe markdown renderer for Cherry's replies: paragraphs, bullet
// and numbered lists, **bold**, *italic* and links. It builds React elements,
// so nothing from the model is ever injected as HTML.

function inline(text, keyBase) {
  const parts = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    const key = `${keyBase}-${i++}`;
    if (token.startsWith("**")) parts.push(<strong key={key} className="font-medium text-cocoa-900">{token.slice(2, -2)}</strong>);
    else if (token.startsWith("[")) {
      const [, label, href] = token.match(/\[([^\]]+)\]\(([^)]+)\)/);
      if (href.startsWith("/")) parts.push(<Link key={key} to={href} className="text-rose-600 underline">{label}</Link>);
      else if (/^https:\/\//.test(href)) parts.push(<a key={key} href={href} target="_blank" rel="noreferrer noopener" className="text-rose-600 underline">{label}</a>);
      else parts.push(label);
    } else parts.push(<em key={key}>{token.slice(1, -1)}</em>);
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function Markdown({ text }) {
  const blocks = String(text || "").trim().split(/\n{2,}/);
  return (
    <div className="space-y-2">
      {blocks.map((block, b) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
          return (
            <ul key={b} className="ml-4 list-disc space-y-1 marker:text-rose-400">
              {lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*[-*•]\s+/, ""), `${b}-${i}`)}</li>)}
            </ul>
          );
        }
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return (
            <ol key={b} className="ml-4 list-decimal space-y-1 marker:text-rose-400">
              {lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""), `${b}-${i}`)}</li>)}
            </ol>
          );
        }
        return (
          <p key={b}>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l, `${b}-${i}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
