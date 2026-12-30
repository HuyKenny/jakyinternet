---
title: "Rodičovská kontrola internetu: router, tablet a mobil dítěte"
seoTitle: "Rodičovská kontrola internetu: jak ji nastavit na routeru i tabletu"
description: "Jak nastavit rodičovskou kontrolu doma: časové plány na routeru, rodinné DNS filtry, Family Link a Čas u obrazovky. Co který nástroj pohlídá a kudy ho dítě obejde."
date: 2026-12-24
category: wifi
image: "/img/poradna/rodicovska-kontrola-internetu.webp"
imageAlt: "Maminka s dcerou sedí na gauči a společně se dívají do tabletu v odolném růžovém obalu"
imageCredit: "Nicola Barts / Pexels"
faq:
  - q: "Stačí rodičovská kontrola na routeru?"
    a: "Ne. Router hlídá jen domácí Wi-Fi. Jakmile tablet nebo mobil přejde na mobilní data nebo na cizí Wi-Fi, pravidla z routeru neplatí. Proto se kombinuje s nastavením přímo v zařízení (Family Link na Androidu, Čas u obrazovky na iPhonu a iPadu)."
  - q: "Proč časový plán na routeru u dětského mobilu nefunguje?"
    a: "Nejčastěji kvůli soukromé (náhodné) MAC adrese. Android od verze 10 a iOS od verze 14 se ke každé síti hlásí jinou adresou, takže ho router nepozná. V nastavení Wi-Fi na dětském zařízení vypněte u domácí sítě soukromou adresu a pravidlo nastavte znovu."
  - q: "Je rodinný DNS filtr zdarma?"
    a: "Ano. Cloudflare nabízí adresy 1.1.1.3 a 1.0.0.3, které blokují malware a obsah pro dospělé, OpenDNS FamilyShield adresy 208.67.222.123 a 208.67.220.123. Zadávají se do nastavení routeru jako DNS servery (stav k 24. 12. 2026)."
---

První tablet nebo mobil pro dítě obvykle přijde pod stromeček a s ním otázka, jak hlídat, co na internetu dělá a jak dlouho. Žádné jedno tlačítko to nevyřeší. Rodičovská kontrola má tři vrstvy: router, který řídí domácí Wi-Fi, filtr DNS, který odfiltruje nevhodné weby, a nastavení přímo v zařízení. Každá vrstva pohlídá něco jiného a každou jde jinou cestou obejít. Níže je přehled, co nastavit a v jakém pořadí (stav k 24. 12. 2026).

## Router: časy, kdy je internet zapnutý

Většina současných routerů umí rodičovskou kontrolu přímo v administraci. Podle výrobce se jmenuje Rodičovská kontrola, Parental Controls, HomeCare nebo Filtry, princip je ale stejný:

- **časový plán pro konkrétní zařízení**, například tablet bez internetu po 20. hodině a ve školní dny do 15:00,
- **denní limit**, po jehož vyčerpání router zařízení odpojí,
- **tlačítko pro okamžité pozastavení** v aplikaci výrobce, praktické u večeře nebo před spaním,
- u dražších modelů **filtrování kategorií webů**.

Jak se do routeru přihlásit a kde nastavení najít, popisuje návod [jak nastavit Wi-Fi router](/poradna/jak-nastavit-wifi-router/). Pokud router od operátora rodičovskou kontrolu nemá nebo ji má jen v okleštěné podobě, je to jeden z dobrých důvodů pořídit si vlastní. Na co se při výběru dívat, shrnuje průvodce [jaký Wi-Fi router vybrat](/poradna/jaky-wifi-router-vybrat/).

### Past: soukromá adresa Wi-Fi

Router pozná zařízení podle MAC adresy. Android od verze 10 a iOS od verze 14 ale ve výchozím stavu používají soukromou, náhodně vygenerovanou adresu, a to pro každou síť jinou. Časový plán pak může přestat fungovat, protože router tablet nepozná. Řešení je jednoduché: na dětském zařízení otevřete nastavení domácí Wi-Fi a soukromou adresu pro tuto síť vypněte (na Androidu u typu adresy MAC zvolte adresu zařízení místo náhodné, na iPhonu a iPadu vypněte „Soukromá adresa Wi-Fi“). Pak teprve pravidlo v routeru vytvořte.

### Síť pro děti zvlášť

Některé routery dovolí zapnout druhou síť, typicky síť pro hosty, a dát jí vlastní časový rozvrh. Dětská zařízení připojíte jen do ní. Výhoda: plán platí pro všechno, co se do ní připojí, včetně herní konzole nebo nového telefonu od babičky. Heslo do hlavní sítě dítěti nedávejte. Jak ho změnit a zabezpečit, je v článku o [hesle k Wi-Fi](/poradna/heslo-k-wifi/).

## Rodinný DNS filtr: nejlevnější ochrana pro celou domácnost

[DNS server](/poradna/dns-server/) překládá adresy webů na čísla. Rodinné DNS servery navíc odmítnou přeložit weby s obsahem pro dospělé nebo s malwarem, takže se nenačtou. Nastavují se jednou v routeru a platí pro všechna zařízení v domácí síti. Bezplatné varianty:

| Služba | Primární DNS | Sekundární DNS | Co blokuje |
|---|---|---|---|
| Cloudflare for Families | 1.1.1.3 | 1.0.0.3 | malware a obsah pro dospělé |
| OpenDNS FamilyShield | 208.67.222.123 | 208.67.220.123 | obsah pro dospělé, phishing |

Filtr není neprůstřelný. Obejde ho prohlížeč se zapnutým zabezpečeným DNS (DNS over HTTPS), [VPN](/poradna/co-je-vpn/) nebo mobilní data. U menších dětí ale spolehlivě zachytí většinu toho, na co by narazily omylem.

## Nastavení v tabletu a mobilu

Router a DNS hlídají jen domácí Wi-Fi. Jakmile dítě přejde na mobilní data, na Wi-Fi u kamaráda nebo si od staršího sourozence nechá zapnout [hotspot z mobilu](/poradna/hotspot-z-mobilu/), pravidla z domova neplatí. Proto je potřeba nastavení i přímo v zařízení.

**Android: Google Family Link.** Bezplatná aplikace, ve které rodič zakládá a spravuje dětský Google účet. Pro děti mladší 15 let je v Česku dětský účet přes Family Link jediná cesta, protože Google tu vlastní účet dovolí až od 15 let. Umí denní limit, večerku, schvalování stažených aplikací a nákupů a polohu zařízení. Na tabletech Samsung je k tomu režim Samsung Kids s vlastním prostředím pro menší děti.

**iPhone a iPad: Čas u obrazovky a Rodinné sdílení.** Rodič přidá dítě do Rodinného sdílení a v Čase u obrazovky nastaví klidový režim, limity pro kategorie aplikací, omezení obsahu podle věku a funkci Žádost o koupi, kdy každý nákup schvaluje rodič.

**YouTube.** Pro mladší děti je samostatná aplikace YouTube Kids, starší děti mohou mít v rámci Family Link dohled nad běžným YouTube. Video je zároveň největší žrout dat. Pokud má tablet SIM kartu, podívejte se, [kolik dat spotřebuje streamování](/poradna/kolik-dat-spotrebuje-streamovani/), a kvalitu videa v aplikaci omezte.

## Jaké zařízení pro malé dítě

U předškoláků rozhoduje víc odolnost a jednoduchý dětský režim než výkon. Hodí se tablet s obalem s rukojetí a zvýšenými hranami, bez SIM karty (internet jen přes domácí Wi-Fi, kde platí pravidla z routeru) a s dětským prostředím od výrobce. Ceny dětských tabletů, čteček a herních konzolí z českých obchodů přehledně ukazuje [srovnání dětských tabletů](https://hrackarium.cz/detske-ctecky-a-tablety/) na Hračkárium.cz. U staršího školáka už dává smysl běžný tablet nebo mobil s Family Link nebo Časem u obrazovky.

## Kolik času u obrazovky

Technika pomůže dodržet pravidla, ale nestanoví je. Světová zdravotnická organizace v doporučení z roku 2019 radí, aby děti do dvou let čas u obrazovky v sedě neměly vůbec a děti od dvou do čtyř let nejvýš hodinu denně. U školáků pevné číslo neuvádí. Osvědčuje se dohodnout pravidla dopředu a společně: kdy je internet vypnutý (jídlo, noc, úkoly), které aplikace jsou bez omezení (třeba výuka jazyků) a co se stane, když se limit vyčerpá.

## Postup v pěti krocích

1. V routeru nastavte rodinný DNS filtr pro celou domácnost.
2. Na dětském zařízení vypněte soukromou adresu Wi-Fi pro domácí síť.
3. V routeru vytvořte časový plán, ideálně pro samostatnou dětskou síť.
4. V zařízení zapněte Family Link nebo Čas u obrazovky s limitem, večerkou a schvalováním nákupů.
5. Po týdnu se podívejte do přehledů v aplikaci, jestli pravidla sedí, a upravte je.

Rodičovská kontrola funguje nejlépe, když o ní dítě ví. Skrytý dohled se dřív nebo později prozradí, kdežto domluvená pravidla se dodržují snáz a s věkem se dají postupně uvolňovat.
