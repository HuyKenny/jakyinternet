---
title: "Heslo k Wi-Fi: jak ho zjistit a jak ho změnit"
description: "Jak zjistit heslo k Wi-Fi ve Windows, na Macu, Androidu, iPhonu i na routeru. Jak heslo změnit, jak má vypadat bezpečné heslo a jak ho sdílet přes QR kód."
date: 2026-12-08
category: wifi
image: "/img/poradna/heslo-k-wifi.webp"
imageAlt: "Ovládací centrum telefonu se zapnutou ikonou Wi-Fi"
imageCredit: "Brett Jordan / Pexels"
---

Přišla návštěva, koupili jste novou televizi, nebo se potřebujete připojit z notebooku, a heslo k Wi-Fi nikdo nezná. Dobrá zpráva: pokud je k síti připojené aspoň jedno vaše zařízení, heslo zjistíte za minutu. Tento návod je pro **vlastní síť** nebo síť, ke které máte oprávnění. Prolamování cizích sítí je trestné a nepomáháme s ním.

## Kde heslo najít bez počítače

**Štítek na routeru.** Na spodní nebo zadní straně routeru bývá název sítě (SSID) a výchozí heslo, často označené jako „Wi-Fi key“, „WPA key“ nebo „Heslo“. Platí, pokud heslo nikdo nezměnil.

**Smlouva nebo předávací protokol.** Někteří poskytovatelé uvádějí přihlašovací údaje v dokumentech od technika nebo v zákaznické aplikaci.

## Windows 11 a 10

1. Otevřete **Nastavení → Síť a internet → Wi-Fi**.
2. Klikněte na vlastnosti připojené sítě a zvolte **Zobrazit** u klíče zabezpečení Wi-Fi.

Funguje to i přes příkazový řádek, a to i pro sítě, ke kterým jste byli připojení dřív:

```
netsh wlan show profile name="NazevSite" key=clear
```

Heslo najdete na řádku **Obsah klíče** (Key Content). Seznam uložených sítí vypíše `netsh wlan show profiles`.

## macOS

V novějších verzích macOS otevřete **Nastavení systému → Wi-Fi**, u známé sítě klikněte na tři tečky a zvolte **Zkopírovat heslo**. Ve starších verzích heslo najdete v aplikaci **Klíčenka** (Keychain Access): vyhledejte název sítě, otevřete položku a zaškrtněte **Zobrazit heslo**. Mac si vyžádá heslo k účtu.

## Android

Od Androidu 10 otevřete **Nastavení → Wi-Fi**, klepněte na připojenou síť a zvolte **Sdílet**. Telefon ukáže **QR kód** a u většiny výrobců i heslo pod ním. QR kód stačí naskenovat druhým telefonem a připojí se sám.

## iPhone a iPad

Od iOS 16 otevřete **Nastavení → Wi-Fi**, klepněte na ikonu (i) u sítě a pak na **Heslo**. Po ověření Face ID nebo Touch ID se heslo zobrazí a můžete ho zkopírovat. Když je druhý iPhone ve vašich kontaktech, stačí ho přiblížit: nabídne sdílení hesla sám.

## V administraci routeru

Heslo vidíte i měníte v administraci routeru. Do prohlížeče na zařízení připojeném k síti zadejte adresu routeru, nejčastěji **192.168.0.1** nebo **192.168.1.1** (přesná adresa bývá na štítku, nebo ji zjistíte podle návodu [jak zjistit IP adresu](/poradna/jak-zjistit-ip-adresu/)). Přihlašovací údaje do administrace jsou také na štítku, nebo je máte od poskytovatele. Heslo k Wi-Fi bývá v sekci **Wi-Fi / Bezdrátová síť / Zabezpečení**.

Některé routery operátorů se spravují přes aplikaci poskytovatele místo webové administrace. Když si nevíte rady, poradí zákaznická linka.

## Jak heslo k Wi-Fi změnit

1. Přihlaste se do administrace routeru (viz výše) nebo do aplikace poskytovatele.
2. V sekci Wi-Fi zadejte nové heslo. Pokud má router dvě sítě (2,4 a 5 GHz), změňte heslo u obou.
3. Uložte. Router se může restartovat a všechna zařízení se odpojí.
4. Připojte zařízení znovu s novým heslem. Chytré zásuvky, kamery a tiskárny často vyžadují nové spárování v jejich aplikaci.

Při té příležitosti **změňte i heslo do administrace routeru**, pokud je stále výchozí. Výchozí hesla z výroby jsou to první, co útočník zkouší.

## Jak má vypadat bezpečné heslo k Wi-Fi

- **Aspoň 12 znaků**, ideálně fráze z několika slov, třeba „ZelenyKolobezkaPodLipou7“. Dobře se pamatuje i diktuje návštěvě.
- **Žádné jméno, adresa ani datum narození.**
- **Zabezpečení WPA2 nebo WPA3.** WEP a WPA jsou zastaralé a prolomí se během minut. Typ zabezpečení nastavíte ve stejné sekci jako heslo.
- **Síť pro hosty.** Lepší routery umí oddělenou síť pro návštěvy, která nevidí vaše počítače a tiskárny. Heslo hlavní sítě pak nemusíte půjčovat nikomu.

## Sdílení hesla přes QR kód

Pro návštěvy se hodí vytisknout QR kód s přihlášením do sítě pro hosty. Android ho vygeneruje přes Sdílet, router nebo aplikace poskytovatele často také. Telefon ho naskenuje fotoaparátem a připojí se bez opisování.

## Připojili jste se, a stejně to nejede?

Když je heslo v pořádku, ale internet je pomalý nebo vypadává, změřte ho [Wi-Fi testem](/wifi-test/) a [testem rychlosti](/mereni-rychlosti-internetu/) na kabelu. Pomalá Wi-Fi bývá otázkou umístění routeru nebo dosahu: poradí článek [Pomalá Wi-Fi doma](/poradna/pomala-wifi-doma/) a [Zesilovač Wi-Fi signálu, mesh, nebo access point](/poradna/zesilovac-wifi-signalu/). Když internet nejde vůbec, projděte si postup při [výpadku internetu](/vypadek-internetu/).
