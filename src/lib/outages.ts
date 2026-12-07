// Official fault-reporting channels, checked on the operators' own sites 8. 12. 2026. Re-verify before changing.
export interface Outage {
  slug: string; provider: string; name: string;
  page?: { url: string; label: string }; phone: string; phoneNote: string; abroad?: string;
  app: string; appNote: string; extra: string[]; checked: string;
}
export const OUTAGES: Outage[] = [
  {
    slug: 'o2', provider: 'o2', name: 'O2',
    phone: '800 02 02 02', phoneNote: 'zdarma, hlášení poruch', abroad: '+420 720 720 720',
    app: 'Moje O2', appNote: 'web i aplikace; O2 ji uvádí jako nejrychlejší cestu k nahlášení poruchy a má v ní aktuální přehled výpadků s upozorněním',
    page: { url: 'https://www.o2.cz/podpora/hlaseni-a-reseni-poruch', label: 'Hlášení a řešení poruch u služeb O2' },
    extra: ['Veřejnou mapu výpadků O2 nemá. Přehled výpadků vidíte až po přihlášení do Moje O2.', 'Reklamaci služby O2 podle svých stránek nepřijímá přes Moje O2 ani e-mailem. Postup je na stránce reklamací na o2.cz.'],
    checked: '2026-12-08',
  },
  {
    slug: 'vodafone', provider: 'vodafone', name: 'Vodafone',
    phone: '800 77 00 77', phoneNote: 'nebo *77 pro zákazníky, po–pá 8–19',
    app: 'Můj Vodafone+', appNote: 'samoobsluha Vodafonu',
    page: { url: 'https://www.vodafone.cz/vypadky/', label: 'Výpadky na vodafone.cz' },
    extra: ['Na stránce výpadků ověříte, jestli na vaší adrese neběží porucha internetu nebo Vodafone TV (tlačítko „Ověřit na mé adrese“).'],
    checked: '2026-12-08',
  },
  {
    slug: 't-mobile', provider: 'tmobile', name: 'T-Mobile',
    phone: '800 73 73 73', phoneNote: 'po–pá 8–21; poruchy a výpadky řeší i mimo tuto dobu', abroad: '+420 603 603 603',
    app: 'Můj T-Mobile', appNote: 'plánované i probíhající výpadky najdete v sekci Podpora → Výpadky služeb',
    page: { url: 'https://www.t-mobile.cz/podpora/vypadky-pevneho-internetu', label: 'Výpadky pevného internetu na t-mobile.cz' },
    extra: ['Poruchu můžete nahlásit i online formulářem, na který odkazuje stránka výpadků („Chci nahlásit výpadek“).', 'U pevného internetu s garancí připojení dává T-Mobile při výpadku záložní LTE připojení (5/3 Mb/s), jen s modemem v pronájmu. Podrobnosti jsou v obchodních podmínkách.'],
    checked: '2026-12-08',
  },
  {
    slug: 'poda', provider: 'poda', name: 'PODA',
    phone: '730 430 430', phoneNote: 'zákaznická podpora, denně zhruba 7–19 h; e-mail podpora@poda.cz',
    app: 'Moje PODA', appNote: 'aplikace pro Android a iOS, vedle ní webová Klientská zóna',
    page: { url: 'https://www.poda.cz/podpora/vypadky/', label: 'Výpadky služeb na poda.cz' },
    extra: ['Stránka výpadků PODA je hlavně návod, co zkontrolovat, než poruchu nahlásíte. Živou mapu výpadků nemá.'],
    checked: '2026-12-08',
  },
];
