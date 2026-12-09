# AI dnevnik

## Projekt

- **Niša:** Aplikacija za pub kviz ligu: igrači dobivaju bodove za dolaske i plasmane, a bodovima stječu pravo glasa o temi iduće posebne runde
- **Modul:** glasanje

## E1 - Prva transakcija (2026-12-06)

| Podatak     | Vrijednost                                                                                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| Moja adresa | `0x3B89751468deCA3e30F2d72d520039ADd8Fa823B`                                                                            |
| Hash        | [0x13626926…1d6059](https://sepolia.etherscan.io/tx/0x13626926aa7920d52c9e952f7c31050fa728807ef95fc92f72b335122b1d6059) |
| Broj bloka  | 12283624                                                                                                                |
| Nonce       | 0                                                                                                                       |
| Gas used    | 204 600                                                                                                                 |
| Gas price   | 1,500305653 Gwei                                                                                                        |
| Naknada     | 0,0003069625366038 ETH                                                                                                  |

**Provjera računom:**
204 600 × 1,500305653 Gwei = 306 962,5366038 Gwei = 0,0003069625366038 ETH, što je jednako naknadi na Etherscanu.

**Napomena:**
U Etherscanu se vidi da je Gas used 204 600, umjesto standardnih 21 000, makar primatelj nije pametni ugovor, što je inače skuplja transakcija.

### 2026-12-06 Prvi ciklus: intervju poslovnog analitičara

- **Tražio sam:** da se AI ponaša kao poslovni analitičar i postavi mi pet pitanja jedno po jedno o korisnicima, onome što dobivaju i onome što se ne smije dogoditi, bez predlaganja novih funkcionalnosti. Prompt:
  ```
  Ponašaj se kao poslovni analitičar za blockchain aplikacije. Gradim aplikaciju za pub kviz ligu: igrači dobivaju bodove za dolaske i plasmane, a bodovima stječu pravo glasa o temi iduće posebne runde. Postavi mi pet pitanja, jedno po jedno, o tome tko su korisnici, što dobivaju i što se ne smije dogoditi. Ne predlaži funkcionalnosti koje nisam spomenuo. Kad završiš, ukratko sažmi što si razumio.
  ```
- **AI je vratio:** pitao me je pitanje po pitanje, prvo tko su korisnici aplikacije i koje su njihove uloge, zatim kako se stječu bodovi, kako se bodovi pretvaraju u pravo glasa, što se nikako ne smije dogoditi i tko određuje pravila glasanja. Jedino otvoreno pitanje koje je na kraju postavio je koliko se bodova troši glasanjem, svi ili točno 5 bodova.
- **Provjerio i ispravio:** provjerio sam sažetak, ali nisam našao nikakvo dodano pravilo, sve je jednako mojim odgovorima
- **Naučio sam:** AI se striktno držao upute da ne nudi nikakve nove funkcionalnosti, samo je predlagao opcije za npr. dodijeljivanje bodova, tko ima kakve ovlasti i slično.

#### Prijedlozi AI-ja koje nisam prihvatio

AI se držao upute i nije predlagao nove funkcionalnosti, ali je u pitanjima nudio alternative. Ove sam odbio:

| Prijedlog (ponuđena opcija)               | Što sam odabrao                        | Razlog odbijanja                                                                                          |
| ----------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Igranje u ekipama                         | Igrači igraju pojedinačno              | Ideja je da je kviz više tip Potjere, gdje svaki igrač igra za sebe                                       |
| Bodovanje svih igrača prema poretku       | Boduju se samo prva tri mjesta (3/2/1) | osvajao bi se preveliki broj bodova po kvizu, a ovako se dodatno motivira igrače da budu što bolji        |
| Jači glas za više bodova (1 bod = 1 glas) | Jedan glas po igraču s dovoljno bodova | Nema razloga ni potrebe da neki glas vrijedi više, glasa se samo o temi kviza, svaki glas vrijedi jednako |

### 2026-12-07 - E2: intervju za specifikaciju

- **Tražio sam:** da AI kao poslovni analitičar postavlja pitanja jedno po jedno prema tablicama odluka iz Vježbe 3 i na kraju popuni SPEC.md
- **AI je vratio:** postavio je 12 pitanja, u SPEC-u je napisao korisnike i uloge, funkcije, odluke o tokenu i modulu, matricu ovlasti, te 40 kriterija, otvorena pitanja smo sva riješili (bilo ih je 7)
- **Provjerio i ispravio:** AI je dodao bez da sam ja tražio: pravila za neriješen rezultat, provjere nulte adrese, odluku može li vlasnik biti voditelj, da se ne prikazuju nazivi timova na blockchainu, ja sam promijenio da vlasnik može biti voditelj, funkcije za vlasnika štiti OpenZeppelin, pa kad ih pozove netko drugi, poziv pada s greškom OwnableUnauthorizedAccount umjesto s mojom porukom "Samo vlasnik", rezultat se vraća samo kao broj glasova, sučelje će prikazati ostale detalje, sezone smo stavili u Izvan opsega (jedna sezona je jedan ugovor - u protivnom bi imali jako skupu transkaciju da na kraju svake sezone resetiramo bodove svim igračima), approve je zabranjen(nema prebacivanja bodova ni korištenja tuđih), vlasnik ne prima bodove i ne glasa, transferOwnership i renounceOwnership uvijek padaju
- **Naučio sam:** da postoje naslijeđene funkcije iz OpenZeppelina(transfer, transferFrom, approve, renounceOwnership, transferOwnership) koje moramo zatvoriti kako ne bi radile mimo naših pravila, te da su otvorena pitanja bolja od nagađanja

### 2026-12-07 - E2: AI kritičar specifikacije

- **Tražio sam:** strogu recenziju specifikacije u novom razgovoru: kontradikcije, rubni slučajevi, zloupotrebe, neprovjerljivi kriteriji
- **AI je vratio:** otprilike 30 nalaza u 4 skupine i 34 predložena kriterija
- **Provjerio i ispravio:** prihvatio sam ih 10, odbio 7, ostale nisam obrađivao jer su samo tražili nepotrebne testove koji su u SPEC-u već obrađeni
- **Naučio sam:** da vlasnik preko lažnog modula može spaljivati bodove, što nije primjetio čak ni AI koji je pisao SPEC

| Nalaz                                                     | Odluka                      | Obrazloženje                                                                                                                                                            |
| --------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.5 Redoslijed provjera nije definiran                    | prihvaćeno                  | bez toga se ne zna koja poruka ide kada vrijedi više uvjeta                                                                                                             |
| 4.1 Indeks teme od 0 ili od 1                             | prihvaćeno                  | kriterij je bio dvosmislen, nije se znalo kreće li se od 0 ili 1                                                                                                        |
| 4.2 K27 i K29 nisu provjerljivi dok glasanje traje        | prihvaćeno                  | kriterij je tražio provjeru broja glasova dok glasanje traje, a to se ne može jer funkcija rezultat do roka namjerno pada, pa se glasovi provjeravaju nakon isteka roka |
| 1.2 Glasanje se može otvoriti bez postavljenog modula     | prihvaćeno (K41)            | takvo glasanje blokira otvaranje novog do 24 sata (ako ne postavimo modul javlja se greška kada igrači probaju glasati)                                                 |
| 1.3 Glasovi su vidljivi i prije roka                      | prihvaćeno (izmjena teksta) | bilo tko može iz Etherscana prebrojati glasove u svakom trenu                                                                                                           |
| 2.1 Granica roka nije definirana                          | prihvaćeno (izmjena teksta) | test mora znati koji je granični slučaj                                                                                                                                 |
| 2.11 Vlasnik glasa                                        | prihvaćeno (K43)            | kriterij potvrđuje da vlasnik stvarno ne može glasati                                                                                                                   |
| 2.16 renounceOwnership koji poziva netko tko nije vlasnik | prihvaćeno (K39)            | poruka mora biti naša, a ne OwnableUnauthorizedAccount, prepisali smo tu funkciju                                                                                       |
| 2.6 Glas u sljedećem glasanju                             | prihvaćeno (K42)            | kriterij koji provjerava da glas iz prethodnog glasanja ne blokira slijedeće glasanje                                                                                   |
| 4.6 K8 bez očekivanog ishoda                              | prihvaćeno                  | kriterij je govorio da uklonjeni voditelj više ne može dodjeljivati bodove, ali nije pisalo što se dogodi ako pokuša                                                    |
| 1.1 Vlasnik postavlja lažni modul                         | odbijeno (prihvaćen rizik)  | provjera da je modul pravi ugovor je dosta složena, a vlasnik je organizator lige kojem se vjeruje, pa je to prihvaćeni rizik                                           |
| 3.3 Dodjela bodova saveznicima pred kraj                  | odbijeno                    | kosi se s odlukom K30, voditelj mora moći upisati bodove i dok glasanje traje                                                                                           |
| 3.5 Uklonjeni voditelj glasa                              | odbijeno                    | samo vlasnik dodaje/uklanja voditelja, a njemu se vjeruje, moja je odluka da bivši voditelj zadržava bodove i može opet postati običan igrač                            |
| 3.2 Voditelj dijeli bodove svojim adresama                | odbijeno (prihvaćen rizik)  | idemo s pretpostavkom da se voditelju vjeruje                                                                                                                           |
| 1.6 ERC-20 događaji i allowance                           | odbijeno                    | OpenZeppelin već rješava to pitanje                                                                                                                                     |
| 4.5 Razdvajanje kriterija s „ili“                         | odbijeno                    | jedan test već može provjeriti obje grane, razdvajanje bi udvostručilo broj kriterija                                                                                   |
| 3.6 Duljina i duplikati tema                              | odbijeno (izvan opsega)     | za sadržaj teme je odgovoran voditelj                                                                                                                                   |

### 2026-12-07 - E3: sučelje ugovora

- **Tražio sam:** da AI iz SPEC-a napiše dva sučelja, IKvizBodoviToken i IKvizBodoviModul, bez implementacije, s oznakama kriterija iznad svake funkcije, i da me pita umjesto da pretpostavlja
- **AI je vratio:** prije pisanja postavio je 4 pitanja: o događajima, tipovima brojeva, ERC-20/Ownable funkcijama i potpisu jeOtvoreno, zatim je napisao sučelje u kojem token nasljeđuje IERC20Metadata, sam je označio da 3 funkcije nemaju kriterij
- **Provjerio i ispravio:** našli smo 4 rupe u SPEC-u, odgovore sam upisao u SPEC - dodao sam K44 i K45 za funkcije bez kriterija, složio tablicu sljedivosti, te se sučelje kompajliralo u Remixu s 0.8.24 bez grešaka
- **Naučio sam:** da pitanja koja AI postavlja otkrivaju što sam zaboravio odlučiti u specifikaciji, te zašto je nasljeđivanje IERC20Metadata bolje od ponovnog deklariranja svih ERC-20 funkcija (ugovor bi morao pisati dodatnu override kod svake funkcije, ista bi se funkcija nalazila na 2 mjesta)

### 2026-12-08 - E3: ugovor tokena

- **Tražio sam:** ugovor KvizBodovi koji implementira sučelje, na OpenZeppelin ERC20 i Ownable, s porukama iz SPEC-a
- **AI je vratio:** ugovor koji sam nije mogao kompajlirati, 2 pitanja: spali s iznosom 0 i imena podataka u modelu
- **Provjerio i ispravio:** kompajlirao sam u Remixu s 0.8.24 bez grešaka, odgovore na pitanja upisao u SPEC, te pročitao ugovor redak po redak
- **Naučio sam:** da se uloga u Remixu mijenja računom, a ugovor sam po sebi zna tko ga zove po adresi pozivatelja, za testiranje sam morao mijenjati račune pozivatelja da vidim i testove koji padaju

### 2026-12-08 - E3: provjera tokena u Remix VM-u

| Kriterij | Što sam kliknuo                                                                                   | Očekivano                                     | Dobiveno (poruka iz konzole)                                             |
| -------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------ |
| K10      | račun 1 dodao račun 2 za voditelja, račun 2 pozvao dodijeliBodove(račun 3, 4), balanceOf(račun 3) | saldo 4, ukupna količina 4                    | saldo 4, ukupna količina 4                                               |
| K12      | račun 3 pozvao dodijeliBodove(račun 4, 1)                                                         | Pada: "Samo voditelj"                         | Reason provided by the contract: "Samo voditelj".                        |
| K15      | račun 3 pozvao transfer(račun 4, 1)                                                               | Pada: "Tokeni nisu prenosivi", saldo ostaje 4 | Reason provided by the contract: "Tokeni nisu prenosivi". Saldo ostao 4. |

![K10](slike/e3_k10.png)
![K12](slike/e3_k12.png)
![K15](slike/e3_k15.png)

### 2026-12-08 - E4: testovi tokena i mutacijska provjera

- **Tražio sam:** da AI iz SPEC-a i ugovora KvizBodovi napiše Hardhat 3 testove (JavaScript, ESM, ethers v6) za kriterije tokena K1–K20, K36, K37, K39 i K44, jedan test po kriteriju, s oznakom kriterija u nazivu
- **AI je vratio:** 24 testa u test/KvizBodovi.test.js, npx hardhat test je prošao (24 passing)
- **Provjerio i ispravio:** svi testovi su prošli iz prve, te sam napravio provjeru: u funkciji dodijeliBodove zakomentirao sam require(voditelji[msg.sender], "Samo voditelj"). Pala su 2 testa, K8 i K12, s porukom "Expected transaction to be reverted with reason 'Samo voditelj', but it didn't revert". Kad sam vratio redak, opet je prošlo svih 24 testa.
- **Naučio sam:** da sam prolazak svih testova ne znači autoamtski da sve radi dobro, tek nakon što sam namjerno pokvario kod i opet testirao, potvrdilo se da testovi hvataju greške ispravno

### 2026-12-08 - E4: greška AI-ja 1 — krivi alat, kod nije provjeren

- **Tražio sam:** sučelje, ugovor tokena i modul glasanja u Solidityju
- **AI je vratio:** kod uz napomenu da ga nije mogao kompajlirati, i svaki put prijedlog da ga provjerim s "forge build", iako projekt koristi Hardhat
- **Provjerio i ispravio:** sve sam sam kompajlirao (Remix s 0.8.24, zatim npx hardhat build) i tek onda koristio
- **Naučio sam:** da AI često pretpostavlja koji alat koristim, bez da postavi pitanje i provjeri

### 2026-12-08 — E4: greška AI-ja 2 - poruka "Samo vlasnik"

- **Tražio sam:** (u E2) specifikaciju s točnim porukama grešaka za funkcije vlasnika
- **AI je vratio:** poruku "Samo vlasnik" za dodajVoditelja, ukloniVoditelja i postaviModulGlasanja
- **Provjerio i ispravio:** ugovor koristi OpenZeppelin Ownable i onlyOwner, koji pada s greškom OwnableUnauthorizedAccount, a ne s našom porukom. Ispravio sam SPEC, a testovi K3, K9 i K19 sada koriste revertedWithCustomError i prolaze. Da to nisam ispravio, ta tri testa bi pala.
- **Naučio sam:** da onlyOwner prvo provjeri pozivatelja prije nego se izvrši moja funkcija i odmah padne s greškom, tako da je moja poruka beskorisna u ovom slučaju, što je AI previdio

### 2026-12-08 — E4: greška AI-ja 3 - pretpostavka umjesto pitanja

- **Tražio sam:** sučelje uz izričitu uputu "ako nešto nije u specifikaciji, nemoj pretpostavljati, nego mi postavi pitanje"
- **AI je vratio:** sučelje s licencom MIT koju je sam odabrao, tek nakon toga je napomenuo da licenca nije u specifikaciji
- **Provjerio i ispravio:** licenca MIT je za ovaj projekt u redu pa sam je zadržao
- **Naučio sam:** da se AI ne drži uvijek upute, pa svaki rezultat treba pročitati, a ne samo pokrenuti

### 2026-12-09 — E5: scenariji u sučelju

![Dodjela bodova](slike/e5-dodjela.png)
![Odbijena transakcija](slike/e5-odbijeno.png)
![Rezultat glasanja](slike/e5-rezultat.png)
