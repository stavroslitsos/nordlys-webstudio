import test from 'node:test';
import assert from 'node:assert/strict';
import { PromptCloudBackup as drive } from '../../../journal/js/features/prompt-cloud-backup.js';
function storage() {
  const map=new Map();
  return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
globalThis.localStorage=storage();
localStorage.setItem('nordlys_google_client_id','123-test.apps.googleusercontent.com');
globalThis.location={origin:'https://example.test',pathname:'/journal/transcribe.html'};
let calls=0;
const google={accounts:{oauth2:{initTokenClient:options=>({requestAccessToken(){
  calls++;
  options.callback({access_token:'synthetic-'+calls, expires_in:3600});
}})}}};
function tab(opener) {
  const host={google,opener,location,setTimeout,clearTimeout,sessionStorage:storage()};
  host.top=host;
  return host;
}
test('one Google sign-in for import, export, iframe and setup windows',async()=>{
  const parent=globalThis.window=tab();
  const login=()=>drive.connect('googleDrive');
  const [first,second]=await Promise.all([login(),login()]);
  assert.equal(first,second);
  globalThis.window=tab(parent);
  assert.equal(await login(),first);
  globalThis.window={...parent,top:parent};
  assert.equal(await login(),first);
  assert.equal(calls,1);
  drive.forgetDrive();
  assert.notEqual(await login(),first);
  assert.equal(calls,2);
  const now=Date.now;
  try { Date.now=()=>now()+3600000; await login();assert.equal(calls,3); } finally {Date.now=now;}
  const token=await login();
  globalThis.fetch=async()=>new Response('',{status:401});
  await assert.rejects(drive.loadEncryptedSetup(token),/utløpt/);
  assert.equal(drive.hasDriveSession(),false);
  await login();assert.equal(calls,4);
  localStorage.setItem('nordlys_google_client_id','456-test.apps.googleusercontent.com');
  assert.equal(drive.hasDriveSession(),false);
});
