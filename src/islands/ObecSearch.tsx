import { useEffect, useRef, useState } from 'preact/hooks';

type Row = [string, string, string, number, string]; // nazev, okres, slug, hasPage, kod

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let cache: Promise<(Row & { n?: string })[]> | null = null;
function load() {
  cache ??= fetch('/data/obce-index.json').then((r) => r.json());
  return cache;
}

export function hrefFor(r: Row) {
  return r[3] ? `/internet/${r[2]}/` : `/internet/obec/?kod=${r[4]}`;
}

export default function ObecSearch({ placeholder = 'Napište obec, třeba Kolín', autofocus = false }: { placeholder?: string; autofocus?: boolean }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [hits, setHits] = useState<Row[]>([]);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (autofocus) input.current?.focus(); }, []);

  const ensure = () => { if (!rows.length) load().then((r) => setRows(r)); };

  useEffect(() => {
    const n = norm(q.trim());
    if (n.length < 2 || !rows.length) { setHits([]); return; }
    const starts: Row[] = [], inside: Row[] = [];
    for (const r of rows) {
      const k = norm(r[0]);
      if (k.startsWith(n)) starts.push(r);
      else if (k.includes(n)) inside.push(r);
      if (starts.length > 12) break;
    }
    setHits([...starts, ...inside].slice(0, 10));
    setSel(0);
  }, [q, rows]);

  const go = (r?: Row) => { if (r) location.href = hrefFor(r); };

  return (
    <form class="osearch" role="search" onSubmit={(e) => { e.preventDefault(); go(hits[sel]); }}>
      <label class="sr-only" for="obec-q">Vaše obec</label>
      <div class="osearch-box">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        <input
          id="obec-q" ref={input} type="text" autocomplete="off" spellcheck={false} placeholder={placeholder}
          value={q}
          role="combobox" aria-expanded={open && hits.length > 0} aria-controls="obec-list" aria-autocomplete="list"
          onFocus={() => { ensure(); setOpen(true); }}
          onInput={(e) => { ensure(); setQ((e.target as HTMLInputElement).value); setOpen(true); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
            if (e.key === 'Escape') setOpen(false);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        <button class="btn btn-primary" type="submit">Najít internet</button>
      </div>
      {open && hits.length > 0 && (
        <ul class="osearch-list" id="obec-list" role="listbox">
          {hits.map((r, i) => (
            <li role="option" aria-selected={i === sel} onMouseDown={() => go(r)} onMouseEnter={() => setSel(i)}>
              <span>{r[0]}</span><small>okres {r[1]}</small>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
