import type {Envelope} from './crypto.js';
export interface NativeVaultBridge {
 readVault():Promise<{record:string|null}>;
 writeVault(options:{expected:number;envelope:string}):Promise<{revision:number}>;
 exportVault(options:{expected:number;name:string}):Promise<{saved:boolean}>;
}
declare global {var abhiNative:NativeVaultBridge|undefined;var abhiNativeMode:boolean|undefined;}
export function nativeBridge():NativeVaultBridge|undefined{if(!globalThis.abhiNativeMode)return undefined;if(!globalThis.abhiNative)throw Error('Native vault bridge unavailable. No browser fallback.');return globalThis.abhiNative;}
export async function nativeRead(){const b=nativeBridge();if(!b)throw Error('Native vault unavailable');const r=await b.readVault();if(r.record===null)return undefined;if(typeof r.record!=='string')throw Error('Invalid native storage result');const record=JSON.parse(r.record) as {revision:number;envelope:Envelope};if(!Number.isSafeInteger(record.revision)||record.revision<1||!record.envelope)throw Error('Invalid native vault record');return record;}
export async function nativeWrite(envelope:Envelope,expected:number){const b=nativeBridge();if(!b)throw Error('Native vault unavailable');const serialized=JSON.stringify(envelope);if(serialized.length>1500000)throw Error('Android prototype vault limit reached. Existing data is unchanged. Export a backup.');const r=await b.writeVault({expected,envelope:serialized});if(r.revision!==expected+1)throw Error('Unexpected native revision. Lock and reload.');return r.revision;}
