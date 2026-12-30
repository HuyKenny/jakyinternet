---
title: "DNS server: co to je, který vybrat a jak ho změnit"
seoTitle: "DNS server: co to je, nejlepší adresy a jak ho změnit"
description: "Co je DNS server, adresy Google, Cloudflare a CZ.NIC, návod na změnu ve Windows, v mobilu i v routeru. A co dělat, když server DNS neodpovídá."
date: 2026-12-30
category: internet
image: "/img/poradna/dns-server.webp"
imageAlt: "Žlutý a červený síťový kabel zapojené do malého přepínače na dřevěném stole"
imageCredit: "Pascal 📷 / Pexels"
faq:
  - q: "Co je DNS server jednoduše?"
    a: "Telefonní seznam internetu. Napíšete název webu a DNS server vrátí číselnou IP adresu, ke které se prohlížeč připojí."
  - q: "Zrychlí jiný DNS server internet?"
    a: "Stahování ne. Zkrátit může jen první načtení stránky, a to o desítky milisekund. Rozdíl poznáte hlavně tehdy, když je DNS vašeho poskytovatele přetížené."
  - q: "Jaký DNS server je nejlepší?"
    a: "Pro většinu domácností ten od poskytovatele, dokud funguje. Jako náhrada se osvědčí Cloudflare 1.1.1.1, Google 8.8.8.8 nebo český CZ.NIC 193.17.47.1."
  - q: "Je změna DNS bezpečná?"
    a: "Ano, když zadáte adresy známého provozovatele. Neznámé DNS servery nepoužívejte, mohly by vás poslat na podvržený web."
---

DNS server překládá názvy webů na číselné adresy. Napíšete jakyinternet.cz, DNS server najde správnou [IP adresu](/poradna/jak-zjistit-ip-adresu/) a prohlížeč se připojí. **Nastavovat ho nemusíte, přidělí ho poskytovatel. Změna se hodí, když weby nejdou otevřít, i když internet běží.**

## Adresy veřejných DNS serverů

| Provozovatel | Hlavní | Záložní | Čím se liší |
|---|---|---|---|
| Cloudflare | 1.1.1.1 | 1.0.0.1 | rychlý, bez filtrování |
| Google | 8.8.8.8 | 8.8.4.4 | nejznámější, bez filtrování |
| CZ.NIC (správce domény .cz) | 193.17.47.1 | 185.43.135.1 | český provozovatel |
| Quad9 | 9.9.9.9 | 149.112.112.112 | blokuje známé škodlivé weby |

Všechny jsou zdarma. Zadávejte vždy obě adresy od stejného provozovatele. Když chcete doma odfiltrovat obsah pro dospělé, použijte rodinné varianty z článku o [rodičovské kontrole](/poradna/rodicovska-kontrola-internetu/).

## Server DNS neodpovídá: co zkusit

Tuhle hlášku ukazuje Windows, když překlad názvů selže. Postupujte od nejjednoduššího:

1. **Zkuste jiné zařízení.** Když nejde web ani v mobilu na stejné Wi-Fi, chyba je v routeru nebo u poskytovatele.
2. **Restartujte router.** Vytáhněte ho na 30 vteřin ze zásuvky a dvě minuty počkejte.
3. **Vypněte VPN a na chvíli i antivirus.** Oba umí DNS přesměrovat.
4. **Vymažte paměť DNS.** Ve Windows otevřete Příkazový řádek a napište ipconfig /flushdns.
5. **Nastavte jiný DNS server** podle postupu níže.
6. **Ověřte výpadek.** Když nepomůže nic, podívejte se na [přehled výpadků internetu](/vypadek-internetu/).

Rychlý test: otevřete v prohlížeči adresu 1.1.1.1. Pokud se načte a ostatní weby ne, internet běží a zlobí právě DNS.

## Jak změnit DNS server

### Windows 11 a 10

1. Otevřete **Nastavení → Síť a internet** a svou Wi-Fi nebo Ethernet.
2. U položky Přiřazení serveru DNS klepněte na **Upravit**.
3. Vyberte Ručně a zapněte IPv4.
4. Vyplňte upřednostňovaný a alternativní server a uložte.

### iPhone

Nastavení → Wi-Fi → písmeno **i** u vaší sítě → Konfigurovat DNS → Ručně. Platí jen pro tuto síť.

### Android

Nastavení → Síť a internet → **Soukromé DNS**. Sem se nepíše číslo, ale název, například one.one.one.one nebo dns.google. Platí pro Wi-Fi i mobilní data.

### Router

Změna v routeru platí pro celou domácnost. Přihlaste se do něj a najděte DNS v části Internet, WAN nebo DHCP. Jak se do administrace dostat, popisuje návod [jak nastavit Wi-Fi router](/poradna/jak-nastavit-wifi-router/). Routery od poskytovatelů tuto volbu někdy skrývají.

**Než něco přepíšete, vyfoťte si původní hodnoty.** Zpět se vrátíte volbou Automaticky.

## Co změna DNS přinese a co ne

| Očekávání | Skutečnost |
|---|---|
| rychlejší stahování | ne, o tom rozhoduje linka a Wi-Fi |
| nižší ping ve hrách | ne, hra už adresu serveru zná |
| svižnější první otevření webu | někdy, o desítky milisekund |
| ochrana před podvodnými weby | jen u serverů s filtrem |
| soukromí | jen částečné, dotazy uvidí nový provozovatel |

Je internet pomalý? Nejdřív si [změřte rychlost](/mereni-rychlosti-internetu/) a odezvu ověřte [ping testem](/ping-test/). Často za to může [slabá Wi-Fi](/poradna/pomala-wifi-doma/), ne DNS.

## Kdy DNS raději neměnit

- **Ve firemní síti.** Přestaly by fungovat interní adresy a tiskárny.
- **U televize od operátora.** Set-top box může potřebovat jeho DNS.
- **Na Wi-Fi v hotelu nebo ve vlaku.** Přihlašovací stránka se s vlastním DNS nemusí otevřít. Přepněte dočasně na automatické.

## Šifrované DNS

Běžné dotazy na DNS jdou sítí čitelně. Šifrované DNS (DoH nebo DoT) je schová před správcem Wi-Fi i poskytovatelem. V Androidu je to zmíněné Soukromé DNS, v prohlížečích Chrome, Edge a Firefox ho najdete v nastavení zabezpečení. Neskryje ale vaši IP adresu. To umí [VPN](/poradna/co-je-vpn/).

Zdroje: [CZ.NIC, otevřené DNSSEC validující resolvery](https://www.nic.cz/odvr/), [Google Public DNS](https://developers.google.com/speed/public-dns), [Cloudflare 1.1.1.1](https://developers.cloudflare.com/1.1.1.1/).
