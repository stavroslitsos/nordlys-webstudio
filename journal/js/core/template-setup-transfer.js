import { validateSetupBundle } from '../../nordlys-bundle.js?v=20261204-call-audio';
import { validateTemplates, mergeTemplates } from './clinical-templates.js?v=20261030b';
// Read the existing cloud setup before changing its template library.
export function updateSetupTemplates(existingSetup, templates) {
 const existing=validateSetupBundle(existingSetup);
 const incoming=validateTemplates(templates);
 if(!incoming.length)throw Error('Malbiblioteket er tomt. Ingenting er lastet opp.');
 return validateSetupBundle({...existing,settings:{...existing.settings,templates:mergeTemplates(existing.settings?.templates||[],incoming)}});
}
