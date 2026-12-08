import { expect } from "chai";
import { network } from "hardhat";
const { ethers, networkHelpers } = await network.connect();

const MINUTA = 60;

describe("KvizBodoviModul (Glasanje)", function () {
  let token;
  let modul;
  let vlasnik;
  let voditelj;
  let stranac; // nije voditelj, nema bodova
  let igrac7; // 7 bodova
  let igrac4; // 4 boda
  let igrac3; // 3 boda
  let igraci10; // 6 igrača s po 10 bodova

  // dodijeliBodove prima 1–4 po pozivu, pa veće iznose dijelimo na više poziva
  async function dodijeli(igrac, ukupno) {
    let ostalo = ukupno;
    while (ostalo > 0) {
      const iznos = Math.min(4, ostalo);
      await token.connect(voditelj).dodijeliBodove(igrac.address, iznos);
      ostalo -= iznos;
    }
  }

  async function otvori(teme = ["A", "B", "C"], trajanjeMinuta = 60) {
    await modul.connect(voditelj).otvoriGlasanje(teme, trajanjeMinuta);
  }

  beforeEach(async function () {
    const signers = await ethers.getSigners();
    [vlasnik, voditelj, stranac, igrac7, igrac4, igrac3] = signers;
    igraci10 = signers.slice(6, 12);

    token = await ethers.deployContract("KvizBodovi");
    modul = await ethers.deployContract("KvizBodoviModul", [await token.getAddress()]);
    await token.postaviModulGlasanja(await modul.getAddress());
    await token.dodajVoditelja(voditelj.address);

    await dodijeli(igrac7, 7);
    await dodijeli(igrac4, 4);
    await dodijeli(igrac3, 3);
    for (const igrac of igraci10) {
      await dodijeli(igrac, 10);
    }
  });

  // -------------------------------------------------------------------
  // Otvaranje glasanja
  // -------------------------------------------------------------------

  it("K21: voditelj otvara glasanje s 3 teme i 60 minuta", async function () {
    expect(await modul.brojGlasanja()).to.equal(0n);

    await otvori(["A", "B", "C"], 60);

    expect(await modul.brojGlasanja()).to.equal(1n);
    const [teme, pocetak, kraj] = await modul.podaciGlasanja(1);
    expect(Array.from(teme)).to.deep.equal(["A", "B", "C"]);
    expect(kraj - pocetak).to.equal(BigInt(60 * MINUTA));
    expect(await modul.jeOtvoreno()).to.equal(true);
  });

  it("K22: 1 ili 6 tema pada s 'Potrebno od 2 do 5 tema'", async function () {
    await expect(
      modul.connect(voditelj).otvoriGlasanje(["A"], 60)
    ).to.be.revertedWith("Potrebno od 2 do 5 tema");
    await expect(
      modul.connect(voditelj).otvoriGlasanje(["A", "B", "C", "D", "E", "F"], 60)
    ).to.be.revertedWith("Potrebno od 2 do 5 tema");
    expect(await modul.brojGlasanja()).to.equal(0n);
  });

  it("K23: trajanje 0 ili 1441 minuta pada", async function () {
    await expect(
      modul.connect(voditelj).otvoriGlasanje(["A", "B"], 0)
    ).to.be.revertedWith("Trajanje mora biti od 1 do 1440 minuta");
    await expect(
      modul.connect(voditelj).otvoriGlasanje(["A", "B"], 1441)
    ).to.be.revertedWith("Trajanje mora biti od 1 do 1440 minuta");
    expect(await modul.brojGlasanja()).to.equal(0n);
  });

  it("K24: novo glasanje dok je jedno otvoreno pada", async function () {
    await otvori();
    await expect(
      modul.connect(voditelj).otvoriGlasanje(["X", "Y"], 30)
    ).to.be.revertedWith("Glasanje je vec otvoreno");
    expect(await modul.brojGlasanja()).to.equal(1n);
  });

  it("K25: pozivatelj koji nije voditelj ne može otvoriti glasanje", async function () {
    await expect(
      modul.connect(stranac).otvoriGlasanje(["A", "B"], 60)
    ).to.be.revertedWith("Samo voditelj");
    // vlasnik koji se nije dodao za voditelja
    await expect(
      modul.connect(vlasnik).otvoriGlasanje(["A", "B"], 60)
    ).to.be.revertedWith("Samo voditelj");
  });

  it("K26: nakon isteka roka voditelj otvara novo glasanje", async function () {
    await otvori(["A", "B"], 1);
    await networkHelpers.time.increase(1 * MINUTA);
    expect(await modul.jeOtvoreno()).to.equal(false);

    await otvori(["C", "D"], 60);

    expect(await modul.brojGlasanja()).to.equal(2n);
    expect(await modul.jeOtvoreno()).to.equal(true);
  });

  // -------------------------------------------------------------------
  // Glasanje
  // -------------------------------------------------------------------

  it("K27: igrač sa 7 bodova glasa za temu 1", async function () {
    await otvori(["A", "B", "C"], 60);
    const ukupnoPrije = await token.totalSupply();

    await modul.connect(igrac7).glasaj(1);

    expect(await token.balanceOf(igrac7.address)).to.equal(2n);
    expect(await token.totalSupply()).to.equal(ukupnoPrije - 5n);
    expect(await modul.jeGlasao(1, igrac7.address)).to.equal(true);

    await networkHelpers.time.increase(60 * MINUTA);
    const rez = await modul.rezultat(1);
    expect(rez[1]).to.equal(1n);
    expect(Array.from(rez)).to.deep.equal([0n, 1n, 0n]);
  });

  it("K28: igrač s 4 boda ne može glasati", async function () {
    await otvori();
    await expect(modul.connect(igrac4).glasaj(0)).to.be.revertedWith("Nedovoljno bodova");
    expect(await token.balanceOf(igrac4.address)).to.equal(4n);
  });

  it("K29: drugi glas istog igrača pada, vrijedi samo prvi", async function () {
    const igrac = igraci10[0];
    await otvori(["A", "B", "C"], 60);
    await modul.connect(igrac).glasaj(0);
    expect(await token.balanceOf(igrac.address)).to.equal(5n);

    await expect(modul.connect(igrac).glasaj(0)).to.be.revertedWith("Vec ste glasali");
    await expect(modul.connect(igrac).glasaj(1)).to.be.revertedWith("Vec ste glasali");
    expect(await token.balanceOf(igrac.address)).to.equal(5n);

    await networkHelpers.time.increase(60 * MINUTA);
    expect(Array.from(await modul.rezultat(1))).to.deep.equal([1n, 0n, 0n]);
  });

  it("K30: bodovi dodijeljeni usred glasanja omogućuju glas", async function () {
    await otvori(["A", "B", "C"], 60);
    await token.connect(voditelj).dodijeliBodove(igrac3.address, 2);

    await modul.connect(igrac3).glasaj(2);

    expect(await modul.jeGlasao(1, igrac3.address)).to.equal(true);
    expect(await token.balanceOf(igrac3.address)).to.equal(0n);
    await networkHelpers.time.increase(60 * MINUTA);
    expect(Array.from(await modul.rezultat(1))).to.deep.equal([0n, 0n, 1n]);
  });

  it("K31: voditelj ne glasa", async function () {
    await otvori();
    await expect(modul.connect(voditelj).glasaj(0)).to.be.revertedWith("Voditelj ne glasa");
  });

  it("K32: glas za nepostojeću temu (indeks 3 od 3 teme) pada", async function () {
    await otvori(["A", "B", "C"], 60);
    await expect(modul.connect(igraci10[0]).glasaj(3)).to.be.revertedWith("Nepostojeca tema");
    expect(await token.balanceOf(igraci10[0].address)).to.equal(10n);
  });

  it("K33: glas bez otvorenog glasanja ili nakon isteka roka pada", async function () {
    const igrac = igraci10[0];
    // nijedno glasanje nije otvoreno
    await expect(modul.connect(igrac).glasaj(0)).to.be.revertedWith("Nema otvorenog glasanja");

    // rok zadnjeg glasanja je istekao
    await otvori(["A", "B"], 1);
    await networkHelpers.time.increase(1 * MINUTA);
    await expect(modul.connect(igrac).glasaj(0)).to.be.revertedWith("Nema otvorenog glasanja");
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
  });

  // -------------------------------------------------------------------
  // Rezultat
  // -------------------------------------------------------------------

  it("K34: rezultat dok glasanje traje pada", async function () {
    await otvori(["A", "B", "C"], 60);
    await expect(modul.connect(stranac).rezultat(1)).to.be.revertedWith("Glasanje jos traje");
  });

  it("K35: nakon roka rezultat vraća 4, 2 i 0", async function () {
    await otvori(["A", "B", "C"], 60);
    for (const igrac of igraci10.slice(0, 4)) {
      await modul.connect(igrac).glasaj(0);
    }
    for (const igrac of igraci10.slice(4, 6)) {
      await modul.connect(igrac).glasaj(1);
    }

    await networkHelpers.time.increase(60 * MINUTA);

    expect(Array.from(await modul.connect(stranac).rezultat(1))).to.deep.equal([4n, 2n, 0n]);
  });

  it("K38: rezultat nepostojećeg glasanja br. 9 pada", async function () {
    await expect(modul.rezultat(9)).to.be.revertedWith("Glasanje ne postoji");
  });

  // -------------------------------------------------------------------
  // Teme, modul, ponovno glasanje, vlasnik, objava
  // -------------------------------------------------------------------

  it("K40: prazna tema pada", async function () {
    await expect(
      modul.connect(voditelj).otvoriGlasanje(["A", "", "C"], 60)
    ).to.be.revertedWith("Tema ne smije biti prazna");
    expect(await modul.brojGlasanja()).to.equal(0n);
  });

  it("K41: modul koji nije postavljen u tokenu ne otvara glasanje", async function () {
    const noviModul = await ethers.deployContract("KvizBodoviModul", [await token.getAddress()]);
    expect(await token.modulGlasanja()).to.not.equal(await noviModul.getAddress());

    await expect(
      noviModul.connect(voditelj).otvoriGlasanje(["A", "B"], 60)
    ).to.be.revertedWith("Modul nije postavljen");
    expect(await noviModul.brojGlasanja()).to.equal(0n);
  });

  it("K42: igrač koji je glasao u glasanju 1 glasa i u glasanju 2", async function () {
    const igrac = igraci10[0];
    await otvori(["A", "B"], 60);
    await modul.connect(igrac).glasaj(0);
    expect(await token.balanceOf(igrac.address)).to.equal(5n);

    await networkHelpers.time.increase(60 * MINUTA);
    await otvori(["C", "D"], 60);

    await modul.connect(igrac).glasaj(1);

    expect(await token.balanceOf(igrac.address)).to.equal(0n);
    expect(await modul.jeGlasao(2, igrac.address)).to.equal(true);
    expect(await modul.jeGlasao(1, igrac.address)).to.equal(true);
  });

  it("K43: vlasnik koji nije voditelj ne može glasati", async function () {
    await otvori();
    expect(await token.jeVoditelj(vlasnik.address)).to.equal(false);
    await expect(modul.connect(vlasnik).glasaj(0)).to.be.revertedWith("Nedovoljno bodova");
  });

  it("K45: objava modula s adresom tokena i s nultom adresom", async function () {
    const adresaTokena = await token.getAddress();
    const m = await ethers.deployContract("KvizBodoviModul", [adresaTokena]);
    expect(await m.token()).to.equal(adresaTokena);

    const Modul = await ethers.getContractFactory("KvizBodoviModul");
    await expect(Modul.deploy(ethers.ZeroAddress)).to.be.revertedWith("Neispravna adresa");
  });
});
