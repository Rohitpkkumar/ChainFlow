// client/src/services/nitrolite.ts
import { ethers } from 'ethers';
import { NitroliteClient } from '@erc7824/nitrolite';

declare global {
  interface Window {
    ethereum?: any;
  }
}

let nitroClient: any = null;
let signer: any = null;
let provider: any = null;

/**
 * Create a Provider + Signer that works with both ethers v5 and v6.
 * - ethers v6: new ethers.BrowserProvider(window.ethereum) and await provider.getSigner()
 * - ethers v5: new ethers.providers.Web3Provider(window.ethereum) and provider.getSigner()
 *
 * We detect available constructors and whether getSigner() returns a Promise (thenable).
 */
async function createProviderAndSignerFromWindow() {
  if (!window.ethereum) throw new Error('MetaMask (or injected web3) not found in browser.');

  // Feature-detect BrowserProvider (ethers v6)
  const EthersAny = ethers as any;
  if (EthersAny.BrowserProvider) {
    // ethers v6 style
    provider = new EthersAny.BrowserProvider(window.ethereum);
    // provider.getSigner() in v6 returns a Promise/thenable in many environments
    const maybeSigner = provider.getSigner();
    signer = (maybeSigner && typeof maybeSigner.then === 'function') ? await maybeSigner : maybeSigner;
    return { provider, signer };
  }

  // Fallback to ethers v5 providers.Web3Provider
  if (EthersAny.providers && EthersAny.providers.Web3Provider) {
    provider = new EthersAny.providers.Web3Provider(window.ethereum);
    // In v5 getSigner is synchronous
    signer = provider.getSigner();
    return { provider, signer };
  }

  // Last-resort: try JsonRpcProvider then wallet connect (rare)
  try {
    provider = new EthersAny.providers.Web3Provider(window.ethereum);
    signer = provider.getSigner();
    return { provider, signer };
  } catch (err) {
    throw new Error('Unsupported ethers version or environment: cannot create provider/signer. ' + String(err));
  }
}

/**
 * Initialize Nitrolite in the browser using injected wallet (MetaMask).
 * - Connects to the injected wallet
 * - Creates NitroliteClient with signer + provider
 * - Attempts to call nitro.connect() if available
 */
export async function initNitroliteBrowser() {
  // Request account access (MetaMask)
  // Note: provider creation itself will prompt if needed; we call request explicitly for clarity.
  if (!window.ethereum) throw new Error('No injected web3 provider (MetaMask) found.');

  // This will prompt MetaMask if necessary (EIP-1102)
  await window.ethereum.request?.({ method: 'eth_requestAccounts' });

  // Create provider & signer in a way compatible with ethers v5/v6
  const ctx = await createProviderAndSignerFromWindow();
  provider = ctx.provider;
  signer = ctx.signer;

  // Build Nitrolite client. The SDK expects a provider + signer pair.
  nitroClient = new NitroliteClient({
    provider,
    signer,
    // `clearnodeUrl` should come from Vite env: VITE_CLEARNODE_WS
    clearnodeUrl: (import.meta.env.VITE_CLEARNODE_WS as string) || '',
  });

  // If SDK exposes an explicit `connect()` method, call it.
  // @ts-ignore - some SDK builds don't type `connect`
  if (nitroClient && typeof nitroClient.connect === 'function') {
    // connect() often returns a Promise
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    await nitroClient.connect();
    console.log('Nitrolite: connected to ClearNode (via client.connect()).');
  } else {
    console.log('Nitrolite client initialized (no explicit connect() found).');
  }

  return { nitro: nitroClient, provider, signer };
}

/**
 * Create a signed order update (demo helper).
 * Works with the signer object returned from either ethers v5 or v6.
 */
export async function createSignedOrderUpdate(orderId: string, status: string) {
  if (!signer) throw new Error('Nitrolite not initialized. Call initNitroliteBrowser() first.');

  const timestamp = Math.floor(Date.now() / 1000);
  const payload = { orderId, status, timestamp };
  const message = JSON.stringify(payload);

  // signMessage exists on both ethers v5/v6 Signers
  // v6 signers might be async so await the call
  const sigPromise = signer.signMessage ? signer.signMessage(message) : Promise.reject(new Error('Signer has no signMessage()'));
  const signature = await sigPromise;

  return { payload, message, signature };
}

export function getNitroClient() {
  if (!nitroClient) throw new Error('Nitrolite client not initialized. Call initNitroliteBrowser() first.');
  return nitroClient;
}
