import { useRef, useState } from 'preact/hooks';

type Sum = { download?: number; upload?: number; latency?: number; jitter?: number };
const fmt = (bps?: number) => (bps == null ? '—' : bps >= 1e9 ? `${(bps / 1e9).toFixed(2).replace('.', ',')} Gb/s` : `${Math.round(bps / 1e6)} Mb/s`);

export default function SpeedTest() {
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
  const advice = state !== 'done' ? null
    : down < 30 ? { t: 'Pomalé připojení.', d: 'Na videohovory a streamování ve více lidech to stačit nebude. Podívejte se, co je ve vaší obci dostupné.', min: 100 }
    : down < 100 ? { t: 'Průměr.', d: 'Na běžné použití to stačí. Pokud doma víc lidí streamuje a pracuje, vyplatí se rychlejší tarif, často za stejné peníze.', min: 250 }
    : down < 400 ? { t: 'Rychlý internet.', d: 'Na všechno běžné máte rezervu. Zkontrolujte ale, jestli za tuhle rychlost neplatíte víc, než je dnes obvyklé.', min: 0 }
    : { t: 'Velmi rychlý internet.', d: 'Gigabitové tarify dnes stojí kolem 400–600 Kč. Porovnejte, kolik platíte vy.', min: 0 };

  return (
    <div class="panel" style={{ padding: 24 }}>
      <div class="grid grid-4" style={{ gap: 12 }}>
        <Metric label="Stahování" value={fmt(sum.download)} big />
        <Metric label="Odesílání" value={fmt(sum.upload)} big />
        <Metric label="Odezva (ping)" value={sum.latency != null ? `${Math.round(sum.latency)} ms` : '—'} />
        <Metric label="Kolísání (jitter)" value={sum.jitter != null ? `${Math.round(sum.jitter)} ms` : '—'} />
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 20, flexWrap: 'wrap' }}>
        <button type="button" class="btn btn-primary" onClick={start} disabled={state === 'run'}>
          {state === 'run' ? 'Měřím…' : state === 'done' ? 'Změřit znovu' : 'Spustit test'}
        </button>
        <span class="small muted">{state === 'run' ? 'Test trvá asi 20–40 sekund. Mezitím nic nestahujte.' : 'Měří se proti nejbližšímu serveru Cloudflare. Nic neukládáme.'}</span>
      </div>
      {state === 'err' && <p style={{ marginTop: 14 }}>Test se nepodařilo dokončit. Zkuste vypnout blokování reklam, nebo to zkuste znovu.</p>}
      {advice && (
        <div class="card" style={{ marginTop: 18, borderColor: 'var(--ink)' }}>
          <p style={{ margin: 0 }}><b>{advice.t}</b> {advice.d}</p>
          <p style={{ margin: '10px 0 0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a class="btn btn-sm btn-petrol" href="/internet/">Co je dostupné v mé obci</a>
            <a class="btn btn-sm" href={advice.min ? `/srovnani/?min=${advice.min}` : '/srovnani/'}>Rychlejší tarify</a>
          </p>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div>
      <div class="small muted" style={{ fontWeight: 700 }}>{label}</div>
      <div style={{ font: `800 ${big ? '2rem' : '1.4rem'}/1.1 var(--display)`, letterSpacing: '-0.02em', marginTop: 4 }}>{value}</div>
    </div>
  );
}
