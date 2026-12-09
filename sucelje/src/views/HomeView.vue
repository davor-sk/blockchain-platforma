<script setup>
import { ref, computed } from "vue";
import { isAddress } from "ethers";
import { useWalletStore } from "@/stores/wallet";

const wallet = useWalletStore();

// --- stanje ---
const jeVoditelj = ref(false);
const saldo = ref(null);
const greska = ref("");
const uspjeh = ref("");
const zauzeto = ref(false);

const igrac = ref("");
const iznos = ref(1);

const temeUnos = ref("");
const trajanje = ref(10);

const brojGlasanja = ref(0n);
const otvoreno = ref(false);
const glasanje = ref(null); // { teme: string[], pocetak: bigint, kraj: bigint }
const rezultatTekst = ref("");

const spojen = computed(() => !!wallet.adresa);

// --- pomoćne funkcije ---
function porukaGreske(e) {
  return e?.reason || e?.shortMessage || e?.message || String(e);
}

function ocisti() {
  greska.value = "";
  uspjeh.value = "";
}

function formatDatum(sekunde) {
  return new Date(Number(sekunde) * 1000).toLocaleString("hr-HR");
}

// Šalje transakciju, čeka potvrdu, prikazuje hash i osvježava saldo.
async function posaljiTx(posalji) {
  ocisti();
  zauzeto.value = true;
  try {
    const tx = await posalji();
    await tx.wait();
    uspjeh.value = `Transakcija uspješna. Hash: ${tx.hash}`;
    await osvjeziSaldo();
    return true;
  } catch (e) {
    greska.value = porukaGreske(e);
    return false;
  } finally {
    zauzeto.value = false;
  }
}

// --- spajanje i učitavanje ---
async function spojiMetaMask() {
  ocisti();
  zauzeto.value = true;
  try {
    await wallet.spoji();
    if (!wallet.adresa) return;
    await Promise.all([ucitajUlogu(), osvjeziSaldo(), ucitajGlasanje()]);
  } catch (e) {
    greska.value = porukaGreske(e);
  } finally {
    zauzeto.value = false;
  }
}

async function ucitajUlogu() {
  try {
    jeVoditelj.value = await wallet.token().jeVoditelj(wallet.adresa);
  } catch (e) {
    greska.value = porukaGreske(e);
  }
}

async function osvjeziSaldo() {
  if (!wallet.adresa) return;
  try {
    const iznosBodova = await wallet.token().balanceOf(wallet.adresa);
    saldo.value = iznosBodova.toString();
  } catch (e) {
    greska.value = porukaGreske(e);
  }
}

async function ucitajGlasanje() {
  try {
    const broj = await wallet.modul().brojGlasanja();
    brojGlasanja.value = broj;
    if (broj === 0n) {
      glasanje.value = null;
      otvoreno.value = false;
      return;
    }
    otvoreno.value = await wallet.modul().jeOtvoreno();
    const [teme, pocetak, kraj] = await wallet.modul().podaciGlasanja(broj);
    glasanje.value = { teme: [...teme], pocetak, kraj };
  } catch (e) {
    greska.value = porukaGreske(e);
  }
}

// --- akcije ---
async function dodijeli() {
  ocisti();
  const adresaIgraca = igrac.value.trim();
  const n = Number(iznos.value);
  if (!isAddress(adresaIgraca)) {
    greska.value = "Neispravna adresa igrača.";
    return;
  }
  if (!Number.isInteger(n) || n < 1 || n > 4) {
    greska.value = "Iznos mora biti cijeli broj od 1 do 4.";
    return;
  }
  await posaljiTx(() => wallet.token().dodijeliBodove(adresaIgraca, BigInt(n)));
}

async function otvori() {
  ocisti();
  const teme = temeUnos.value.split(",").map((t) => t.trim());
  if (teme.some((t) => t === "")) {
    greska.value =
      "Upiši teme odvojene zarezom; nijedna tema ne smije biti prazna.";
    return;
  }
  const kljucevi = teme.map((t) => t.toLowerCase());
  const ponovljene = kljucevi.filter((t, i) => kljucevi.indexOf(t) !== i);
  if (ponovljene.length > 0) {
    greska.value = `Teme se ponavljaju: ${[...new Set(ponovljene)].join(", ")}`;
    return;
  }
  const minute = Number(trajanje.value);
  if (!Number.isInteger(minute) || minute < 1) {
    greska.value = "Trajanje mora biti cijeli broj minuta veći od 0.";
    return;
  }
  const ok = await posaljiTx(() =>
    wallet.modul().otvoriGlasanje(teme, BigInt(minute)),
  );
  if (ok) {
    temeUnos.value = "";
    rezultatTekst.value = "";
    await ucitajGlasanje();
  }
}

async function glasaj(indeks) {
  const ok = await posaljiTx(() => wallet.modul().glasaj(BigInt(indeks)));
  if (ok) await ucitajGlasanje();
}

async function prikaziRezultat() {
  ocisti();
  rezultatTekst.value = "";
  zauzeto.value = true;
  try {
    await ucitajGlasanje();
    if (!glasanje.value) {
      if (!greska.value) greska.value = "Još nema nijednog glasanja.";
      return;
    }
    const glasovi = [...(await wallet.modul().rezultat(brojGlasanja.value))];
    const najvise = glasovi.reduce((max, g) => (g > max ? g : max), 0n);

    if (najvise === 0n) {
      rezultatTekst.value = "Nitko nije glasao";
      return;
    }
    const vodece = glasovi
      .map((g, i) => (g === najvise ? glasanje.value.teme[i] : null))
      .filter((t) => t !== null);

    rezultatTekst.value =
      vodece.length > 1
        ? `Nerijeseno: ${vodece.join(", ")}`
        : `Pobjednik: ${vodece[0]}`;
  } catch (e) {
    greska.value = porukaGreske(e);
  } finally {
    zauzeto.value = false;
  }
}
</script>

<template>
  <main class="stranica">
    <h1>Pub kviz liga</h1>

    <!-- poruke -->
    <div v-if="wallet.greska" class="poruka greska">{{ wallet.greska }}</div>
    <div v-if="greska" class="poruka greska">{{ greska }}</div>
    <div v-if="uspjeh" class="poruka uspjeh">{{ uspjeh }}</div>

    <!-- 1. spajanje -->
    <section class="kartica">
      <button :disabled="zauzeto" @click="spojiMetaMask">Spoji MetaMask</button>
      <div v-if="spojen" class="info">
        <p>
          <strong>Adresa:</strong> <code>{{ wallet.adresa }}</code>
        </p>
        <p><strong>Voditelj:</strong> {{ jeVoditelj ? "da" : "ne" }}</p>
      </div>
    </section>

    <template v-if="spojen">
      <!-- 2. saldo -->
      <section class="kartica">
        <h2>Moj saldo</h2>
        <p class="saldo">{{ saldo ?? "…" }}</p>
        <button :disabled="zauzeto" @click="osvjeziSaldo">Osvježi</button>
      </section>

      <!-- 3. dodjela bodova -->
      <section class="kartica">
        <h2>Dodijeli bodove</h2>
        <form @submit.prevent="dodijeli">
          <label>
            Adresa igrača
            <input v-model="igrac" type="text" placeholder="0x…" />
          </label>
          <label>
            Iznos (1–4)
            <input
              v-model.number="iznos"
              type="number"
              min="1"
              max="4"
              step="1"
            />
          </label>
          <button type="submit" :disabled="zauzeto">Dodijeli</button>
        </form>
      </section>

      <!-- 4. otvaranje glasanja -->
      <section class="kartica">
        <h2>Otvori glasanje</h2>
        <form @submit.prevent="otvori">
          <label>
            Teme (odvojene zarezom)
            <input
              v-model="temeUnos"
              type="text"
              placeholder="Povijest, Sport, Film"
            />
          </label>
          <label>
            Trajanje (minute)
            <input v-model.number="trajanje" type="number" min="1" step="1" />
          </label>
          <button type="submit" :disabled="zauzeto">Otvori glasanje</button>
        </form>
      </section>

      <!-- 5. i 6. trenutno glasanje i rezultat -->
      <section class="kartica">
        <h2>Trenutno glasanje</h2>
        <button :disabled="zauzeto" @click="ucitajGlasanje">Osvježi</button>

        <p v-if="!glasanje">Još nema nijednog glasanja.</p>
        <div v-else>
          <p>
            <strong>Glasanje br.</strong> {{ brojGlasanja.toString() }} —
            <span :class="otvoreno ? 'otvoreno' : 'zatvoreno'">
              {{ otvoreno ? "otvoreno" : "zatvoreno" }}
            </span>
          </p>
          <p><strong>Početak:</strong> {{ formatDatum(glasanje.pocetak) }}</p>
          <p><strong>Kraj:</strong> {{ formatDatum(glasanje.kraj) }}</p>

          <ul class="teme">
            <li v-for="(tema, i) in glasanje.teme" :key="i">
              <span>{{ tema }}</span>
              <button :disabled="zauzeto" @click="glasaj(i)">Glasaj</button>
            </li>
          </ul>
        </div>

        <button :disabled="zauzeto" @click="prikaziRezultat">Rezultat</button>
        <p v-if="rezultatTekst" class="rezultat">{{ rezultatTekst }}</p>
      </section>
    </template>
  </main>
</template>

<style scoped>
.stranica {
  max-width: 640px;
  margin: 2rem auto;
  padding: 0 1rem;
  font-family: system-ui, sans-serif;
}
.kartica {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
}
h2 {
  margin-top: 0;
  font-size: 1.15rem;
}
form {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
label {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  font-size: 0.9rem;
}
input {
  padding: 0.4rem;
  border: 1px solid #bbb;
  border-radius: 4px;
}
button {
  padding: 0.4rem 0.9rem;
  border: 1px solid #555;
  border-radius: 4px;
  background: #f4f4f4;
  cursor: pointer;
  align-self: flex-start;
}
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
code {
  word-break: break-all;
}
.poruka {
  padding: 0.75rem;
  border-radius: 6px;
  margin-bottom: 1rem;
  word-break: break-all;
}
.greska {
  background: #fde8e8;
  border: 1px solid #d33;
  color: #8b0000;
}
.uspjeh {
  background: #e6f6e6;
  border: 1px solid #2a8a2a;
  color: #1d5e1d;
}
.saldo {
  font-size: 1.5rem;
  font-weight: bold;
}
.teme {
  list-style: none;
  padding: 0;
}
.teme li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.3rem 0;
  border-bottom: 1px solid #eee;
}
.otvoreno {
  color: #2a8a2a;
}
.zatvoreno {
  color: #8b0000;
}
.rezultat {
  font-weight: bold;
  margin-top: 0.75rem;
}
</style>
