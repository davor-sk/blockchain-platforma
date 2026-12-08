import { expect } from "chai";
import { network } from "hardhat";
const { ethers } = await network.connect();

// Testovi kriterija prihvaćanja za token KvizBodovi (docs/SPEC.md):
// K1–K20, K36, K37, K39, K44.
//
// Napomena: transfer, transferFrom, approve, transferOwnership i
// renounceOwnership u ugovoru su deklarirani kao `pure`, pa ih ethers v6
// izvodi kao poziv (eth_call), a ne kao transakciju. Revert i poruka su
// isti, a stanje se ionako ne može promijeniti.

describe("KvizBodovi", function () {
  let token, vlasnik, voditelj, voditelj2, igrac, drugi, modul;

  beforeEach(async function () {
    [vlasnik, voditelj, voditelj2, igrac, drugi, modul] =
      await ethers.getSigners();
    token = await ethers.deployContract("KvizBodovi");
  });

  // -------------------------------------------------------------------
  // Token: osnovno
  // -------------------------------------------------------------------

  describe("Token: osnovno", function () {
    it("K1: nakon objave naziv je KvizBodovi, oznaka KVIZ, 0 decimala i ukupna količina 0", async function () {
      expect(await token.name()).to.equal("KvizBodovi");
      expect(await token.symbol()).to.equal("KVIZ");
      expect(await token.decimals()).to.equal(0n);
      expect(await token.totalSupply()).to.equal(0n);
    });
  });

  // -------------------------------------------------------------------
  // Voditelji
  // -------------------------------------------------------------------

  describe("Voditelji: adresa još nije voditelj", function () {
    it("K2: vlasnik dodaje adresu A i jeVoditelj(A) vraća da", async function () {
      expect(await token.jeVoditelj(drugi.address)).to.equal(false);

      await token.connect(vlasnik).dodajVoditelja(drugi.address);

      expect(await token.jeVoditelj(drugi.address)).to.equal(true);
    });

    it("K3: dodajVoditelja i ukloniVoditelja koje ne poziva vlasnik padaju s OwnableUnauthorizedAccount", async function () {
      await expect(token.connect(drugi).dodajVoditelja(igrac.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(drugi.address);

      await expect(token.connect(drugi).ukloniVoditelja(igrac.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(drugi.address);
    });

    it("K5: vlasnik dodaje sam sebe za voditelja i jeVoditelj(vlasnik) vraća da", async function () {
      expect(await token.jeVoditelj(vlasnik.address)).to.equal(false);

      await token.connect(vlasnik).dodajVoditelja(vlasnik.address);

      expect(await token.jeVoditelj(vlasnik.address)).to.equal(true);
    });

    it("K6: dodajVoditelja s nultom adresom pada s porukom Neispravna adresa", async function () {
      await expect(
        token.connect(vlasnik).dodajVoditelja(ethers.ZeroAddress),
      ).to.be.revertedWith("Neispravna adresa");
    });

    it("K7: ukloniVoditelja za adresu koja nije voditelj pada s porukom Adresa nije voditelj", async function () {
      await expect(
        token.connect(vlasnik).ukloniVoditelja(drugi.address),
      ).to.be.revertedWith("Adresa nije voditelj");
    });
  });

  describe("Voditelji: adresa je već voditelj", function () {
    beforeEach(async function () {
      await token.connect(vlasnik).dodajVoditelja(voditelj.address);
    });

    it("K4: ponovno dodavanje istog voditelja pada s porukom Adresa je vec voditelj", async function () {
      await expect(
        token.connect(vlasnik).dodajVoditelja(voditelj.address),
      ).to.be.revertedWith("Adresa je vec voditelj");
    });

    it("K8: uklonjeni voditelj više nije voditelj i ne može dodjeljivati bodove", async function () {
      await token.connect(vlasnik).ukloniVoditelja(voditelj.address);

      expect(await token.jeVoditelj(voditelj.address)).to.equal(false);
      await expect(
        token.connect(voditelj).dodijeliBodove(igrac.address, 1),
      ).to.be.revertedWith("Samo voditelj");
    });

    it("K9: voditelj ne može dodavati ni uklanjati voditelje, a vlasnik ostaje isti", async function () {
      await expect(token.connect(voditelj).dodajVoditelja(drugi.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(voditelj.address);

      await expect(token.connect(voditelj).ukloniVoditelja(voditelj.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(voditelj.address);

      expect(await token.owner()).to.equal(vlasnik.address);
    });
  });

  // -------------------------------------------------------------------
  // Dodjela bodova
  // -------------------------------------------------------------------

  describe("Dodjela bodova", function () {
    beforeEach(async function () {
      await token.connect(vlasnik).dodajVoditelja(voditelj.address);
      await token.connect(vlasnik).dodajVoditelja(voditelj2.address);
    });

    it("K10: voditelj dodjeljuje igraču 4 boda, igrač ima 4, a ukupna količina poraste za 4", async function () {
      expect(await token.balanceOf(igrac.address)).to.equal(0n);
      const ukupnoPrije = await token.totalSupply();

      await token.connect(voditelj).dodijeliBodove(igrac.address, 4);

      expect(await token.balanceOf(igrac.address)).to.equal(4n);
      expect(await token.totalSupply()).to.equal(ukupnoPrije + 4n);
    });

    it("K11: dodjela iznosa 0 ili 5 pada s porukom Iznos mora biti od 1 do 4", async function () {
      await expect(
        token.connect(voditelj).dodijeliBodove(igrac.address, 0),
      ).to.be.revertedWith("Iznos mora biti od 1 do 4");
      await expect(
        token.connect(voditelj).dodijeliBodove(igrac.address, 5),
      ).to.be.revertedWith("Iznos mora biti od 1 do 4");
    });

    it("K12: igrač ili vlasnik koji nije voditelj ne može dodjeljivati bodove (Samo voditelj)", async function () {
      expect(await token.jeVoditelj(vlasnik.address)).to.equal(false);

      await expect(
        token.connect(igrac).dodijeliBodove(drugi.address, 1),
      ).to.be.revertedWith("Samo voditelj");
      await expect(
        token.connect(vlasnik).dodijeliBodove(drugi.address, 1),
      ).to.be.revertedWith("Samo voditelj");
    });

    it("K13: dodjela drugom voditelju ili sebi pada s porukom Voditelj ne skuplja bodove", async function () {
      await expect(
        token.connect(voditelj).dodijeliBodove(voditelj2.address, 1),
      ).to.be.revertedWith("Voditelj ne skuplja bodove");
      await expect(
        token.connect(voditelj).dodijeliBodove(voditelj.address, 1),
      ).to.be.revertedWith("Voditelj ne skuplja bodove");
    });

    it("K14: dodjela nultoj adresi pada s porukom Neispravna adresa", async function () {
      await expect(
        token.connect(voditelj).dodijeliBodove(ethers.ZeroAddress, 1),
      ).to.be.revertedWith("Neispravna adresa");
    });

    it("K36: dodjela vlasniku koji nije voditelj pada s porukom Vlasnik ne skuplja bodove", async function () {
      expect(await token.jeVoditelj(vlasnik.address)).to.equal(false);

      await expect(
        token.connect(voditelj).dodijeliBodove(vlasnik.address, 1),
      ).to.be.revertedWith("Vlasnik ne skuplja bodove");
    });
  });

  // -------------------------------------------------------------------
  // Prenosivost (igrač ima 10 bodova)
  // -------------------------------------------------------------------

  describe("Prenosivost: igrač ima 10 bodova", function () {
    beforeEach(async function () {
      await token.connect(vlasnik).dodajVoditelja(voditelj.address);
      await token.connect(voditelj).dodijeliBodove(igrac.address, 4);
      await token.connect(voditelj).dodijeliBodove(igrac.address, 4);
      await token.connect(voditelj).dodijeliBodove(igrac.address, 2);
      expect(await token.balanceOf(igrac.address)).to.equal(10n);
    });

    it("K15: transfer pada s porukom Tokeni nisu prenosivi, a saldo ostaje 10", async function () {
      await expect(
        token.connect(igrac).transfer(drugi.address, 1),
      ).to.be.revertedWith("Tokeni nisu prenosivi");
      await expect(
        token.connect(igrac).transfer(drugi.address, 10),
      ).to.be.revertedWith("Tokeni nisu prenosivi");

      expect(await token.balanceOf(igrac.address)).to.equal(10n);
      expect(await token.balanceOf(drugi.address)).to.equal(0n);
    });

    it("K16: transferFrom s igračem kao pošiljateljem pada s porukom Tokeni nisu prenosivi, a saldo ostaje 10", async function () {
      await expect(
        token.connect(drugi).transferFrom(igrac.address, drugi.address, 5),
      ).to.be.revertedWith("Tokeni nisu prenosivi");
      await expect(
        token.connect(igrac).transferFrom(igrac.address, drugi.address, 5),
      ).to.be.revertedWith("Tokeni nisu prenosivi");

      expect(await token.balanceOf(igrac.address)).to.equal(10n);
      expect(await token.balanceOf(drugi.address)).to.equal(0n);
    });

    it("K37: approve pada s porukom Tokeni nisu prenosivi", async function () {
      await expect(
        token.connect(igrac).approve(drugi.address, 5),
      ).to.be.revertedWith("Tokeni nisu prenosivi");
      await expect(
        token.connect(igrac).approve(drugi.address, 0),
      ).to.be.revertedWith("Tokeni nisu prenosivi");
    });

    it("K44: allowance(igrač, bilo koja adresa) vraća 0", async function () {
      expect(await token.allowance(igrac.address, drugi.address)).to.equal(0n);
      expect(await token.allowance(igrac.address, voditelj.address)).to.equal(
        0n,
      );
      expect(await token.allowance(igrac.address, igrac.address)).to.equal(0n);
    });
  });

  // -------------------------------------------------------------------
  // Modul i spaljivanje
  // (za modul se koristi obična adresa `modul`; spec u izvan opsega
  //  navodi da token ne provjerava je li modul stvarno ugovor Glasanje)
  // -------------------------------------------------------------------

  describe("Modul: još nije postavljen", function () {
    it("K17: vlasnik postavlja modul M i modulGlasanja vraća M", async function () {
      expect(await token.modulGlasanja()).to.equal(ethers.ZeroAddress);

      await token.connect(vlasnik).postaviModulGlasanja(modul.address);

      expect(await token.modulGlasanja()).to.equal(modul.address);
    });

    it("K19: postaviModulGlasanja koje ne poziva vlasnik pada s OwnableUnauthorizedAccount", async function () {
      await token.connect(vlasnik).dodajVoditelja(voditelj.address);

      await expect(token.connect(drugi).postaviModulGlasanja(modul.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(drugi.address);
      await expect(token.connect(voditelj).postaviModulGlasanja(modul.address))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
        .withArgs(voditelj.address);

      expect(await token.modulGlasanja()).to.equal(ethers.ZeroAddress);
    });
  });

  describe("Modul: već postavljen", function () {
    beforeEach(async function () {
      await token.connect(vlasnik).dodajVoditelja(voditelj.address);
      await token.connect(voditelj).dodijeliBodove(igrac.address, 4);
      await token.connect(voditelj).dodijeliBodove(igrac.address, 4);
      await token.connect(vlasnik).postaviModulGlasanja(modul.address);
    });

    it("K18: ponovno postavljanje modula pada s porukom Modul je vec postavljen", async function () {
      await expect(
        token.connect(vlasnik).postaviModulGlasanja(drugi.address),
      ).to.be.revertedWith("Modul je vec postavljen");
      await expect(
        token.connect(vlasnik).postaviModulGlasanja(modul.address),
      ).to.be.revertedWith("Modul je vec postavljen");

      expect(await token.modulGlasanja()).to.equal(modul.address);
    });

    it("K20: spali koje ne poziva postavljeni modul (vlasnik, voditelj, igrač) pada s porukom Samo modul glasanja", async function () {
      await expect(
        token.connect(vlasnik).spali(igrac.address, 5),
      ).to.be.revertedWith("Samo modul glasanja");
      await expect(
        token.connect(voditelj).spali(igrac.address, 5),
      ).to.be.revertedWith("Samo modul glasanja");
      await expect(
        token.connect(igrac).spali(igrac.address, 5),
      ).to.be.revertedWith("Samo modul glasanja");
      await expect(
        token.connect(drugi).spali(igrac.address, 5),
      ).to.be.revertedWith("Samo modul glasanja");

      expect(await token.balanceOf(igrac.address)).to.equal(8n);
      expect(await token.totalSupply()).to.equal(8n);
    });
  });

  // -------------------------------------------------------------------
  // Vlasništvo
  // -------------------------------------------------------------------

  describe("Vlasništvo", function () {
    it("K39: transferOwnership i renounceOwnership padaju za vlasnika i bilo koga, a owner ostaje isti", async function () {
      for (const pozivatelj of [vlasnik, drugi]) {
        await expect(
          token.connect(pozivatelj).transferOwnership(drugi.address),
        ).to.be.revertedWith("Promjena vlasnistva nije dozvoljena");
        await expect(
          token.connect(pozivatelj).renounceOwnership(),
        ).to.be.revertedWith("Promjena vlasnistva nije dozvoljena");
      }

      expect(await token.owner()).to.equal(vlasnik.address);
    });
  });
});
