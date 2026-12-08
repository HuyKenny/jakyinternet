import { useEffect, useRef, useState } from 'preact/hooks';
import { loadIndex, locateAddress, norm, obecForAddress, suggest, type Row, type Suggestion } from './geo';

export interface Place { kod: string; nazev: string; okres: string; slug: string; hasPage: boolean; x?: number; y?: number; address?: string }

const rowPlace = (r: Row): Place => ({ nazev: r[0], okres: r[1], slug: r[2], hasPage: !!r[3], kod: r[4] });

/** Address (ČÚZK) or municipality search. Calls onPick; without onPick it navigates to the municipality page. */
export default function PlaceSearch({ onPick, mode: initMode = 'adresa', tabs = true, placeholder, cta = 'Najít internet' }: {
  onPick?: (p: Place) => void | Promise<void>; mode?: 'adresa' | 'obec'; tabs?: boolean; placeholder?: string; cta?: string;
}) {
  const [mode, setMode] = useState(initMode);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [hits, setHits] = useState<{ label: string; sub: string; row?: Row; sug?: Suggestion }[]>([]);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ctl = useRef<AbortController | null>(null);

  const ensure = () => { if (!rows.length) loadIndex().then(setRows); };

  useEffect(() => {
    const term = q.trim();
    setErr('');
    if (term.length < 2) { setHits([]); return; }
    if (mode === 'obec') {
      if (!rows.length) return;
      const n = norm(term);
      const starts: Row[] = [], inside: Row[] = [];
      for (const r of rows) {
        const k = norm(r[0]);
        if (k.startsWith(n)) starts.push(r);
        else if (k.includes(n)) inside.push(r);
        if (starts.length > 12) break;
      }
      setHits([...starts, ...inside].slice(0, 10).map((r) => ({ label: r[0], sub: `okres ${r[1]}`, row: r })));
      setSel(0);
      return;
    }
    if (term.length < 3) return;
    const t = setTimeout(async () => {
      ctl.current?.abort();
      const c = new AbortController();
      ctl.current = c;
      try {
        const s = await suggest(term, c.signal);
        setHits(s.map((x) => ({ label: x.text, sub: x.type === 'AdresniMisto' ? 'adresa' : x.type === 'Ulice' ? 'ulice' : 'obec', sug: x })));
        setSel(0);
      } catch (e: any) {
        if (e?.name !== 'AbortError') setErr('Vyhledávání adres teď nefunguje. Zkuste vybrat obec.');
      }
    }, 220);
    return () => clearTimeout(t);
  }, [q, rows, mode]);

  async function pick(h?: (typeof hits)[number]) {
    if (!h) {
      setErr(q.trim() ? 'Vyberte některou z nabízených adres nebo obcí.' : 'Nejprve napište adresu nebo název obce.');
      return;
    }
    setOpen(false);
    let place: Place | null = null;
    if (h.row) place = rowPlace(h.row);
    else if (h.sug) {
      setBusy(true);
      try {
        const loc = await locateAddress(h.sug);
        if (loc) {
          const r = await obecForAddress(loc.address, loc.x, loc.y);
          if (r) place = { ...rowPlace(r), x: loc.x, y: loc.y, address: loc.address };
        }
      } catch { /* handled below */ }
      setBusy(false);
      if (!place) { setErr('Adresu se nepodařilo dohledat. Zkuste ji napsat jinak, nebo vyberte obec.'); return; }
    }
    if (!place) return;
    setQ(place.address || place.nazev);
    if (onPick) {
      setBusy(true);
      try { await onPick(place); }
      catch { setErr('Nabídky se nepodařilo načíst. Zkuste to prosím znovu.'); }
      finally { setBusy(false); }
    }
    else location.href = place.hasPage ? `/internet/${place.slug}/` : `/internet/obec/?kod=${place.kod}`;
  }

  const ph = placeholder ?? (mode === 'adresa' ? 'Ulice a číslo domu, obec' : 'Napište obec, třeba Kolín');
  return (
    <div class="osearch-wrap">
      {tabs && (
        <div class="osearch-tabs" role="group" aria-label="Hledat podle">
          <button type="button" aria-pressed={mode === 'adresa'} onClick={() => { setMode('adresa'); setHits([]); }}>Adresa</button>
          <button type="button" aria-pressed={mode === 'obec'} onClick={() => { setMode('obec'); ensure(); setHits([]); }}>Obec</button>
        </div>
      )}
      <form class="osearch" role="search" onSubmit={(e) => { e.preventDefault(); pick(hits[sel]); }}>
        <label class="sr-only" for={`ps-${mode}`}>{mode === 'adresa' ? 'Vaše adresa' : 'Vaše obec'}</label>
        <div class="osearch-box">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
          <input
            id={`ps-${mode}`} type="text" autocomplete="off" spellcheck={false} placeholder={ph} value={q}
            role="combobox" aria-expanded={open && hits.length > 0} aria-controls={`ps-list-${mode}`} aria-autocomplete="list"
            onFocus={() => { ensure(); setOpen(true); }}
            onInput={(e) => { ensure(); setQ((e.target as HTMLInputElement).value); setOpen(true); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === 'Escape') setOpen(false);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          <button class="btn btn-primary" type="submit" disabled={busy}>{busy ? <span class="spin" /> : cta}</button>
        </div>
        {open && hits.length > 0 && (
          <ul class="osearch-list" id={`ps-list-${mode}`} role="listbox">
            {hits.map((h, i) => (
              <li role="option" aria-selected={i === sel} onMouseDown={() => pick(h)} onMouseEnter={() => setSel(i)}>
                <span>{h.label}</span><small>{h.sub}</small>
              </li>
            ))}
          </ul>
        )}
      </form>
      {err && <p class="small" style={{ color: 'var(--amber)', margin: '8px 0 0' }}>{err}</p>}
    </div>
  );
}
