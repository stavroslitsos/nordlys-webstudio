import test from 'node:test';
import assert from 'node:assert/strict';
import { PromptManager as P } from '../../../journal/js/promptManager.js';
import { setupBundle, validateSetupBundle } from '../../../journal/nordlys-bundle.js';
import { missingSections } from '../../../journal/js/core/drive-setup.js';
import { cleanConfig } from '../../../journal/js/core/portable-settings.js';
const store = new Map();
let failKey = '';
globalThis.localStorage = {getItem:k=>store.get(k)??null,setItem(k,v){if(k===failKey)throw Error('Quota');store.set(k,String(v));},removeItem:k=>store.delete(k)};
globalThis.sessionStorage = {getItem:()=>''};
globalThis.window = {dispatchEvent(){}};
globalThis.CustomEvent = class {};
function reset(){store.clear();failKey='';P.ensurePromptProfileId();P.savePrompt('1','Original');P.setSlotDisplayName('1','Undersøkelse',P.getPromptProfileId());P.setSelectedPromptSlot('3');}
test('first migration copies all existing names, text, selected slot and formatting without changing AB',()=>{
 reset();P.setPromptFormatting('1',{text:'Original',ranges:[{start:0,end:8,bold:true}]});
 const original=P.getPromptFormatting('1');P.ensurePromptGroups();P.setPromptGroup('N');
 assert.equal(P.getPrompt('1'),'Original');assert.equal(P.getSlotDisplayName('1'),'Undersøkelse');assert.equal(P.getSelectedPromptSlot(),'3');assert.deepEqual(P.getPromptFormatting('1'),original);
 P.savePrompt('1','Nesbru');P.setSlotDisplayName('1','N-kontroll');P.setSelectedPromptSlot('2');P.ensurePromptGroups();
 P.setPromptGroup('AB');assert.equal(P.getPrompt('1'),'Original');assert.equal(P.getSelectedPromptSlot(),'3');assert.deepEqual(P.getPromptFormatting('1'),original);
 P.setPromptGroup('N');assert.equal(P.getPrompt('1'),'Nesbru');assert.equal(P.getSlotDisplayName('1'),'N-kontroll');assert.equal(P.getSelectedPromptSlot(),'2');
});
test('both libraries survive combined backup JSON transfer to an empty device',()=>{
 reset();P.setPromptGroup('N');P.savePrompt('1','Nesbru');P.setSlotDisplayName('1','N-kontroll');
 const backup=setupBundle({openai_api_key:'synthetic-only'},'eu',P.buildPromptExportBundle());
 const restored=validateSetupBundle(JSON.parse(JSON.stringify(backup)));store.clear();P.importPromptsFromBundle(restored.prompts,{confirm:false});
 assert.equal(P.getPromptGroup(),'N');assert.equal(P.getPrompt('1'),'Nesbru');assert.equal(P.getSlotDisplayName('1'),'N-kontroll');
 P.setPromptGroup('AB');assert.equal(P.getPrompt('1'),'Original');
});
test('legacy import replaces only active group and does not erase the other clinic',()=>{
 reset();P.setPromptGroup('N');P.importPromptsFromBundle({slots:{1:'Old file'}},{confirm:false});
 assert.equal(P.getPrompt('1'),'Old file');P.setPromptGroup('AB');assert.equal(P.getPrompt('1'),'Original');
});
test('incomplete group backup is rejected before writing anything',()=>{
 reset();const backup=P.buildPromptExportBundle();delete backup.groups.N;const before=[...store];
 assert.throws(()=>P.importPromptsFromBundle(backup,{confirm:false}));assert.deepEqual([...store],before);
});
test('failed migration rolls back and remains retryable',()=>{
 reset();const before=[...store];failKey='prompt_slot_names::default::nordlys-N';
 assert.throws(()=>P.setPromptGroup('N'),/Quota/);assert.deepEqual([...store],before);assert.equal(P.getPromptGroup(),'AB');
 failKey='';P.setPromptGroup('N');assert.equal(P.getPrompt('1'),'Original');
});
test('reordering one clinic leaves the other untouched',()=>{
 reset();P.setPromptGroup('N');P.reorderPromptSlots('1','2');assert.equal(P.getPrompt('2'),'Original');
 P.setPromptGroup('AB');assert.equal(P.getPrompt('1'),'Original');assert.equal(P.getPrompt('2'),'');
});
test('Drive detects removed prompts in inactive library and accepts a populated inactive group',()=>{
 reset();P.setPromptGroup('N');P.savePrompt('1','N');const old=setupBundle({openai_api_key:'synthetic-only'},'eu',P.buildPromptExportBundle());
 P.savePrompt('1','');const next=setupBundle({openai_api_key:'synthetic-only'},'eu',P.buildPromptExportBundle());
 assert.ok(missingSections(old,next).includes('prompter (N)'));assert.equal(next.prompts.slots['1'],'');assert.equal(next.prompts.groups.AB.slots['1'],'Original');
});
test('portable workspaces keep AB/N selection with their own prompt slot',()=>{
 assert.deepEqual(cleanConfig({values:{promptGroup:'N',promptSlot:'4',patientText:'excluded'}}).values,{promptGroup:'N',promptSlot:'4'});
});
