---
title: "Jak zjistit IP adresu počítače, mobilu a routeru"
seoTitle: "Jak zjistit IP adresu: Windows, iPhone, Android"
description: "Jak zjistit IP adresu ve Windows 11, na iPhonu, Androidu i v routeru. Rozdíl mezi veřejnou a místní adresou, co z ní kdo pozná a jak ji změnit."
date: 2026-12-28
category: internet
image: "/img/poradna/jak-zjistit-ip-adresu.webp"
imageAlt: "Síťový přepínač se zapojenými ethernetovými kabely a svítícími kontrolkami"
imageCredit: "Pascal 📷 / Pexels"
faq:
  - q: "Jak zjistím svou veřejnou IP adresu?"
    a: "Zadejte do vyhledávače „moje IP adresa“ a otevřete některý z webů, které ji zobrazí. Vypněte přitom VPN, jinak uvidíte adresu serveru VPN."
  - q: "Jaká je IP adresa routeru?"
    a: "Nejčastěji 192.168.0.1 nebo 192.168.1.1. Přesně ji zjistíte ve Windows příkazem ipconfig na řádku Výchozí brána, na iPhonu v podrobnostech Wi-Fi na řádku Směrovač."
  - q: "Dá se podle IP adresy zjistit, kde bydlím?"
    a: "Běžný člověk zjistí operátora a přibližně město, často nepřesně. Konkrétní domácnost zná jen operátor a údaje předává úřadům na základě zákona."
  - q: "Jak změním IP adresu?"
    a: "Místní adresu změníte v nastavení sítě nebo v routeru. Veřejnou přiděluje operátor, u proměnlivé adresy někdy pomůže router na delší dobu vypnout. Jinou veřejnou adresu dostanete i po připojení přes mobilní data nebo VPN."
  - q: "Proč mi web ukazuje adresu s písmeny?"
    a: "Je to IPv6, novější formát adres. Vypadá například jako 2001:db8::1 a zařízení ji může používat současně se starší IPv4."
---

Nejdřív si ujasněte, kterou adresu hledáte. **Místní IP adresu** má počítač nebo telefon ve vaší domácí síti a najdete ji v nastavení zařízení. **Veřejnou IP adresu** vidí weby na internetu a ukáže vám ji prohlížeč. K tiskárně, kameře nebo routeru potřebujete tu místní, technické podpoře hry nebo firemní sítě většinou diktujete veřejnou.

| | Místní adresa | Veřejná adresa |
|---|---|---|
| Kdo ji přidělil | váš router | operátor |
| Kdo ji vidí | zařízení u vás doma | každý web, který otevřete |
| Jak vypadá | 192.168.x.x, 10.x.x.x nebo 172.16.x.x až 172.31.x.x | jakákoli jiná, například 185.x.x.x |
| Kde ji najdete | nastavení sítě v zařízení | web, který ji zobrazí |

## Veřejná IP adresa: stačí prohlížeč

Vypněte VPN, připojte se k domácí Wi-Fi a zadejte do vyhledávače „moje IP adresa“. Weby, které najdete, ji ukážou hned nahoře. Když totéž uděláte v mobilu s vypnutou Wi-Fi, vyjde jiné číslo, protože telefon jde přes mobilního operátora.

Můžete vidět i dvě adresy najednou. Kratší s tečkami je IPv4, delší s písmeny a dvojtečkami IPv6. Obě jsou správně.

## Jak zjistit IP adresu ve Windows 11 a 10

1. Otevřete **Nastavení** a **Síť a internet**.
2. Klikněte na **Wi-Fi** nebo **Ethernet** podle toho, jak jste připojení, a vyberte svou síť.
3. Najděte řádek **IPv4 adresa**.

Stejný postup popisuje i [podpora Microsoftu](https://support.microsoft.com/cs-cz/windows/f21a9bbc-c582-55cd-35e0-73431160a1b9). Rychlejší cesta vede přes příkazový řádek: stiskněte Win + R, napište `cmd`, potvrďte a zadejte `ipconfig`. Hledáte dva řádky. **Adresa IPv4** patří počítači, **Výchozí brána** je adresa routeru.

Výpis bývá dlouhý, protože obsahuje i nepoužívané adaptéry. Přeskočte ty, u kterých stojí „Médium odpojeno“.

## IP adresa na iPhonu a iPadu

Otevřete **Nastavení**, **Wi-Fi** a klepněte na modré „i“ vedle názvu své sítě. V části Adresa IPv4 je řádek **Adresa IP**, kousek pod ním **Směrovač**, tedy router.

## IP adresa na Androidu

Otevřete **Nastavení**, **Síť a internet**, **Internet** a klepněte na ozubené kolo u připojené sítě. Adresa bývá až dole v podrobnostech. Samsung má místo toho položku Připojení a pak Wi-Fi. Když ji nenajdete, napište do vyhledávání v nastavení „IP adresa“.

## Mac, televize a tiskárna

- **Mac:** Nastavení systému, Wi-Fi, tlačítko Podrobnosti u připojené sítě.
- **Chytrá televize:** nastavení sítě, položka Stav sítě nebo Informace o síti.
- **Tiskárna:** na displeji v nabídce sítě, u modelů bez displeje pomůže vytištění stránky s konfigurací. Celý postup je v návodu, [jak připojit tiskárnu k Wi-Fi](/poradna/jak-pripojit-tiskarnu-k-wifi/).
- **Cokoli jiného:** přihlaste se do routeru a otevřete seznam připojených zařízení. U každého uvidíte název i adresu.

## IP adresa routeru a přihlášení do něj

Adresu z řádku Výchozí brána nebo Směrovač napište do prohlížeče, tam, kam píšete adresy webů. Otevře se přihlášení do routeru. Heslo bývá na štítku zespodu a není to totéž co [heslo k Wi-Fi](/poradna/heslo-k-wifi/). Co pak uvnitř změnit jako první, radí článek [jak nastavit Wi-Fi router](/poradna/jak-nastavit-wifi-router/).

## Máte vlastní veřejnou adresu, nebo ji sdílíte?

Adres IPv4 je málo, a tak operátoři často schovávají víc domácností za jednu veřejnou adresu. Říká se tomu CGNAT. Běžnému prohlížení nevadí. Vadí, když chcete domů na dálku: ke kameře, na síťový disk nebo na vlastní herní server.

Ověření zabere dvě minuty:

1. V administraci routeru najděte adresu WAN, tedy tu, kterou dostal od operátora.
2. Porovnejte ji s adresou, kterou vám ukáže web.
3. Když jsou stejné, veřejnou adresu máte. Když se liší a v routeru vidíte adresu od 100.64 do 100.127 nebo některou z místních, jste za CGNAT.

Vlastní veřejnou adresu operátoři na požádání přidělují, někdy za měsíční poplatek. Zeptejte se zároveň, jestli bude pevná, nebo se může měnit.

## Co z IP adresy kdo pozná

Web z ní vyčte operátora a odhad polohy. Ten odhad bývá mimo, někdy ukáže sídlo operátora na druhém konci republiky. Jméno ani ulici z ní nikdo cizí nedostane. Kdo tvrdí v e-mailu, že má vaši IP adresu a ví o vás všechno, zkouší vydírat naslepo.

Pokud adresu webům ukazovat nechcete, skryje ji VPN. Co přesně umí a kdy za ni nemá smysl platit, vysvětluje článek [co je VPN](/poradna/co-je-vpn/).

## Když síť hlásí konflikt adres

Dvě zařízení dostala stejnou místní adresu a jedno z nich nefunguje. Vypněte a zapněte na něm Wi-Fi. Když to nepomůže, restartujte router. Pokud jste některému zařízení adresu zadali ručně, vraťte ho na automatické přidělování (DHCP) a pevnou adresu mu raději rezervujte v routeru.
