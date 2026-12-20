import { useEffect, useRef, useState } from 'preact/hooks';
import { goToTown, loadIndex, locateAddress, norm, obecForAddress, suggest, type Row, type Suggestion } from './geo';

export interface Place { kod: string; nazev: string; okres: string; slug: string; hasPage: boolean; x?: number; y?: number; address?: string }

const rowPlace = (r: Row): Place => ({ nazev: r[0], okres: r[1], slug: r[2], hasPage: !!r[3], kod: r[4] });

/** Address (ČÚZK) or municipality search. Calls onPick; without onPick it navigates to the municipality page. */
export default function PlaceSearch({ onPick, inputId = 'location', mode: initMode = 'adresa', tabs = true, placeholder, cta = 'Najít internet' }: {
  onPick?: (p: Place) => void | Promise<void>; inputId?: string; mode?: 'adresa' | 'obec' | 'auto'; tabs?: boolean; placeholder?: string; cta?: string;
}) {
  const [mode, setMode] = useState(initMode);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  type Hit = { label: string; sub: string; row?: Row; sug?: Suggestion };
  const [hits, setHits] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ctl = useRef<AbortController | null>(null);

  const ensure = () => { if (!rows.length) loadIndex().then(setRows).catch(()=>setErr('Seznam obcí se nepodařilo načíst. Zkuste to znovu.')); };

  useEffect(() => {
    const term = q.trim();
    ctl.current?.abort();
    if (!open) return;
    setErr('');
    if (term.length < 2) { setHits([]); return; }
    let towns: Hit[] = [];
    if (mode !== 'adresa' || rows.length) {
      const n = norm(term);
      const starts: Row[] = [], inside: Row[] = [];
      for (const r of rows) {
        const k = norm(r[0]);
        if (k.startsWith(n)) starts.push(r);
        else if (k.includes(n)) inside.push(r);
        if (starts.length > 12) break;
      }
      if (mode === 'adresa' && !starts.some(r=>norm(r[0])===n)) starts.length = inside.length = 0;
      towns = [...starts, ...inside].sort((a,b)=>Number(norm(b[0])===n)-Number(norm(a[0])===n)).slice(0, mode === 'auto' ? 4 : 10).map((r) => ({ label: r[0], sub: 'okres ' + r[1], row: r }));
      setHits(towns);
      setSel(0);
      if (mode === 'obec' || towns.some(h => norm(h.label) === n)) return;
    }
    if (term.length < 3) return;
    const t = setTimeout(async () => {
      ctl.current?.abort();
      const c = new AbortController();
      ctl.current = c;
      try {
        const s = await suggest(term, c.signal);
        if (c.signal.aborted) return;
        setHits([...towns, ...s.filter(x => !towns.length || x.type !== 'Obec').map((x) => ({ label: x.text, sub: x.type === 'AdresniMisto' ? 'adresa' : x.type === 'Ulice' ? 'ulice' : 'obec', sug: x }))]);
        setSel(0);
      } catch (e: any) {
        if (!towns.length && e?.name !== 'AbortError') setErr('Vyhledávání adres teď nefunguje. Zkuste vybrat obec.');
      }
    }, 220);
    return () => { clearTimeout(t); ctl.current?.abort(); };
  }, [q, rows, mode, open]);

  useEffect(() => {
    if (open && hits[sel]) document.getElementById(inputId + '-option-' + sel)?.scrollIntoView({block:'nearest'});
  }, [sel]);

  async function pick(h?: (typeof hits)[number]) {
    if (!h) {
      setErr(q.trim() ? 'Vyberte některou z nabízených adres nebo obcí.' : 'Nejprve napište adresu nebo název obce.');
      return;
    }
    setOpen(false);
    setErr('');
    let place: Place | null = null;
    if (h.row) place = rowPlace(h.row);
    else if (h.sug) {
      setBusy(true);
      try {
        const loc = await locateAddress(h.sug);
        if (loc) {
          const r = await obecForAddress(loc.address, loc.x, loc.y);
          if (r) place = h.sug.type === 'Obec' ? rowPlace(r) : { ...rowPlace(r), x: loc.x, y: loc.y, address: loc.address };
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
    else goToTown(place);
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
      <label class={mode === 'auto' ? 'search-label' : 'sr-only'} for={inputId}>{mode === 'adresa' ? 'Vaše adresa' : mode === 'auto' ? 'Vaše adresa nebo obec' : 'Vaše obec'}</label>
      <form class="osearch" role="search" onSubmit={(e) => { e.preventDefault(); const value = norm(q.trim());
        const exact = rows.find(r => norm(r[0]) === value);
        pick(hits[sel] ?? (exact ? {label:exact[0],sub:exact[1],row:exact} : undefined)); }}>
        <div class="osearch-box">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
          <input
            id={inputId} type="text" autocomplete="off" spellcheck={false} placeholder={ph} value={q}
            role="combobox" aria-expanded={open && hits.length > 0} aria-controls={open && hits.length ? inputId + '-list' : undefined} aria-autocomplete="list"
            aria-activedescendant={open && hits[sel] ? inputId + '-option-' + sel : undefined}
            onFocus={() => { ensure(); setOpen(true); }}
            onInput={(e) => { ensure(); setHits([]); setSel(0); setQ((e.target as HTMLInputElement).value); setOpen(true); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.max(0, Math.min(s + 1, hits.length - 1))); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === 'Escape') setOpen(false);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          <button class="btn btn-primary" type="submit" disabled={busy}>{busy ? <span class="spin" /> : cta}</button>
        </div>
        {open && hits.length > 0 && (
          <ul class="osearch-list" id={inputId + '-list'} role="listbox">
            {hits.map((h, i) => (
              <li id={inputId + '-option-' + i} role="option" aria-selected={i === sel} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)} onMouseEnter={() => setSel(i)}>
                <span>{h.label}</span><small>{h.sub}</small>
              </li>
            ))}
          </ul>
        )}
      </form>
      {err && <p role="alert" class="small" style={{ color: 'var(--amber)', margin: '8px 0 0' }}>{err}</p>}
    </div>
  );
}
