// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";

/// @title IKvizBodoviToken
/// @notice Token zajednice KvizBodovi (KVIZ), 0 decimala, neprenosiv. Uloge: vlasnik, voditelji, modul glasanja.
/// @dev Implementacija nasljeđuje OpenZeppelin ERC20 i Ownable.
///
/// Funkcije i događaji naslijeđeni iz IERC20Metadata / IERC20:
///   name()                      bilo tko; vraća "KvizBodovi"                         SPEC: K1
///   symbol()                    bilo tko; vraća "KVIZ"                               SPEC: K1
///   decimals()                  bilo tko; vraća 0                                    SPEC: K1
///   totalSupply()               bilo tko; ukupna količina                            SPEC: K1, K10, K27
///   balanceOf(address)          bilo tko; saldo                                      SPEC: K10, K15, K16, K27, K28, K30, K42
///   allowance(address,address)  bilo tko; uvijek 0                                   SPEC: K44
///   transfer(address,uint256)   bilo tko; uvijek pada "Tokeni nisu prenosivi"        SPEC: K15
///   transferFrom(address,address,uint256)
///                               bilo tko; uvijek pada "Tokeni nisu prenosivi"        SPEC: K16
///   approve(address,uint256)    bilo tko; uvijek pada "Tokeni nisu prenosivi"        SPEC: K37
///   event Transfer(address indexed from, address indexed to, uint256 value)
///   event Approval(address indexed owner, address indexed spender, uint256 value)
///
/// Događaj OwnershipTransferred i greška OwnableUnauthorizedAccount dolaze iz
/// OpenZeppelin Ownable u implementaciji i ovdje se ne deklariraju ponovno.
interface IKvizBodoviToken is IERC20Metadata {
    // ---------------------------------------------------------------------
    // Vlasništvo
    // ---------------------------------------------------------------------

    /// Tko: bilo tko (čitanje). Vraća adresu vlasnika.
    /// SPEC: K9, K39
    function owner() external view returns (address);

    /// Tko: bilo tko. Uvijek pada: "Promjena vlasnistva nije dozvoljena".
    /// SPEC: K39
    function transferOwnership(address novaAdresaVlasnika) external;

    /// Tko: bilo tko. Uvijek pada: "Promjena vlasnistva nije dozvoljena".
    /// SPEC: K39
    function renounceOwnership() external;

    // ---------------------------------------------------------------------
    // Voditelji
    // ---------------------------------------------------------------------

    /// Tko: vlasnik.
    /// Pada: OwnableUnauthorizedAccount | "Neispravna adresa" | "Adresa je vec voditelj"
    /// SPEC: K2, K3, K4, K5, K6, K9
    function dodajVoditelja(address adresa) external;

    /// Tko: vlasnik.
    /// Pada: OwnableUnauthorizedAccount | "Adresa nije voditelj"
    /// SPEC: K3, K7, K8, K9
    function ukloniVoditelja(address adresa) external;

    /// Tko: bilo tko (čitanje). Je li adresa voditelj.
    /// SPEC: K2, K5, K8
    function jeVoditelj(address adresa) external view returns (bool);

    // ---------------------------------------------------------------------
    // Bodovi
    // ---------------------------------------------------------------------

    /// Tko: voditelj. Izdaje igraču 1 do 4 tokena.
    /// Pada: "Samo voditelj" | "Neispravna adresa" | "Voditelj ne skuplja bodove"
    ///       | "Vlasnik ne skuplja bodove" | "Iznos mora biti od 1 do 4"
    /// SPEC: K8, K10, K11, K12, K13, K14, K30, K36
    function dodijeliBodove(address igrac, uint256 iznos) external;

    // ---------------------------------------------------------------------
    // Modul glasanja i spaljivanje
    // ---------------------------------------------------------------------

    /// Tko: vlasnik, samo jednom.
    /// Pada: OwnableUnauthorizedAccount | "Neispravna adresa" | "Modul je vec postavljen"
    /// SPEC: K17, K18, K19
    function postaviModulGlasanja(address modul) external;

    /// Tko: bilo tko (čitanje). Adresa modula glasanja (nulta adresa dok se ne postavi).
    /// SPEC: K17
    function modulGlasanja() external view returns (address);

    /// Tko: modul glasanja. Smanjuje saldo igrača i ukupnu količinu za iznos.
    /// Pada: "Samo modul glasanja" | "Nedovoljno bodova"
    /// SPEC: K20, K27
    function spali(address igrac, uint256 iznos) external;
}

/// @title IKvizBodoviModul
/// @notice Modul glasanja (Glasanje) za token KvizBodovi.
/// @dev Objava ugovora (constructor) se ne može deklarirati u sučelju:
///      Tko: bilo tko (u praksi vlasnik). Ulaz: address token.
///      Pada: "Neispravna adresa" ako je adresa tokena nulta. SPEC: K45
interface IKvizBodoviModul {
    /// Tko: voditelj (prema tokenu). Otvara glasanje s 2 do 5 tema i trajanjem 1 do 1440 minuta.
    /// Pada: "Samo voditelj" | "Modul nije postavljen" | "Potrebno od 2 do 5 tema"
    ///       | "Tema ne smije biti prazna" | "Trajanje mora biti od 1 do 1440 minuta"
    ///       | "Glasanje je vec otvoreno"
    /// SPEC: K21, K22, K23, K24, K25, K26, K40, K41
    function otvoriGlasanje(string[] calldata teme, uint256 trajanjeMinuta) external;

    /// Tko: igrač s barem 5 bodova, jednom po glasanju. Spaljuje 5 bodova i dodaje glas temi.
    /// Pada: "Nema otvorenog glasanja" | "Voditelj ne glasa" | "Vec ste glasali"
    ///       | "Nepostojeca tema" | "Nedovoljno bodova" | "Samo modul glasanja" (iz tokena)
    /// SPEC: K27, K28, K29, K30, K31, K32, K33, K42, K43
    function glasaj(uint256 indeksTeme) external;

    /// Tko: bilo tko, nakon isteka roka. Broj glasova po temi, redom kojim su teme zadane.
    /// Pada: "Glasanje ne postoji" | "Glasanje jos traje"
    /// SPEC: K27, K29, K34, K35, K38
    function rezultat(uint256 redniBroj) external view returns (uint256[] memory glasovi);

    // ---------------------------------------------------------------------
    // Funkcije za čitanje
    // ---------------------------------------------------------------------

    /// Tko: bilo tko. Adresa ugovora KvizBodovi.
    /// SPEC: K45
    function token() external view returns (address);

    /// Tko: bilo tko. Broj zadnjeg otvorenog glasanja (0 ako ga nije bilo).
    /// SPEC: K21, K41
    function brojGlasanja() external view returns (uint256);

    /// Tko: bilo tko. Je li trenutno (zadnje) glasanje otvoreno.
    /// SPEC: K26
    function jeOtvoreno() external view returns (bool);

    /// Tko: bilo tko. Teme, početak i kraj glasanja (bez glasova).
    /// Pada: "Glasanje ne postoji"
    /// SPEC: K21
    function podaciGlasanja(uint256 redniBroj)
        external
        view
        returns (string[] memory teme, uint256 pocetak, uint256 kraj);

    /// Tko: bilo tko. Je li adresa glasala u zadanom glasanju.
    /// Pada: "Glasanje ne postoji"
    /// SPEC: K27, K42
    function jeGlasao(uint256 redniBroj, address adresa) external view returns (bool);
}
