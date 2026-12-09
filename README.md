# Pub kviz liga

Autor: Davor Škiljić

JMBAG: 0067439269

Oblik: Online

Aplikacija za pub kviz ligu: igrači dobivaju bodove za dolaske i plasmane, a bodovima stječu pravo glasa o temi iduće posebne runde

## Okolina

```
$ node -v
v22.14.0
$ git --version
git version 2.52.0.windows.1
```

## Što aplikacija radi

Radi se o aplikaciji za pub kviz ligu, koriste ju vlasnik, voditelji i igrači. Svaki igrač igra za sebe i skuplja bodove, 1 bod po dolasku i prva tri mjesta donose bodove (3-2-1). Kada igrač skupi minimalno 5 bodova, može glasati za temu posebne runde idućeg kviza, te mu se u slučaju glasanja njegov saldo smanjuje za 5 bodova. U ponudi su od 2 do 5 tema za glasanje, te se u slučaju neriješenog ishoda ponavlja glasovanje za one teme koje su imale jednak broj bodova. Nema prenošenja bodova, niti korištenja tuđih bodova, te osvojeni bodovi vrijede samo kroz jednu sezonu lige.

## Struktura projekta

- `contracts/` – pametni ugovori (sučelja, token KvizBodovi, modul glasanja KvizBodoviModul)
- `test/` – Hardhat testovi (45 testova, po jedan za svaki kriterij K1–K45)
- `docs/` – specifikacija (SPEC.md) i dnevnik rada s AI-jem (DNEVNIK.md), te slike sa screenshotovima određenih koraka
- `sucelje/` – Vue sučelje

## Pokretanje testova

```
npm install
npx hardhat test
```

## Pokretanje sučelja

```
cd sucelje
npm install
npm run dev
```

Potreban je preglednik s MetaMaskom spojenim na mrežu Sepolia.
Napomena: računi su MetaMask pametni računi, pa se pozivi ugovora prikazuju kao interne transakcije: na Etherscanu kartica "Internal Transactions" (uključiti "Advanced View"), na Blockscoutu kartica "Internal txns".

## Ugovori na Sepoliji

- Token KvizBodovi: `0x970C9A9533BB0FaE7D12Cb63abeF906c47d204A3` ([Etherscan](https://sepolia.etherscan.io/address/0x970C9A9533BB0FaE7D12Cb63abeF906c47d204A3))
- Modul glasanja KvizBodoviModul: `0x6b47513dCFe229d2FAeA7CC858814D31F2481d83` ([Etherscan](https://sepolia.etherscan.io/address/0x6b47513dCFe229d2FAeA7CC858814D31F2481d83))
- Vlasnik ugovora: `0x3B89751468deCA3e30F2d72d520039ADd8Fa823B`

## Refleksija

Ovo je bilo jako korisno iskustvo jer sam naučio važnost dobrih promptova, te opciju da AI koristim i kao kritičara za generirane ideje. Naučio sam i koliko je bitno napraviti dobru specifikaciju prije kreiranja koda, koja nam uštedi jako puno vremena i truda. AI mi je pomogao sa usmjeravanjem u pravom smjeru po pitanju razvoja aplikacije, te s generiranjem koda, a najviše je griješio u slučajevima kada nije postavljao pitanja nego generirao odgovore na temelju svojih pretpostavki. Najteže mi je definitivno bilo donositi odluke za sppecifikaciju tijekom razgovora s AI-jem, iz razloga što nisam bio siguran kakve te odluke mogu imati implikacije na cjelokupni projekt, te dio s naslijeđenim funkcijama iz OpenZeppelina - nisam znao da ugovor ima dodatne funkcije koje treba zatvoriti, inače bi imale neočekivani utjecaj na moj projekt (transfer i transferfrom bi omogućili prijenos bodova, makar to mora biti onemogućeno). Sljedeći put bih prvo složio cjelokupnu strukturu repozitorija, jer se teško snaći kada se broj datoteka prilično poveća, te bih AI-ju davao još više konteksta u početnim promptovima kako bi izbjegli da on sam donosi pretpostavke i da cjelokupni proces bude što jednostavniji.
