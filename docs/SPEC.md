# Specifikacija: Pub kviz liga

## Opis

Aplikacija za ligu pub kviza. Igrači dobivaju bodove za dolaske i plasmane, a bodovima stječu pravo glasa o temi iduće posebne runde.

Bodovi su ERC-20 token zajednice **KvizBodovi (KVIZ)**. Token ima 0 decimala, pa 1 token vrijedi točno 1 bod. Tokeni nisu prenosivi. Troše se samo glasanjem: jedan glas spaljuje 5 bodova.

Jedna sezona lige je jedan par ugovora: token KvizBodovi i modul Glasanje. Nova sezona znači objavu novih ugovora. Stanja iz prethodne sezone ne prenose se. Modul Glasanje u kodu se zove KvizBodoviModul.

## Korisnici i uloge

| Uloga          | Tko je to                                  | Što radi                                                                                                                    |
| -------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Vlasnik        | Adresa koja je objavila ugovor tokena      | Dodaje i uklanja voditelje, jednom postavlja modul glasanja. Može sam sebe dodati za voditelja. Ne prima bodove i ne glasa. |
| Voditelj       | Adresa koju je vlasnik dodao               | Dodjeljuje bodove igračima, otvara glasanja. Ne skuplja bodove i ne glasa.                                                  |
| Igrač          | Svaka adresa koja nije voditelj ni vlasnik | Prima bodove i glasa ako ima barem 5 bodova.                                                                                |
| Modul glasanja | Ugovor Glasanje koji je vlasnik postavio   | Jedini smije spaljivati tokene, i to samo prilikom glasanja.                                                                |
| Bilo tko       | Svaka adresa                               | Čita stanja i, nakon isteka roka, rezultat glasanja.                                                                        |

## Odluke o tokenu

| Odluka                  | Odgovor                                                                                                                                                                                                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Naziv, oznaka, decimale | KvizBodovi, KVIZ, 0 decimala                                                                                                                                                                                                                                                                                         |
| Izdavanje               | Samo voditelji. Jedan poziv dodjeljuje bodove jednom igraču, u iznosu od 1 do 4 (dolazak 1 + plasman 3, 2 ili 1). Dodjela voditelju ili vlasniku se odbija.                                                                                                                                                          |
| Ukupna količina         | Bez gornje granice. Tokeni ionako nemaju novčanu vrijednost, a također bi tako onemogućili da se igračima u nekom trenu dodjeljuju bodovi. Sezona je ionako ograničena jer jedna sezona znači jedan ugovor.                                                                                                          |
| Prenosivost             | Tokeni nisu prenosivi. `transfer`, `transferFrom` i `approve` uvijek padaju. Nijedan igrač ne smije trošiti tokene drugog igrača.                                                                                                                                                                                    |
| Trošenje / spaljivanje  | Jedan glas spaljuje 5 bodova. Spaljivati smije samo modul glasanja. Vlasnik postavlja modul samo jednom.                                                                                                                                                                                                             |
| Administratori          | Voditelje dodaje i uklanja samo vlasnik. Voditelj ne može ukloniti vlasnika niti preuzeti njegovu ulogu. Vlasnik može sam sebe dodati za voditelja. Igrač koji postane voditelj zadržava bodove, ali dok je voditelj ne može glasati.                                                                                |
| Gubitak ključa          | Ako vlasnik izgubi pristup novčaniku, ugovor ostaje bez vlasnika do kraja sezone. To je prihvaćeni rizik: postojeći voditelji i dalje dijele bodove i otvaraju glasanja, a nova sezona ionako znači novi ugovor. Vlasništvo se ne može prenijeti ni odreći: `transferOwnership` i `renounceOwnership` uvijek padaju. |

## Odluke o modulu

| Odluka                                | Odgovor                                                                                                                                                                                                                                                                                                          |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tko predlaže i koliko traje           | Voditelj otvara glasanje i zadaje 2 do 5 tema te trajanje od 1 do 1440 minuta. U jednom trenutku smije biti otvoreno najviše jedno glasanje.                                                                                                                                                                     |
| Tko smije glasati                     | Igrač koji u trenutku glasanja ima barem 5 bodova i još nije glasao u tom glasanju. Voditelj ne glasa. Vlasnik ne može glasati jer nikad ne prima bodove.                                                                                                                                                        |
| Težina glasa                          | Svaki glas vrijedi jednako: jedan glas po igraču po glasanju. Glas košta 5 bodova, koji se spaljuju.                                                                                                                                                                                                             |
| Promjena glasa                        | Nije moguća.                                                                                                                                                                                                                                                                                                     |
| Bodovi usred glasanja                 | Dodjela bodova dopuštena je i dok glasanje traje. Saldo se provjerava u trenutku glasanja.                                                                                                                                                                                                                       |
| Kada se vidi rezultat                 | Funkcija rezultat vraća broj glasova tek nakon isteka roka. Glasovi se ipak mogu prebrojati i ranije iz javnih transakcija i memorije ugovora. Glasanje nije tajno: svaka transakcija glasanja javno je vidljiva na blockchainu. Glasanje završava samim istekom roka, a izričit poziv zatvaranja ne postoji.    |
| Neriješeno                            | Ugovor ne određuje pobjednika, nego vraća broj glasova po temi. Sučelje iz toga prikazuje pobjedničku temu, neriješeno (dvije ili više tema s jednakim najvećim brojem glasova) ili da nitko nije glasao. Kod neriješenog voditelj ručno otvara novo glasanje s izjednačenim temama, kao i svako drugo glasanje. |
| Teme                                  | Tema ne smije biti prazna; to provjerava ugovor. Teme se ne smiju ponavljati unutar istog glasanja; to provjerava sučelje, ugovor ne.                                                                                                                                                                            |
| Uklanjanje voditelja tijekom glasanja | Glasanje koje je taj voditelj otvorio normalno se nastavlja do isteka roka.                                                                                                                                                                                                                                      |

## Funkcije

Kad vrijedi više uvjeta za pad istodobno, vraća se poruka prvog uvjeta redom kojim su navedeni u „Kada pada”.
Ugovori ne emitiraju vlastite događaje; koriste se samo standardni događaji iz OpenZeppelina (Transfer, Approval, OwnershipTransferred).

### Ugovor tokena: KvizBodovi

#### Objava ugovora

- **Tko:** bilo tko (ta adresa postaje vlasnik)
- **Ulaz:** nema
- **Što radi:** postavlja naziv KvizBodovi, oznaku KVIZ i 0 decimala. Adresu koja objavljuje ugovor bilježi kao vlasnika. Na početku nema nijednog voditelja ni postavljenog modula, a ukupna količina je 0.
- **Kada pada:** ne pada

#### dodajVoditelja

- **Tko:** vlasnik
- **Ulaz:** adresa
- **Što radi:** dodaje adresu među voditelje
- **Kada pada:**
  - pozivatelj nije vlasnik → greška `OwnableUnauthorizedAccount` (iz OpenZeppelin Ownable)
  - adresa je nulta adresa → `Neispravna adresa`
  - adresa je već voditelj → `Adresa je vec voditelj`

#### ukloniVoditelja

- **Tko:** vlasnik
- **Ulaz:** adresa
- **Što radi:** uklanja adresu iz voditelja. Bodovi koje je ta osoba dodijelila ostaju igračima.
- **Kada pada:**
  - pozivatelj nije vlasnik → greška `OwnableUnauthorizedAccount` (iz OpenZeppelin Ownable)
  - adresa nije voditelj → `Adresa nije voditelj`

#### dodijeliBodove

- **Tko:** voditelj
- **Ulaz:** adresa igrača, iznos
- **Što radi:** izdaje igraču zadani broj tokena i za toliko povećava ukupnu količinu
- **Kada pada:**
  - pozivatelj nije voditelj → `Samo voditelj`
  - adresa igrača je nulta adresa → `Neispravna adresa`
  - adresa igrača je voditelj → `Voditelj ne skuplja bodove`
  - adresa igrača je vlasnik → `Vlasnik ne skuplja bodove`
  - iznos je manji od 1 ili veći od 4 → `Iznos mora biti od 1 do 4`

#### postaviModulGlasanja

- **Tko:** vlasnik, samo jednom
- **Ulaz:** adresa ugovora Glasanje
- **Što radi:** bilježi modul glasanja. Nakon toga tu adresu više nije moguće promijeniti.
- **Kada pada:**
  - pozivatelj nije vlasnik → greška `OwnableUnauthorizedAccount` (iz OpenZeppelin Ownable)
  - adresa je nulta adresa → `Neispravna adresa`
  - modul je već postavljen → `Modul je vec postavljen`

#### spali

- **Tko:** modul glasanja
- **Ulaz:** adresa igrača, iznos
- **Što radi:** igraču smanjuje saldo za zadani iznos i za isto toliko smanjuje ukupnu količinu
- **Napomena:** modul uvijek šalje iznos 5 i adresu igrača koji glasa, pa token ne provjerava iznos 0 ni nultu adresu.
- **Kada pada:**
  - pozivatelj nije postavljeni modul glasanja → `Samo modul glasanja`
  - igrač ima manje od zadanog iznosa → `Nedovoljno bodova`

#### transfer

- **Tko:** bilo tko
- **Ulaz:** primatelj, iznos
- **Što radi:** ništa, poziv uvijek pada
- **Kada pada:** uvijek → `Tokeni nisu prenosivi`

#### transferFrom

- **Tko:** bilo tko
- **Ulaz:** pošiljatelj, primatelj, iznos
- **Što radi:** ništa, poziv uvijek pada
- **Kada pada:** uvijek → `Tokeni nisu prenosivi`

#### approve

- **Tko:** bilo tko
- **Ulaz:** adresa, iznos
- **Što radi:** ništa, poziv uvijek pada
- **Kada pada:** uvijek → `Tokeni nisu prenosivi`

#### transferOwnership

- **Tko:** bilo tko
- **Ulaz:** nova adresa vlasnika
- **Što radi:** ništa, poziv uvijek pada
- **Kada pada:** uvijek → `Promjena vlasnistva nije dozvoljena`

#### renounceOwnership

- **Tko:** bilo tko
- **Ulaz:** nema
- **Što radi:** ništa, poziv uvijek pada
- **Kada pada:** uvijek → `Promjena vlasnistva nije dozvoljena`

#### Funkcije za čitanje

- **Tko:** bilo tko
- **Funkcije:** `name`, `symbol`, `decimals`, `totalSupply`, `balanceOf(adresa)`, `allowance(adresa, adresa)` (uvijek 0), `owner`, `jeVoditelj(adresa)`, `modulGlasanja`
- **Kada pada:** ne padaju

### Ugovor modula: Glasanje

#### Objava ugovora

- **Tko:** bilo tko (u praksi vlasnik)
- **Ulaz:** adresa ugovora KvizBodovi
- **Što radi:** bilježi koji token modul koristi. Voditelje i salda provjerava preko tog tokena.
- **Kada pada:** adresa tokena je nulta adresa → `Neispravna adresa`

#### otvoriGlasanje

- **Tko:** voditelj (prema tokenu)
- **Ulaz:** popis tema (tekst), trajanje u minutama
- **Što radi:** stvara novo glasanje sa sljedećim rednim brojem (prvo glasanje ima broj 1). Bilježi teme, početak (trenutno vrijeme bloka) i kraj (početak + trajanje). Glasanje je otvoreno dok je vrijeme bloka manje od kraja.
- **Kada pada:**
  - pozivatelj nije voditelj → `Samo voditelj`
  - modul glasanja u tokenu nije ovaj ugovor → `Modul nije postavljen`
  - tema je manje od 2 ili više od 5 → `Potrebno od 2 do 5 tema`
  - neka tema je prazan tekst → `Tema ne smije biti prazna`
  - trajanje je manje od 1 ili veće od 1440 minuta → `Trajanje mora biti od 1 do 1440 minuta`
  - prethodno glasanje još je otvoreno → `Glasanje je vec otvoreno`

#### glasaj

- **Tko:** igrač (vlasnik nema bodova pa ne može glasati)
- **Ulaz:** indeks teme u trenutno otvorenom glasanju, od 0 (prva tema ima indeks 0)
- **Što radi:** igraču spaljuje 5 bodova preko funkcije `spali` u tokenu, temi dodaje jedan glas i bilježi da je igrač glasao u tom glasanju
- **Kada pada:**
  - nijedno glasanje nije otvoreno → `Nema otvorenog glasanja`
  - pozivatelj je voditelj → `Voditelj ne glasa`
  - pozivatelj je već glasao u ovom glasanju → `Vec ste glasali`
  - tema s tim indeksom ne postoji → `Nepostojeca tema`
  - pozivatelj ima manje od 5 bodova → `Nedovoljno bodova`
  - modul nije postavljen u tokenu → `Samo modul glasanja` (poruka dolazi iz tokena; u praksi se ne može dogoditi jer otvoriGlasanje pada s `Modul nije postavljen`, K41)

#### rezultat

- **Tko:** bilo tko
- **Ulaz:** redni broj glasanja
- **Što radi:** vraća broj glasova za svaku temu, redom kojim su teme zadane. Pobjednika ili neriješeno iz tih brojeva prikazuje sučelje.
- **Kada pada:**
  - glasanje s tim brojem ne postoji → `Glasanje ne postoji`
  - rok još nije istekao (vrijeme bloka manje od kraja) → `Glasanje jos traje`

#### Funkcije za čitanje

- **Tko:** bilo tko
- **Funkcije:** `token`, `brojGlasanja`, `jeOtvoreno()`, `podaciGlasanja(redni broj)` (teme, početak, kraj, ali ne i glasovi), `jeGlasao(redni broj, adresa)`
- **Kada pada:** `podaciGlasanja` i `jeGlasao` za nepostojeći redni broj → `Glasanje ne postoji`

## Matrica ovlasti

| Funkcija                              | Vlasnik                         | Voditelj | Igrač                  | Modul glasanja | Bilo tko |
| ------------------------------------- | ------------------------------- | -------- | ---------------------- | -------------- | -------- |
| dodajVoditelja                        | ✔                               | ✘        | ✘                      | ✘              | ✘        |
| ukloniVoditelja                       | ✔                               | ✘        | ✘                      | ✘              | ✘        |
| dodijeliBodove                        | ✘ (✔ ako se dodao za voditelja) | ✔        | ✘                      | ✘              | ✘        |
| postaviModulGlasanja                  | ✔ (jednom)                      | ✘        | ✘                      | ✘              | ✘        |
| spali                                 | ✘                               | ✘        | ✘                      | ✔              | ✘        |
| transfer / transferFrom / approve     | ✘                               | ✘        | ✘                      | ✘              | ✘        |
| transferOwnership / renounceOwnership | ✘                               | ✘        | ✘                      | ✘              | ✘        |
| otvoriGlasanje                        | ✘ (✔ ako se dodao za voditelja) | ✔        | ✘                      | ✘              | ✘        |
| glasaj                                | ✘                               | ✘        | ✔ (≥ 5 bodova, jednom) | ✘              | ✘        |
| rezultat (nakon roka)                 | ✔                               | ✔        | ✔                      | ✔              | ✔        |
| funkcije za čitanje                   | ✔                               | ✔        | ✔                      | ✔              | ✔        |

## Model podataka na lancu

**KvizBodovi**

- `owner`: adresa (iz OpenZeppelin Ownable)
- `voditelji`: adresa → da/ne
- `modulGlasanja`: adresa (prazna dok se ne postavi)
- salda i ukupna količina: vodi ih OpenZeppelin ERC20 (`_balances`, `_totalSupply`), a čitaju se preko `balanceOf` i `totalSupply`
- naziv, oznaka i decimale (KvizBodovi, KVIZ, 0)

**Glasanje**

- `token`: adresa ugovora KvizBodovi
- `brojGlasanja`: broj zadnjeg otvorenog glasanja (0 ako ga nije bilo)
- `glasanja`: redni broj → { teme (2–5 tekstova), početak, kraj, glasovi po temi }
- `glasao`: redni broj glasanja → adresa → da/ne

- Svi brojevi (iznosi, trajanje, indeks teme, redni broj glasanja, početak, kraj, glasovi) su tipa `uint256`.

## Što se NE sprema na blockchain

- imena, nadimci i ostali osobni podaci igrača i voditelja te veza imena s adresom
- datumi, mjesta i rezultati pojedinih kviz večeri te razlog dodjele bodova (dolazak ili koje mjesto). Na lancu se vidi samo iznos.
- opisi tema i pitanja posebne runde. Na lancu su samo nazivi tema.
- podaci iz prethodnih sezona (svaka sezona ima vlastite ugovore)

## Kriteriji prihvaćanja

**Token: osnovno**

- **K1**
  - Zadano: ugovor KvizBodovi je upravo objavljen.
  - Kada: bilo tko čita naziv, oznaku, decimale i ukupnu količinu.
  - Tada: dobiva KvizBodovi, KVIZ, 0 i 0.

**Voditelji**

- **K2**
  - Zadano: adresa A nije voditelj.
  - Kada: vlasnik poziva dodajVoditelja(A).
  - Tada: jeVoditelj(A) vraća da.
- **K3**
  - Zadano: pozivatelj nije vlasnik.
  - Kada: poziva dodajVoditelja ili ukloniVoditelja.
  - Tada: poziv pada s greskom OwnableUnauthorizedAccount.
- **K4**
  - Zadano: adresa A je voditelj.
  - Kada: vlasnik ponovno poziva dodajVoditelja(A).
  - Tada: poziv pada s porukom `Adresa je vec voditelj`.
- **K5**
  - Zadano: vlasnik nije voditelj.
  - Kada: vlasnik poziva dodajVoditelja sa svojom adresom.
  - Tada: jeVoditelj(vlasnik) vraća da.
- **K6**
  - Zadano: ugovor postoji.
  - Kada: vlasnik poziva dodajVoditelja s nultom adresom.
  - Tada: poziv pada s porukom `Neispravna adresa`.
- **K7**
  - Zadano: adresa A nije voditelj.
  - Kada: vlasnik poziva ukloniVoditelja(A).
  - Tada: poziv pada s porukom `Adresa nije voditelj`.
- **K8**
  - Zadano: adresa A je voditelj.
  - Kada: vlasnik poziva ukloniVoditelja(A).
  - Tada: jeVoditelj(A) vraća ne, a dodijeliBodove koji poziva A pada s porukom `Samo voditelj`.
- **K9**
  - Zadano: V je voditelj.
  - Kada: V poziva dodajVoditelja ili ukloniVoditelja.
  - Tada: poziv pada s greskom OwnableUnauthorizedAccount, a vlasnik ostaje isti.

**Dodjela bodova**

- **K10**
  - Zadano: V je voditelj, a igrač I ima 0 bodova.
  - Kada: V poziva dodijeliBodove(I, 4).
  - Tada: I ima 4 boda, a ukupna količina poraste za 4.
- **K11**
  - Zadano: V je voditelj.
  - Kada: V poziva dodijeliBodove s iznosom 0 ili 5.
  - Tada: poziv pada s porukom `Iznos mora biti od 1 do 4`.
- **K12**
  - Zadano: pozivatelj nije voditelj (npr. igrač ili vlasnik koji se nije dodao za voditelja).
  - Kada: poziva dodijeliBodove.
  - Tada: poziv pada s porukom `Samo voditelj`.
- **K13**
  - Zadano: V i W su voditelji.
  - Kada: V poziva dodijeliBodove(W, 1) ili dodijeliBodove(V, 1).
  - Tada: poziv pada s porukom `Voditelj ne skuplja bodove`.
- **K14**
  - Zadano: V je voditelj.
  - Kada: V poziva dodijeliBodove s nultom adresom.
  - Tada: poziv pada s porukom `Neispravna adresa`.

**Prenosivost**

- **K15**
  - Zadano: igrač I ima 10 bodova.
  - Kada: I poziva transfer prema bilo kojoj adresi.
  - Tada: poziv pada s porukom `Tokeni nisu prenosivi`, a saldo ostaje 10.
- **K16**
  - Zadano: igrač I ima 10 bodova.
  - Kada: bilo tko poziva transferFrom s I kao pošiljateljem.
  - Tada: poziv pada s porukom `Tokeni nisu prenosivi`, a saldo ostaje 10.

**Modul i spaljivanje**

- **K17**
  - Zadano: modul nije postavljen.
  - Kada: vlasnik poziva postaviModulGlasanja(M).
  - Tada: modulGlasanja vraća M.
- **K18**
  - Zadano: modul je već postavljen.
  - Kada: vlasnik ponovno poziva postaviModulGlasanja.
  - Tada: poziv pada s porukom `Modul je vec postavljen`.
- **K19**
  - Zadano: pozivatelj nije vlasnik.
  - Kada: poziva postaviModulGlasanja.
  - Tada: poziv pada s greskom OwnableUnauthorizedAccount.
- **K20**
  - Zadano: pozivatelj nije postavljeni modul glasanja (uključujući vlasnika i voditelje).
  - Kada: poziva spali.
  - Tada: poziv pada s porukom `Samo modul glasanja`.

**Otvaranje glasanja**

- **K21**
  - Zadano: V je voditelj i nijedno glasanje nije otvoreno.
  - Kada: V otvara glasanje s 3 teme i trajanjem od 60 minuta.
  - Tada: brojGlasanja se poveća za 1, a kraj glasanja je 60 minuta nakon početka.
- **K22**
  - Zadano: V je voditelj.
  - Kada: otvara glasanje s 1 ili 6 tema.
  - Tada: poziv pada s porukom `Potrebno od 2 do 5 tema`.
- **K23**
  - Zadano: V je voditelj.
  - Kada: otvara glasanje s trajanjem 0 ili 1441 minuta.
  - Tada: poziv pada s porukom `Trajanje mora biti od 1 do 1440 minuta`.
- **K24**
  - Zadano: jedno glasanje je otvoreno.
  - Kada: voditelj otvara novo glasanje.
  - Tada: poziv pada s porukom `Glasanje je vec otvoreno`.
- **K25**
  - Zadano: pozivatelj nije voditelj.
  - Kada: otvara glasanje.
  - Tada: poziv pada s porukom `Samo voditelj`.
- **K26**
  - Zadano: rok prethodnog glasanja je istekao (glasanje je time automatski zatvoreno).
  - Kada: voditelj otvara novo glasanje.
  - Tada: novo glasanje je otvoreno.

**Glasanje**

- **K27**
  - Zadano: glasanje je otvoreno, a igrač I ima 7 bodova i nije glasao.
  - Kada: I glasa za temu s indeksom 1.
  - Tada: I ima 2 boda, ukupna količina se smanji za 5, jeGlasao vraća da, a nakon isteka roka rezultat za temu s indeksom 1 vraća 1.
- **K28**
  - Zadano: glasanje je otvoreno, a igrač I ima 4 boda.
  - Kada: I glasa.
  - Tada: poziv pada s porukom `Nedovoljno bodova`, a saldo ostaje 4.
- **K29**
  - Zadano: igrač I je već glasao u otvorenom glasanju i ima još barem 5 bodova.
  - Kada: I ponovno glasa, za istu ili drugu temu.
  - Tada: poziv pada s porukom `Vec ste glasali`, saldo ostaje nepromijenjen, a nakon isteka roka rezultat pokazuje samo prvi glas.
- **K30**
  - Zadano: glasanje je otvoreno, a igrač I ima 3 boda.
  - Kada: voditelj dodijeli I 2 boda, a zatim I glasa.
  - Tada: glas je zabilježen, a I ima 0 bodova.
- **K31**
  - Zadano: glasanje je otvoreno.
  - Kada: voditelj pokušava glasati.
  - Tada: poziv pada s porukom `Voditelj ne glasa`.
- **K32**
  - Zadano: glasanje s 3 teme je otvoreno.
  - Kada: igrač glasa za temu s indeksom 3.
  - Tada: poziv pada s porukom `Nepostojeca tema`.
- **K33**
  - Zadano: nijedno glasanje nije otvoreno, ili je rok zadnjeg istekao.
  - Kada: igrač glasa.
  - Tada: poziv pada s porukom `Nema otvorenog glasanja`.

**Rezultat**

- **K34**
  - Zadano: glasanje br. 1 još traje.
  - Kada: bilo tko traži rezultat glasanja br. 1.
  - Tada: poziv pada s porukom `Glasanje jos traje`.
- **K35**
  - Zadano: rok glasanja br. 1 s temama A, B i C je istekao, a tema A ima 4 glasa, tema B 2 glasa i tema C 0 glasova.
  - Kada: bilo tko traži rezultat glasanja br. 1.
  - Tada: rezultat vraća 4, 2 i 0.
- **K36**
  - Zadano: V je voditelj, a vlasnik nije voditelj.
  - Kada: V poziva dodijeliBodove s adresom vlasnika.
  - Tada: poziv pada s porukom `Vlasnik ne skuplja bodove`.
- **K37**
  - Zadano: igrač I ima 10 bodova.
  - Kada: I poziva approve za bilo koju adresu i iznos.
  - Tada: poziv pada s porukom `Tokeni nisu prenosivi`.
- **K38**
  - Zadano: glasanje br. 9 nije nikad otvoreno.
  - Kada: bilo tko traži rezultat glasanja br. 9.
  - Tada: poziv pada s porukom `Glasanje ne postoji`.
- **K39**
  - Zadano: pozivatelj je vlasnik ili bilo tko drugi.
  - Kada: pozivatelj poziva transferOwnership ili renounceOwnership.
  - Tada: poziv pada s porukom `Promjena vlasnistva nije dozvoljena`, a owner ostaje isti.
- **K40**

  - Zadano: V je voditelj i nijedno glasanje nije otvoreno.
  - Kada: V otvara glasanje u kojem je jedna od tema prazan tekst.
  - Tada: poziv pada s porukom `Tema ne smije biti prazna`.

- **K41**

  - Zadano: modul glasanja u tokenu nije postavljen.
  - Kada: voditelj otvara glasanje.
  - Tada: poziv pada s porukom `Modul nije postavljen`, a brojGlasanja se ne mijenja.

- **K42**
  - Zadano: I je glasao u glasanju 1, rok je istekao, otvoreno je glasanje 2, a I ima 5 bodova.
  - Kada: I glasa u glasanju 2.
  - Tada: glas uspijeva, I ima 0 bodova, a jeGlasao(2, I) vraća da.
- **K43**

  - Zadano: glasanje je otvoreno, a vlasnik nije voditelj.
  - Kada: vlasnik glasa.
  - Tada: poziv pada s porukom `Nedovoljno bodova`.

- **K44**

  - Zadano: ugovor KvizBodovi postoji, a igrač I ima 10 bodova.
  - Kada: bilo tko poziva allowance(I, bilo koja adresa).
  - Tada: vraća 0.

- **K45**
  - Zadano: ugovor KvizBodovi je objavljen na adresi T.
  - Kada: objavljuje se ugovor Glasanje s adresom T, odnosno s nultom adresom.
  - Tada: u prvom slučaju token() vraća T, a u drugom objava pada s porukom `Neispravna adresa`.

## Izvan opsega

- prijenos vlasništva, odricanje od vlasništva i oporavak pristupa ako vlasnik izgubi ključ (prihvaćeni rizik)
- gornja granica ukupne količine
- više sezona u jednom ugovoru i prijenos bodova između sezona
- promjena ili povlačenje glasa te povrat spaljenih bodova
- izričito ili prijevremeno zatvaranje glasanja
- automatsko ponovno glasanje kod neriješenog rezultata
- zamjena modula glasanja nakon što je postavljen
- predlaganje tema od strane igrača
- svaka funkcionalnost koja nije navedena u ovom dokumentu
- tajnost glasanja: svaka transakcija glasanja javno je vidljiva na blockchainu
- provjera ponavljanja tema na lancu (provjerava je sučelje)
- određivanje pobjednika na lancu (određuje ga sučelje iz broja glasova)
- provjera da je postavljeni modul stvarno ugovor Glasanje: vlasniku se vjeruje, a modul se postavlja jednom i javno je vidljiv (prihvaćeni rizik)
- ograničenje da voditelj ne dodjeljuje bodove vlastitim drugim adresama: voditeljima se vjeruje, kao i kod upisa dolazaka (prihvaćeni rizik)
- duljina teme, teme od samih razmaka i ponavljanje tema pri izravnom pozivu ugovora (za sadržaj tema odgovoran je voditelj)
- gašenje ugovora prethodne sezone: stari ugovori i dalje postoje, a sučelje koristi samo adrese aktualne sezone

## Otvorena pitanja

Nema otvorenih pitanja. Sve odluke su upisane u odgovarajuće odjeljke.

## Sljedivost

| Funkcija                             | Kriteriji                                   |
| ------------------------------------ | ------------------------------------------- |
| name, symbol, decimals               | K1                                          |
| totalSupply                          | K1, K10, K27                                |
| balanceOf                            | K10, K15, K16, K27, K28, K30, K42           |
| allowance                            | K44                                         |
| transfer                             | K15                                         |
| transferFrom                         | K16                                         |
| approve                              | K37                                         |
| owner                                | K9, K39                                     |
| transferOwnership, renounceOwnership | K39                                         |
| dodajVoditelja                       | K2, K3, K4, K5, K6, K9                      |
| ukloniVoditelja                      | K3, K7, K8, K9                              |
| jeVoditelj                           | K2, K5, K8                                  |
| dodijeliBodove                       | K8, K10, K11, K12, K13, K14, K30, K36       |
| postaviModulGlasanja                 | K17, K18, K19                               |
| modulGlasanja                        | K17                                         |
| spali                                | K20, K27                                    |
| konstruktor modula, token            | K45                                         |
| otvoriGlasanje                       | K21, K22, K23, K24, K25, K26, K40, K41      |
| glasaj                               | K27, K28, K29, K30, K31, K32, K33, K42, K43 |
| rezultat                             | K27, K29, K34, K35, K38                     |
| brojGlasanja                         | K21, K41                                    |
| jeOtvoreno                           | K26                                         |
| podaciGlasanja                       | K21                                         |
| jeGlasao                             | K27, K42                                    |

### Kriterij → test

| Kriterij | Datoteka                | Test                                                                                                      |
| -------- | ----------------------- | --------------------------------------------------------------------------------------------------------- |
| K1       | KvizBodovi.test.js      | K1: nakon objave naziv je KvizBodovi, oznaka KVIZ, 0 decimala i ukupna količina 0                         |
| K2       | KvizBodovi.test.js      | K2: vlasnik dodaje adresu A i jeVoditelj(A) vraća da                                                      |
| K3       | KvizBodovi.test.js      | K3: dodajVoditelja i ukloniVoditelja koje ne poziva vlasnik padaju s OwnableUnauthorizedAccount           |
| K4       | KvizBodovi.test.js      | K4: ponovno dodavanje istog voditelja pada s porukom Adresa je vec voditelj                               |
| K5       | KvizBodovi.test.js      | K5: vlasnik dodaje sam sebe za voditelja i jeVoditelj(vlasnik) vraća da                                   |
| K6       | KvizBodovi.test.js      | K6: dodajVoditelja s nultom adresom pada s porukom Neispravna adresa                                      |
| K7       | KvizBodovi.test.js      | K7: ukloniVoditelja za adresu koja nije voditelj pada s porukom Adresa nije voditelj                      |
| K8       | KvizBodovi.test.js      | K8: uklonjeni voditelj više nije voditelj i ne može dodjeljivati bodove                                   |
| K9       | KvizBodovi.test.js      | K9: voditelj ne može dodavati ni uklanjati voditelje, a vlasnik ostaje isti                               |
| K10      | KvizBodovi.test.js      | K10: voditelj dodjeljuje igraču 4 boda, igrač ima 4, a ukupna količina poraste za 4                       |
| K11      | KvizBodovi.test.js      | K11: dodjela iznosa 0 ili 5 pada s porukom Iznos mora biti od 1 do 4                                      |
| K12      | KvizBodovi.test.js      | K12: igrač ili vlasnik koji nije voditelj ne može dodjeljivati bodove (Samo voditelj)                     |
| K13      | KvizBodovi.test.js      | K13: dodjela drugom voditelju ili sebi pada s porukom Voditelj ne skuplja bodove                          |
| K14      | KvizBodovi.test.js      | K14: dodjela nultoj adresi pada s porukom Neispravna adresa                                               |
| K15      | KvizBodovi.test.js      | K15: transfer pada s porukom Tokeni nisu prenosivi, a saldo ostaje 10                                     |
| K16      | KvizBodovi.test.js      | K16: transferFrom s igračem kao pošiljateljem pada s porukom Tokeni nisu prenosivi, a saldo ostaje 10     |
| K17      | KvizBodovi.test.js      | K17: vlasnik postavlja modul M i modulGlasanja vraća M                                                    |
| K18      | KvizBodovi.test.js      | K18: ponovno postavljanje modula pada s porukom Modul je vec postavljen                                   |
| K19      | KvizBodovi.test.js      | K19: postaviModulGlasanja koje ne poziva vlasnik pada s OwnableUnauthorizedAccount                        |
| K20      | KvizBodovi.test.js      | K20: spali koje ne poziva postavljeni modul (vlasnik, voditelj, igrač) pada s porukom Samo modul glasanja |
| K21      | KvizBodoviModul.test.js | K21: voditelj otvara glasanje s 3 teme i 60 minuta                                                        |
| K22      | KvizBodoviModul.test.js | K22: 1 ili 6 tema pada s 'Potrebno od 2 do 5 tema'                                                        |
| K23      | KvizBodoviModul.test.js | K23: trajanje 0 ili 1441 minuta pada                                                                      |
| K24      | KvizBodoviModul.test.js | K24: novo glasanje dok je jedno otvoreno pada                                                             |
| K25      | KvizBodoviModul.test.js | K25: pozivatelj koji nije voditelj ne može otvoriti glasanje                                              |
| K26      | KvizBodoviModul.test.js | K26: nakon isteka roka voditelj otvara novo glasanje                                                      |
| K27      | KvizBodoviModul.test.js | K27: igrač sa 7 bodova glasa za temu 1                                                                    |
| K28      | KvizBodoviModul.test.js | K28: igrač s 4 boda ne može glasati                                                                       |
| K29      | KvizBodoviModul.test.js | K29: drugi glas istog igrača pada, vrijedi samo prvi                                                      |
| K30      | KvizBodoviModul.test.js | K30: bodovi dodijeljeni usred glasanja omogućuju glas                                                     |
| K31      | KvizBodoviModul.test.js | K31: voditelj ne glasa                                                                                    |
| K32      | KvizBodoviModul.test.js | K32: glas za nepostojeću temu (indeks 3 od 3 teme) pada                                                   |
| K33      | KvizBodoviModul.test.js | K33: glas bez otvorenog glasanja ili nakon isteka roka pada                                               |
| K34      | KvizBodoviModul.test.js | K34: rezultat dok glasanje traje pada                                                                     |
| K35      | KvizBodoviModul.test.js | K35: nakon roka rezultat vraća 4, 2 i 0                                                                   |
| K36      | KvizBodovi.test.js      | K36: dodjela vlasniku koji nije voditelj pada s porukom Vlasnik ne skuplja bodove                         |
| K37      | KvizBodovi.test.js      | K37: approve pada s porukom Tokeni nisu prenosivi                                                         |
| K38      | KvizBodoviModul.test.js | K38: rezultat nepostojećeg glasanja br. 9 pada                                                            |
| K39      | KvizBodovi.test.js      | K39: transferOwnership i renounceOwnership padaju za vlasnika i bilo koga, a owner ostaje isti            |
| K40      | KvizBodoviModul.test.js | K40: prazna tema pada                                                                                     |
| K41      | KvizBodoviModul.test.js | K41: modul koji nije postavljen u tokenu ne otvara glasanje                                               |
| K42      | KvizBodoviModul.test.js | K42: igrač koji je glasao u glasanju 1 glasa i u glasanju 2                                               |
| K43      | KvizBodoviModul.test.js | K43: vlasnik koji nije voditelj ne može glasati                                                           |
| K44      | KvizBodovi.test.js      | K44: allowance(igrač, bilo koja adresa) vraća 0                                                           |
| K45      | KvizBodoviModul.test.js | K45: objava modula s adresom tokena i s nultom adresom                                                    |
