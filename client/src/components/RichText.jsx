import React from "react";

const URL_RE = /(https?:\/\/[^\s)]+[^\s).,;])/g;

function renderInline(text, keyPrefix) {
  // **bold** first, then links inside each piece
  return text.split(/(\*\*[^*]+\*\*)/g).flatMap((chunk, i) => {
    if (/^\*\*[^*]+\*\*$/.test(chunk)) {
      return <strong key={`${keyPrefix}-b${i}`}>{chunk.slice(2, -2)}</strong>;
    }
    return chunk.split(URL_RE).map((part, j) =>
      /^https?:\/\//.test(part) ? (
        <a key={`${keyPrefix}-${i}-${j}`} href={part} target="_blank" rel="noopener noreferrer">
          {part}
        </a>
      ) : (
        <React.Fragment key={`${keyPrefix}-${i}-${j}`}>{part}</React.Fragment>
      )
    );
  });
}

/** Shows model answers (paragraphs, numbered steps, bullets, bold, links) without raw markdown symbols. */
export default function RichText({ text }) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const blocks = [];
  let list = null;

  const flush = () => {
    if (list) {
      blocks.push(list);
      list = null;
    }
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) {
      flush();
      return;
    }
    const ordered = /^(\d+)[.)]\s+(.*)$/.exec(line);
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    if (ordered || bullet) {
      const kind = ordered ? "ol" : "ul";
      if (!list || list.kind !== kind) {
        flush();
        list = { kind, items: [], key: `l${idx}` };
      }
      list.items.push((ordered ? ordered[2] : bullet[1]).trim());
    } else {
      flush();
      blocks.push({ kind: "p", text: line.replace(/^#+\s*/, ""), key: `p${idx}` });
    }
  });
  flush();

  return (
    <div className="rich">
      {blocks.map((b) => {
        if (b.kind === "p") return <p key={b.key}>{renderInline(b.text, b.key)}</p>;
        const Tag = b.kind;
        return (
          <Tag key={b.key}>
            {b.items.map((item, i) => (
              <li key={`${b.key}-${i}`}>{renderInline(item, `${b.key}-${i}`)}</li>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}
