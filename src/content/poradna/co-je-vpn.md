---
title: "Co je VPN, k čemu je dobrá a kdy ji doma nepotřebujete"
seoTitle: "Co je VPN a k čemu slouží: jednoduché vysvětlení"
description: "Co je VPN, co opravdu skryje a co ne, jestli stačí VPN zdarma a o kolik zpomalí internet. Jak ji zapnout ve Windows, na iPhonu, Androidu a v routeru."
date: 2026-12-28
category: internet
image: "/img/poradna/co-je-vpn.webp"
imageAlt: "Notebook se zapnutou aplikací VPN a symbolem zámku na kulatém stolku u okna"
imageCredit: "Dan Nelson / Pexels"
faq:
  - q: "Co je VPN jednoduše?"
    a: "Šifrované spojení mezi vaším zařízením a serverem VPN. Weby pak vidí IP adresu toho serveru místo vaší a operátor nebo správce Wi-Fi nevidí, které stránky otevíráte."
  - q: "Je VPN v Česku legální?"
    a: "Ano, používat VPN je v Česku legální a firmy ji používají běžně. Co je nezákonné bez VPN, zůstává nezákonné i s ní. Některé státy ale VPN omezují, před cestou si to ověřte."
  - q: "Zpomaluje VPN internet?"
    a: "Ano, vždycky alespoň trochu. Data jdou oklikou přes další server a šifrují se. Na blízkém serveru bývá rozdíl malý, na serveru na jiném kontinentu výrazně vzroste odezva."
  - q: "Stačí VPN zdarma?"
    a: "Na občasné připojení k cizí Wi-Fi ano, když je od prověřené firmy, která žije z placených tarifů. Neznámým aplikacím zdarma se vyhněte, provozovatel VPN totiž vidí to, co jste chtěli skrýt před ostatními."
  - q: "Je člověk s VPN anonymní?"
    a: "Ne. Jakmile se přihlásíte k účtu, web ví, kdo jste. Poznat vás může i podle cookies a otisku prohlížeče. VPN skryje IP adresu, ne totožnost."
---

VPN je šifrovaný tunel mezi vaším zařízením a serverem poskytovatele VPN. Zkratka znamená Virtual Private Network, česky virtuální privátní síť. Weby díky ní vidí adresu serveru VPN místo té vaší a ten, kdo spravuje Wi-Fi, neuvidí, kam chodíte. Víc toho ale VPN neumí, i když reklamy tvrdí opak. Doma ji většina lidí nepotřebuje.

## Jak VPN funguje

Bez VPN jde požadavek z počítače do routeru, odtud k operátorovi a pak na web. S VPN se mezi vás a web vloží další server:

1. Aplikace VPN v zařízení data zašifruje.
2. Router i operátor předají dál zašifrovaný provoz. Vidí jen to, že jste spojení s VPN, a kolik dat teče.
3. Server VPN data rozšifruje a pošle je webu pod svou [IP adresou](/poradna/jak-zjistit-ip-adresu/).
4. Odpověď se vrátí stejnou cestou.

Důvěru tím nerušíte, jen ji přesouváte. Co dřív viděl operátor, může teď vidět provozovatel VPN. Proto na jeho výběru záleží víc než na počtu serverů.

## Co VPN skryje a co ne

| Situace | Pomůže VPN? | Proč |
|---|---|---|
| Správce cizí Wi-Fi vidí, které weby otevíráte | ano | provoz je zašifrovaný až k serveru VPN |
| Web zná vaši IP adresu a přibližnou polohu | ano | vidí adresu serveru VPN |
| Práce s firemními soubory z domova | ano | zařízení se chová, jako by bylo ve firemní síti |
| Facebook nebo Google vědí, kdo jste | ne | jste k nim přihlášení |
| Podvodný e-mail nebo falešný e-shop | ne | heslo mu předáte sami, tunel nerozhoduje |
| Virus ve staženém souboru | ne | VPN není antivirus |
| Pomalá Wi-Fi v ložnici | ne | signál se nezlepší, spojení se spíš zpomalí |

## Potřebujete VPN na veřejné Wi-Fi?

Dřív to byl hlavní důvod, dnes už tak silný není. Banky, e-maily i běžné weby používají HTTPS, takže obsah je šifrovaný i bez VPN. Bezpečnostní tým Masarykovy univerzity proto píše, že VPN na veřejné síti [není nezbytně nutná](https://security.muni.cz/en/articles/connecting-to-public-wi-fi-networks-threat-or-scare), ale skryje i to, jaké stránky navštěvujete a kolik dat přenášíte. NÚKIB ve svých materiálech doporučuje opatrnější postup: k cizí Wi-Fi se bez potřeby nepřipojovat a když už, tak přes VPN.

V praxi stačí jednoduché pravidlo. Do banky se na cestách přihlašujte přes mobilní data. Pokud má internet v telefonu využít i notebook, zapněte [hotspot z mobilu](/poradna/hotspot-z-mobilu/). A když prohlížeč na hotelové Wi-Fi varuje před neplatným certifikátem, stránku zavřete.

## Kdy se VPN vyplatí

- **Práce z domova.** Zaměstnavatel vám dá vlastní VPN, přes kterou se dostanete k firemním diskům. Nic si nekupujte.
- **Časté hotely, letiště a kavárny.** Jedno zapnutí v aplikaci a správce sítě nevidí nic.
- **Přístup domů na dálku.** Řada routerů umí běžet jako server VPN. Připojíte se z ciziny ke svému disku nebo kamerám, a to bez předplatného. Potřebujete k tomu veřejnou IP adresu.
- **Cesty.** České služby s vysíláním omezeným na Česko mohou v cizině odmítnout zahraniční adresu. Streamovací platformy ale servery VPN často blokují a obcházení zámků může porušovat jejich podmínky.

Naopak ji nekupujte kvůli rychlosti, kvůli virům ani proto, že vyskočilo okno „vaše IP adresa je odhalená“. IP adresu vidí každý web, který otevřete. Je to normální.

## VPN zdarma: co čekat

Servery a linky něco stojí. Když služba nemá placenou verzi, zjistěte, z čeho žije. U bezplatných aplikací bez jasného provozovatele to můžou být vaše data nebo reklamy.

Rozumnou výjimkou jsou bezplatné tarify firem, které vydělávají na placených. Například [Proton VPN Free](https://protonvpn.com/free-vpn) podle vlastních stránek nemá limit dat ani reklamy, funguje ale jen na jednom zařízení a pokročilé funkce nechává platícím (stav k 28. 12. 2026). Na dovolenou s jedním telefonem to stačí.

Před instalací zkontrolujte čtyři věci:

- kdo aplikaci provozuje a v jaké zemi sídlí,
- jestli zveřejnil nezávislý audit toho, že neukládá záznamy o provozu,
- jaká oprávnění v telefonu chce, přístup ke kontaktům VPN nepotřebuje,
- kolik stojí obnovení. První rok bývá výrazně levnější než ten druhý.

## Jak VPN zapnout

**Počítač a telefon.** Nejjednodušší je aplikace poskytovatele: nainstalovat, přihlásit se a připojit. Pokud máte údaje od zaměstnavatele, vložíte je i bez aplikace. Ve Windows 11 v Nastavení, Síť a internet, VPN. Na iPhonu v Nastavení, Obecné, VPN a správa zařízení. Na Androidu v nastavení sítě, název položky se liší podle výrobce.

**Router.** VPN v routeru platí pro celou domácnost včetně televize. Slabší modely ale šifrování brzdí. Než do toho půjdete, podívejte se, [jaký Wi-Fi router vybrat](/poradna/jaky-wifi-router-vybrat/).

Po zapnutí si ověřte, že spojení opravdu běží: otevřete web, který ukáže vaši IP adresu, a porovnejte ji před připojením a po něm. Musí se změnit.

## O kolik internet zpomalí

Záleží na vzdálenosti serveru, jeho vytížení a výkonu zařízení. Nevěřte procentům z reklam a změřte si to: spusťte [měření rychlosti](/mereni-rychlosti-internetu/) bez VPN, pak s ní a potom na jiném serveru. Měřte třikrát za sebou, jedno číslo může být náhoda. Pro hry sledujte hlavně [ping](/ping-test/), ten roste s každým kilometrem navíc.

Když je po připojení internet nepoužitelný, vyberte server v Česku nebo v sousední zemi. Pokud to nepomůže, přepněte v aplikaci protokol, WireGuard bývá svižnější než OpenVPN.
