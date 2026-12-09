# Pravila projekta

## Projekt

- Naziv: Pub kviz liga
- Zajednica: igrači pub kviz lige (liga u kafiću Faust)
- Opis: igrači skupljaju bodove za dolaske i plasman te glasaju o temi iduće posebne runde.

## Stack (koristi točno ove verzije)

- Frontend: Vue 3 (script setup), Pinia, Vite, u mapi sucelje/
- Pametni ugovori (od T4): Solidity ^0.8.24, OpenZeppelin Contracts 5.x,
  Hardhat 3 (ESM, JavaScript), testovi: Mocha + ethers v6
- Mreža: Sepolia (chainId 11155111)

## Pravila rada

- Prije pisanja koda predloži kratak plan i pričekaj potvrdu.
- Mijenjaj samo datoteke potrebne za zadatak.
- Ne dodaj nove biblioteke bez pitanja.
- Svaka nova funkcija ugovora mora imati test, uključujući neuspješan slučaj.
- Za slanje ETH-a koristi call s provjerom, nikad transfer.
- Poruke u require piši bez dijakritike.
- Nikad ne traži, ne ispisuj i ne spremaj privatne ključeve.
- Na kraju ukratko objasni što si promijenio i zašto.

## Greške koje je AI već radio u ovom projektu

- Predlagao je forge build (Foundry), projekt koristi Hardhat: npx hardhat build i npx hardhat test. Kod uvijek treba stvarno kompajlirati prije predaje.
- Za funkcije vlasnika pisao je poruku "Samo vlasnik" iako one koriste onlyOwner iz OpenZeppelina i padaju s OwnableUnauthorizedAccount, pa se vlastita poruka ne piše.
- Sam je odabrao licencu iako uputa kaže da pita, ako nešto nije u docs/SPEC.md, treba pitati, a ne pretpostavljati.
- Bez primjera piše testove u stilu Hardhata 2 (require, loadFixture)
