import { ref } from "vue";
import { defineStore } from "pinia";
import { BrowserProvider, Contract } from "ethers";
import { TOKEN_ADRESA, TOKEN_ABI, MODUL_ADRESA, MODUL_ABI } from "@/contracts";

export const useWalletStore = defineStore("wallet", () => {
  const adresa = ref("");
  const greska = ref("");
  let signer = null;

  async function spoji() {
    greska.value = "";
    try {
      const provider = new BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const mreza = await provider.getNetwork();
      if (mreza.chainId !== 11155111n)
        throw new Error("Prebaci MetaMask na mrezu Sepolia");
      signer = await provider.getSigner();
      adresa.value = await signer.getAddress();
    } catch (e) {
      greska.value = e.shortMessage || e.message;
    }
  }

  function token() {
    return new Contract(TOKEN_ADRESA, TOKEN_ABI, signer);
  }

  function modul() {
    return new Contract(MODUL_ADRESA, MODUL_ABI, signer);
  }

  return { adresa, greska, spoji, token, modul };
});
