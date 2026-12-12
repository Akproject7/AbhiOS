import {Capacitor,registerPlugin} from '@capacitor/core';
globalThis.abhiNativeMode=true;
if(Capacitor.getPlatform()==='android'&&Capacitor.isPluginAvailable('AbhiVault'))globalThis.abhiNative=registerPlugin('AbhiVault');
await import('./app.js');
