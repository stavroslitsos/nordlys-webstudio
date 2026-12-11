import test from 'node:test';
import assert from 'node:assert/strict';
import { PromptManager as P } from '../../../journal/js/promptManager.js';
import { setupBundle, validateSetupBundle } from '../../../journal/nordlys-bundle.js';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
globalThis.sessionStorage={getItem:()=>''};
globalThis.window={dispatchEvent(){}};
globalThis.CustomEvent=class {};
const text='Overskrift\nVanlig tekst æøå';
const format={text,ranges:[{start:0,end:10,bold:true,underline:true}]};
function reset(){store.clear();P.ensurePromptProfileId();P.savePrompt('1',text);P.setPromptFormatting('1',format);}
test('prompt backup restores formatting on another empty device and keeps plain text',()=>{
 reset();const bundle=JSON.parse(JSON.stringify(P.buildPromptExportBundle()));store.clear();
 P.importPromptsFromBundle(bundle,{confirm:false});
 assert.equal(P.getPrompt('1'),text);assert.deepEqual(P.getPromptFormatting('1'),format);
});
test('combined setup preserves formatting through validation and JSON transfer',()=>{
 reset();const bundle=setupBundle({openai_api_key:'synthetic-test-only'},'eu',P.buildPromptExportBundle());
 const imported=validateSetupBundle(JSON.parse(JSON.stringify(bundle)));
 assert.deepEqual(imported.prompts.formatting['1'],format);
});
test('old backups clear formatting; invalid ranges cannot inject HTML or crash',()=>{
 reset();P.importPromptsFromBundle({slots:{1:text}},{confirm:false});
 assert.deepEqual(P.getPromptFormatting('1').ranges,[]);
 assert.deepEqual(P.validateFormatting({text,ranges:[null,{start:-1,end:5,bold:true},{start:0,end:999,bold:true},'<script>']},text).ranges,[]);
});
test('formatting moves with reordered prompts and does not apply to changed text',()=>{
 reset();P.savePrompt('2','Second');P.reorderPromptSlots(1,2);
 assert.deepEqual(P.getPromptFormatting('2'),format);assert.equal(P.getPrompt('1'),'Second');
 P.savePrompt('2','Changed');assert.deepEqual(P.getPromptFormatting('2').ranges,[]);
 P.savePrompt('2',text);assert.deepEqual(P.getPromptFormatting('2').ranges,[]);
});
