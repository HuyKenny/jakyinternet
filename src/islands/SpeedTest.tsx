import { useRef, useState } from 'preact/hooks';

type Sum = { download?: number; upload?: number; latency?: number; jitter?: number };
const mb = (bps?: number) => (bps == null ? '—' : bps >= 1e9 ? (bps / 1e9).toFixed(2).replace('.', ',') : String(Math.round(bps / 1e6)));
const unit = (bps?: number) => (bps == null ? '' : bps >= 1e9 ? 'Gb/s' : 'Mb/s');

export default function SpeedTest({ median }: { median?: number }) {
  const [state, setState] = useState<'idle' | 'run' | 'done' | 'err'>('idle');
  const [sum, setSum] = useState<Sum>({});
  const eng = useRef<any>(null);

  async function start() {
    setState('run');
    setSum({});
    try {
      const { default: SpeedTestEngine } = await import('@cloudflare/speedtest');
      const e = new SpeedTestEngine({ autoStart: false, logAimApiUrl: null });
      eng.current = e;
      e.onResultsChange = () => setSum({ ...e.results.getSummary() });
      e.onFinish = (r: any) => { setSum({ ...r.getSummary() }); setState('done'); };
      e.onError = () => setState('err');
      e.play();
    } catch {
      setState('err');
    }
  }

  const down = sum.download ? sum.download / 1e6 : 0;
  const phase = state !== 'run' ? '' : sum.upload ? 'Měřím odesílání…' : sum.download ? 'Měřím stahování…' : 'Měřím odezvu…';
  const advice = state !== 'done' ? null
    : down < 30 ? { t: 'Pomalé připojení.', d: 'Na videohovory a streamování ve více lidech to stačit nebude. Podívejte se, co funguje na vaší adrese.', min: 100 }
    : down < 100 ? { t: 'Průměr.', d: 'Na běžné použití to stačí. Pokud doma víc lidí streamuje a pracuje, vyplatí se rychlejší tarif, často za stejné peníze.', min: 250 }
    : down < 400 ? { t: 'Rychlý internet.', d: 'Na všechno běžné máte rezervu. Zkontrolujte ale, jestli za tuhle rychlost neplatíte víc, než je dnes obvyklé.', min: 0 }
    : { t: 'Velmi rychlý internet.', d: 'Gigabitové tarify dnes stojí kolem 400–600 Kč. Porovnejte, kolik platíte vy.', min: 0 };

  return (
    <div class="panel st">
      {state === 'idle' ? (
        <button type="button" class="st-go" onClick={start}>Spustit test</button>
      ) : (
        <>
          <div class="small muted" style={{ fontWeight: 700 }}>{state === 'run' ? phase : 'Stahování'}</div>
          <div class="st-dial">{mb(sum.download)}<small>{unit(sum.download)}</small></div>
        </>
      )}
      <div class="st-metrics">
        <div><span>Stahování</span><b>{mb(sum.download)} <small>{unit(sum.download)}</small></b></div>
        <div><span>Odesílání</span><b>{mb(sum.upload)} <small>{unit(sum.upload)}</small></b></div>
        <div><span>Odezva (ping)</span><b>{sum.latency != null ? `${Math.round(sum.latency)} ms` : '—'}</b></div>
        <div><span>Kolísání (jitter)</span><b>{sum.jitter != null ? `${Math.round(sum.jitter)} ms` : '—'}</b></div>
      </div>
      <div class="row" style={{ justifyContent: 'center', marginTop: 18 }}>
        {state !== 'idle' && <button type="button" class="btn btn-primary" onClick={start} disabled={state === 'run'}>{state === 'run' ? <><span class="spin" /> Měřím</> : 'Změřit znovu'}</button>}
        <span class="small muted">{state === 'run' ? 'Test trvá asi 20–40 sekund. Mezitím nic nestahujte.' : 'Měří se proti nejbližšímu serveru Cloudflare. Výsledek nikam neukládáme.'}</span>
      </div>
      {state === 'err' && <p style={{ marginTop: 14 }}>Test se nepodařilo dokončit. Zkuste vypnout blokování reklam, nebo to zkuste znovu.</p>}
      {advice && (
        <div class="note" style={{ marginTop: 20, textAlign: 'left' }}>
          <p style={{ margin: 0 }}><b>{advice.t}</b> {advice.d}{median ? ` Medián pevného připojení v Česku je podle ČTÚ ${median} Mb/s, vy máte ${down > median ? 'víc' : 'méně'}.` : ''}</p>
          <p class="row" style={{ margin: '12px 0 0' }}>
            <a class="btn btn-sm btn-primary" href="/dostupnost-internetu/">Co funguje na mé adrese</a>
            <a class="btn btn-sm" href={advice.min ? `/srovnani/?min=${advice.min}` : '/srovnani/'}>Rychlejší tarify</a>
          </p>
        </div>
      )}
    </div>
  );
}
