# AI dnevnik

## Projekt

- **Niša:** Aplikacija za pub kviz ligu: igrači dobivaju bodove za dolaske i plasmane, a bodovima stječu pravo glasa o temi iduće posebne runde
- **Modul:** glasanje

## E1 — Prva transakcija (2026-12-06)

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
