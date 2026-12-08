// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IKvizBodoviToken, IKvizBodoviModul} from "./IKvizBodovi.sol";

/// @title KvizBodoviModul
/// @notice Modul glasanja (Glasanje) za token KvizBodovi.
/// @dev S tokenom komunicira samo preko sučelja IKvizBodoviToken.
///      Ne emitira vlastite događaje (SPEC: Funkcije).
contract KvizBodoviModul is IKvizBodoviModul {
    // ---------------------------------------------------------------------
    // Konstante
    // ---------------------------------------------------------------------

    uint256 private constant CIJENA_GLASA = 5;
    uint256 private constant MIN_TEMA = 2;
    uint256 private constant MAX_TEMA = 5;
    uint256 private constant MIN_TRAJANJE_MINUTA = 1;
    uint256 private constant MAX_TRAJANJE_MINUTA = 1440;

    // ---------------------------------------------------------------------
    // Stanje (SPEC: Model podataka na lancu -> Glasanje)
    // ---------------------------------------------------------------------

    struct Glasanje {
        string[] teme;
        uint256 pocetak;
        uint256 kraj;
        uint256[] glasovi;
    }

    /// Adresa ugovora KvizBodovi.
    address private immutable _token;

    /// Broj zadnjeg otvorenog glasanja (0 ako ga nije bilo).
    uint256 private _brojGlasanja;

    /// redni broj -> glasanje
    mapping(uint256 => Glasanje) private _glasanja;

    /// redni broj glasanja -> adresa -> je li glasala
    mapping(uint256 => mapping(address => bool)) private _glasao;

    // ---------------------------------------------------------------------
    // Modifikatori
    // ---------------------------------------------------------------------

    modifier postojiGlasanje(uint256 redniBroj) {
        require(redniBroj != 0 && redniBroj <= _brojGlasanja, "Glasanje ne postoji");
        _;
    }

    // ---------------------------------------------------------------------
    // Objava ugovora
    // ---------------------------------------------------------------------

    /// Tko: bilo tko (u praksi vlasnik). Bilježi adresu tokena.
    /// Pada: "Neispravna adresa"
    /// SPEC: K45
    constructor(address tokenAdresa) {
        require(tokenAdresa != address(0), "Neispravna adresa");
        _token = tokenAdresa;
    }

    // ---------------------------------------------------------------------
    // Glasanje
    // ---------------------------------------------------------------------

    /// Tko: voditelj (prema tokenu).
    /// Pada redom: "Samo voditelj" | "Modul nije postavljen" | "Potrebno od 2 do 5 tema"
    ///       | "Tema ne smije biti prazna" | "Trajanje mora biti od 1 do 1440 minuta"
    ///       | "Glasanje je vec otvoreno"
    /// SPEC: K21, K22, K23, K24, K25, K26, K40, K41
    function otvoriGlasanje(string[] calldata teme, uint256 trajanjeMinuta) external override {
        IKvizBodoviToken t = IKvizBodoviToken(_token);

        require(t.jeVoditelj(msg.sender), "Samo voditelj");
        require(t.modulGlasanja() == address(this), "Modul nije postavljen");
        require(teme.length >= MIN_TEMA && teme.length <= MAX_TEMA, "Potrebno od 2 do 5 tema");
        for (uint256 i = 0; i < teme.length; i++) {
            require(bytes(teme[i]).length != 0, "Tema ne smije biti prazna");
        }
        require(
            trajanjeMinuta >= MIN_TRAJANJE_MINUTA && trajanjeMinuta <= MAX_TRAJANJE_MINUTA,
            "Trajanje mora biti od 1 do 1440 minuta"
        );
        require(!_jeOtvoreno(), "Glasanje je vec otvoreno");

        uint256 redniBroj = ++_brojGlasanja;
        Glasanje storage g = _glasanja[redniBroj];
        for (uint256 i = 0; i < teme.length; i++) {
            g.teme.push(teme[i]);
        }
        g.pocetak = block.timestamp;
        g.kraj = block.timestamp + trajanjeMinuta * 1 minutes;
        g.glasovi = new uint256[](teme.length);
    }

    /// Tko: igrač s barem 5 bodova, jednom po glasanju. Spaljuje 5 bodova i dodaje glas temi.
    /// Pada redom: "Nema otvorenog glasanja" | "Voditelj ne glasa" | "Vec ste glasali"
    ///       | "Nepostojeca tema" | "Nedovoljno bodova" | "Samo modul glasanja" (iz tokena)
    /// SPEC: K27, K28, K29, K30, K31, K32, K33, K42, K43
    function glasaj(uint256 indeksTeme) external override {
        IKvizBodoviToken t = IKvizBodoviToken(_token);

        require(_jeOtvoreno(), "Nema otvorenog glasanja");
        require(!t.jeVoditelj(msg.sender), "Voditelj ne glasa");

        uint256 redniBroj = _brojGlasanja;
        Glasanje storage g = _glasanja[redniBroj];

        require(!_glasao[redniBroj][msg.sender], "Vec ste glasali");
        require(indeksTeme < g.teme.length, "Nepostojeca tema");
        require(t.balanceOf(msg.sender) >= CIJENA_GLASA, "Nedovoljno bodova");

        _glasao[redniBroj][msg.sender] = true;
        g.glasovi[indeksTeme] += 1;

        // Ako modul nije postavljen u tokenu, token pada s "Samo modul glasanja".
        t.spali(msg.sender, CIJENA_GLASA);
    }

    /// Tko: bilo tko, nakon isteka roka. Broj glasova po temi, redom kojim su teme zadane.
    /// Pada redom: "Glasanje ne postoji" | "Glasanje jos traje"
    /// SPEC: K27, K29, K34, K35, K38
    function rezultat(uint256 redniBroj)
        external
        view
        override
        postojiGlasanje(redniBroj)
        returns (uint256[] memory glasovi)
    {
        Glasanje storage g = _glasanja[redniBroj];
        require(block.timestamp >= g.kraj, "Glasanje jos traje");
        return g.glasovi;
    }

    // ---------------------------------------------------------------------
    // Funkcije za čitanje
    // ---------------------------------------------------------------------

    /// Tko: bilo tko. Adresa ugovora KvizBodovi.
    /// SPEC: K45
    function token() external view override returns (address) {
        return _token;
    }

    /// Tko: bilo tko. Broj zadnjeg otvorenog glasanja (0 ako ga nije bilo).
    /// SPEC: K21, K41
    function brojGlasanja() external view override returns (uint256) {
        return _brojGlasanja;
    }

    /// Tko: bilo tko. Je li trenutno (zadnje) glasanje otvoreno.
    /// SPEC: K26
    function jeOtvoreno() external view override returns (bool) {
        return _jeOtvoreno();
    }

    /// Tko: bilo tko. Teme, početak i kraj glasanja (bez glasova).
    /// Pada: "Glasanje ne postoji"
    /// SPEC: K21
    function podaciGlasanja(uint256 redniBroj)
        external
        view
        override
        postojiGlasanje(redniBroj)
        returns (string[] memory teme, uint256 pocetak, uint256 kraj)
    {
        Glasanje storage g = _glasanja[redniBroj];
        return (g.teme, g.pocetak, g.kraj);
    }

    /// Tko: bilo tko. Je li adresa glasala u zadanom glasanju.
    /// Pada: "Glasanje ne postoji"
    /// SPEC: K27, K42
    function jeGlasao(uint256 redniBroj, address adresa)
        external
        view
        override
        postojiGlasanje(redniBroj)
        returns (bool)
    {
        return _glasao[redniBroj][adresa];
    }

    // ---------------------------------------------------------------------
    // Interno
    // ---------------------------------------------------------------------

    /// Glasanje je otvoreno dok je vrijeme bloka manje od kraja zadnjeg glasanja.
    /// SPEC: K24, K26, K33
    function _jeOtvoreno() private view returns (bool) {
        uint256 redniBroj = _brojGlasanja;
        return redniBroj != 0 && block.timestamp < _glasanja[redniBroj].kraj;
    }
}