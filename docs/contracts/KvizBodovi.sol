// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IKvizBodoviToken} from "./IKvizBodovi.sol";

/// @title KvizBodovi
/// @notice Token zajednice KvizBodovi (KVIZ), 0 decimala, neprenosiv.
///         Bodove dodjeljuju voditelji, spaljuje ih samo modul glasanja.
/// @dev Salda i ukupnu kolicinu vodi OpenZeppelin ERC20 (_balances, _totalSupply).
///      Ugovor ne emitira vlastite dogadaje; koriste se samo Transfer i
///      OwnershipTransferred iz OpenZeppelina. SPEC: docs/SPEC.md
contract KvizBodovi is ERC20, Ownable, IKvizBodoviToken {
    /// adresa => je li voditelj (citanje preko jeVoditelj)
    mapping(address => bool) private voditelji;

    /// Adresa modula glasanja; nulta adresa dok se ne postavi. SPEC: K17
    address public modulGlasanja;

    /// Objava: naziv KvizBodovi, oznaka KVIZ, vlasnik je adresa koja objavljuje.
    /// Nema voditelja ni modula, ukupna kolicina je 0. SPEC: K1
    constructor() ERC20("KvizBodovi", "KVIZ") Ownable(msg.sender) {}

    // ---------------------------------------------------------------------
    // Token: osnovno
    // ---------------------------------------------------------------------

    /// SPEC: K1
    function decimals() public pure override(ERC20, IERC20Metadata) returns (uint8) {
        return 0;
    }

    // ---------------------------------------------------------------------
    // Prenosivost: sve uvijek pada
    // ---------------------------------------------------------------------

    /// SPEC: K15
    function transfer(address, uint256) public pure override(ERC20, IERC20) returns (bool) {
        revert("Tokeni nisu prenosivi");
    }

    /// SPEC: K16
    function transferFrom(address, address, uint256) public pure override(ERC20, IERC20) returns (bool) {
        revert("Tokeni nisu prenosivi");
    }

    /// SPEC: K37 (zato allowance uvijek vraca 0, K44)
    function approve(address, uint256) public pure override(ERC20, IERC20) returns (bool) {
        revert("Tokeni nisu prenosivi");
    }

    // ---------------------------------------------------------------------
    // Vlasnistvo
    // ---------------------------------------------------------------------

    /// SPEC: K9, K39
    function owner() public view override(Ownable, IKvizBodoviToken) returns (address) {
        return super.owner();
    }

    /// Uvijek pada, i za vlasnika i za bilo koga drugog. SPEC: K39
    function transferOwnership(address) public pure override(Ownable, IKvizBodoviToken) {
        revert("Promjena vlasnistva nije dozvoljena");
    }

    /// Uvijek pada, i za vlasnika i za bilo koga drugog. SPEC: K39
    function renounceOwnership() public pure override(Ownable, IKvizBodoviToken) {
        revert("Promjena vlasnistva nije dozvoljena");
    }

    // ---------------------------------------------------------------------
    // Voditelji
    // ---------------------------------------------------------------------

    /// SPEC: K2, K3, K4, K5, K6, K9
    function dodajVoditelja(address adresa) external onlyOwner {
        require(adresa != address(0), "Neispravna adresa");
        require(!voditelji[adresa], "Adresa je vec voditelj");
        voditelji[adresa] = true;
    }

    /// Bodovi koje je voditelj dodijelio ostaju igracima. SPEC: K3, K7, K8, K9
    function ukloniVoditelja(address adresa) external onlyOwner {
        require(voditelji[adresa], "Adresa nije voditelj");
        voditelji[adresa] = false;
    }

    /// SPEC: K2, K5, K8
    function jeVoditelj(address adresa) external view returns (bool) {
        return voditelji[adresa];
    }

    // ---------------------------------------------------------------------
    // Bodovi
    // ---------------------------------------------------------------------

    /// SPEC: K8, K10, K11, K12, K13, K14, K30, K36
    function dodijeliBodove(address igrac, uint256 iznos) external {
        require(voditelji[msg.sender], "Samo voditelj");
        require(igrac != address(0), "Neispravna adresa");
        require(!voditelji[igrac], "Voditelj ne skuplja bodove");
        require(igrac != owner(), "Vlasnik ne skuplja bodove");
        require(iznos >= 1 && iznos <= 4, "Iznos mora biti od 1 do 4");
        _mint(igrac, iznos);
    }

    // ---------------------------------------------------------------------
    // Modul glasanja i spaljivanje
    // ---------------------------------------------------------------------

    /// Postavlja se samo jednom, nakon toga se ne moze promijeniti. SPEC: K17, K18, K19
    function postaviModulGlasanja(address modul) external onlyOwner {
        require(modul != address(0), "Neispravna adresa");
        require(modulGlasanja == address(0), "Modul je vec postavljen");
        modulGlasanja = modul;
    }

    /// Dok modul nije postavljen, modulGlasanja je nulta adresa pa poziv
    /// uvijek pada s "Samo modul glasanja". SPEC: K20, K27
    function spali(address igrac, uint256 iznos) external {
        require(msg.sender == modulGlasanja, "Samo modul glasanja");
        require(balanceOf(igrac) >= iznos, "Nedovoljno bodova");
        _burn(igrac, iznos);
    }
}
