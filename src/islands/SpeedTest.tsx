import { quality } from '../lib/advice';
import { useRef, useState } from 'preact/hooks';

type Sum = { download?: number; upload?: number; latency?: number; jitter?: number };
const mb = (bps?: number) => (bps == null ? '—' : bps >= 1e9 ? (bps / 1e9).toFixed(2).replace('.', ',') : String(Math.round(bps / 1e6)));
const unit = (bps?: number) => (bps == null ? '' : bps >= 1e9 ? 'Gb/s' : 'Mb/s');

export default function SpeedTest({ median, mode = 'internet' }: { median?: number; mode?: 'internet' | 'wifi' | 'ping' | 'quality' }) {
  const [state, setState] = useState<'idle' | 'run' | 'done' | 'err'>('idle');
  const [sum, setSum] = useState<Sum>({});
  const eng = useRef<any>(null);

  async function start() {
    setState('run');
    setSum({});
    try {
      const { default: SpeedTestEngine } = await import('@cloudflare/speedtest');
      const options={autoStart:false,logAimApiUrl:null};
      // A capped payload is enough to assess streaming without saturating gigabit lines.
      const e = new SpeedTestEngine(mode!=='quality'?options:{...options, measurements:[
        {type:'latency',numPackets:2},
        {type:'download',bytes:100000,count:1,bypassMinDuration:true},
        {type:'latency',numPackets:20},
        {type:'download',bytes:1000000,count:4},
        {type:'upload',bytes:1000000,count:4},
        {type:'download',bytes:5000000,count:3},
        {type:'upload',bytes:3000000,count:3}
      ]});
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

  const ping = sum.latency != null ? Math.round(sum.latency) : null;
  const jit = sum.jitter != null ? Math.round(sum.jitter) : null;
  const pingAdvice = state !== 'done' || ping == null ? null
    : ping < 20 ? { t: `Výborná odezva (${ping} ms).`, d: 'Hodí se i na kompetitivní hry a videohovory bez zpoždění.' }
    : ping < 40 ? { t: `Dobrá odezva (${ping} ms).`, d: 'Na hry, hovory i práci na dálku to stačí.' }
    : ping < 80 ? { t: `Průměrná odezva (${ping} ms).`, d: 'Ve rychlých hrách už ji poznáte. Zkuste kabel místo Wi-Fi a zavřít stahování na pozadí.' }
    : { t: `Vysoká odezva (${ping} ms).`, d: 'Typické pro přetíženou Wi-Fi, mobilní připojení nebo vzdálený server. Optika a kabel mívají pod 15 ms.' };
  const wifiTip = mode === 'wifi' && state === 'done'
    ? (down < 50 ? 'Pokud je to výrazně méně, než máte ve smlouvě, brzdí vás nejspíš Wi-Fi. Změřte to ještě jednou kabelem, nebo blízko routeru.' : 'Pro srovnání změřte totéž kabelem. Rozdíl nad 30 % znamená, že se vyplatí lepší router nebo mesh.')
    : '';
  const dial = mode === 'ping' && state !== 'idle'
    ? { label: state === 'run' ? phase : 'Odezva (ping)', v: ping != null ? String(ping) : '—', u: 'ms' }
    : { label: state === 'run' ? phase : 'Stahování', v: mb(sum.download), u: unit(sum.download) };

  return (
    <div class="panel st">
      {state === 'idle' ? (
        <button type="button" class="st-go" onClick={start}>Spustit test</button>
      ) : (
        <>
          <div class="small muted" style={{ fontWeight: 700 }}>{dial.label}</div>
          <div class="st-dial">{dial.v}<small>{dial.u}</small></div>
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
        <span class="small muted">{state === 'run' ? 'Během měření nic nestahujte.' : 'Měří se proti nejbližšímu serveru Cloudflare. Výsledek nikam neukládáme.'}</span>
      </div>
      {state === 'err' && <p style={{ marginTop: 14 }}>Test se nepodařilo dokončit. Zkuste vypnout blokování reklam, nebo to zkuste znovu.</p>}
      {mode === 'ping' && pingAdvice && (
        <div class="note" style={{ marginTop: 20, textAlign: 'left' }}>
          <p style={{ margin: 0 }}><b>{pingAdvice.t}</b> {pingAdvice.d}{jit != null ? ` Kolísání ${jit} ms ${jit < 10 ? 'je v pořádku' : 'je vyšší, hovory a hry se mohou trhat'}.` : ''}</p>
        </div>
      )}
      {mode === 'quality' && state==='done' && <section class="tool-output" style={{marginTop:20,textAlign:'left'}} aria-live="polite">
        <h2>Jak si vede vaše připojení</h2>
        <dl>{quality(sum).map(([name,value])=><div><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <p>Jde o měření vůči Cloudflare. Skutečná odezva na herním serveru se může lišit. Pro porovnání zopakujte test večer a přes kabel.</p>
        <a href="/mapa-rychlosti-internetu/">Porovnat s okolím adresy →</a>
      </section>}
      {mode !== 'ping' && mode !== 'quality' && advice && (
        <div class="note" style={{ marginTop: 20, textAlign: 'left' }}>
          <p style={{ margin: 0 }}><b>{advice.t}</b> {advice.d}{wifiTip ? ` ${wifiTip}` : ''}{median ? ` Medián pevného připojení v Česku je podle ČTÚ ${median} Mb/s, vy máte ${down > median ? 'víc' : 'méně'}.` : ''}</p>
          <p class="row" style={{ margin: '12px 0 0' }}>
            <a class="btn btn-sm btn-primary" href="/dostupnost-internetu/">Co funguje na mé adrese</a>
            <a class="btn btn-sm" href={advice.min ? `/srovnani/?min=${advice.min}` : '/srovnani/'}>Rychlejší tarify</a>
          </p>
        </div>
      )}
    </div>
  );
}
