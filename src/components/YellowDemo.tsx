// client/src/components/YellowDemo.tsx
import React, { useState } from 'react';
import { initNitroliteBrowser, createSignedOrderUpdate } from '../services/nitrolite';

export default function YellowDemo() {
  const [status, setStatus] = useState<'idle'|'connected'|'error'|'signed'>('idle');
  const [info, setInfo] = useState<any>(null);

  async function handleConnect() {
    try {
      setStatus('idle');
      const { nitro } = await initNitroliteBrowser();
      // nitro may not expose a lot of public info, but presence shows SDK was created
      setInfo({ connected: !!nitro, sdkName: nitro?.constructor?.name || 'NitroliteClient' });
      setStatus('connected');
    } catch (e:any) {
      setStatus('error');
      setInfo({ error: (e && e.message) || String(e) });
    }
  }

  async function handleSendSignedUpdate() {
    try {
      // demo order payload (use a real order id from your app if you want)
      const demoOrderId = 'ORDER-DEMO-001';
      const res = await createSignedOrderUpdate(demoOrderId, 'IN_TRANSIT');
      setInfo(res);
      setStatus('signed');
    } catch (e:any) {
      setStatus('error');
      setInfo({ error: (e && e.message) || String(e) });
    }
  }

  return (
    <div className="p-4 rounded-lg shadow-md bg-white">
      <h3 className="text-lg font-semibold">Yellow (Nitrolite) demo</h3>
      <p className="text-sm mb-2">Proof-of-integration: init SDK in browser and create a signed off-chain order update.</p>

      <div className="flex gap-2 mb-3">
        <button
          className="px-3 py-1 rounded bg-yellow-400 hover:bg-yellow-500"
          onClick={handleConnect}
        >
          Connect to Yellow (Nitrolite)
        </button>

        <button
          className="px-3 py-1 rounded bg-blue-500 text-white hover:bg-blue-600"
          onClick={handleSendSignedUpdate}
          disabled={status !== 'connected'}
        >
          Send signed off-chain update
        </button>
      </div>

      <div className="text-xs">
        <strong>Status:</strong> {status}
      </div>

      <pre className="mt-3 text-xs bg-gray-100 p-2 rounded" style={{whiteSpace:'pre-wrap'}}>
        {info ? JSON.stringify(info, null, 2) : 'No info yet.'}
      </pre>
    </div>
  );
}
