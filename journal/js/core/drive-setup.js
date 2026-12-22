import { validateSetupBundle } from '../../nordlys-bundle.js?v=20261222-prompt-groups';
import { encryptKeys, decryptKeys } from '../../nordlys-crypto.js';

// Compare with the actual encrypted file, never with counts from the UI.
export function missingSections(previous, next) {
  const missing = [];
  if (Object.keys(previous.keys).some(k => previous.keys[k] && !next.keys[k])) missing.push('API-nøkler');
  const previousGroups = previous.prompts.groups || { [next.prompts.activeGroup || 'AB']: previous.prompts };
  const nextGroups = next.prompts.groups || { [previous.prompts.activeGroup || 'AB']: next.prompts };
  for (const [group, library] of Object.entries(previousGroups)) {
    if (Object.entries(library.slots).some(([slot, text]) => text.trim() && !nextGroups[group]?.slots[slot]?.trim())) missing.push('prompter (' + group + ')');
  }
  const ids = new Set(next.settings?.templates?.map(t => t.id));
  if (previous.settings?.templates?.some(t => !ids.has(t.id))) missing.push('maler og fraser');
  if (previous.masterRules?.trim() && !next.masterRules?.trim()) missing.push('felles regler');
  if ((previous.settings?.workspaces?.length || 0) > (next.settings?.workspaces?.length || 0)) missing.push('arbeidsrom');
  return missing;
}

export async function saveCompleteSetup({ drive, token, password, current, revision, approve }) {
  const bundle = validateSetupBundle(current);
  const old = await drive.loadEncryptedSetup(token);
  if (old) {
    const previous = validateSetupBundle(await decryptKeys(old, password));
    const missing = missingSections(previous, bundle);
    const changed = revision && revision !== old.iv;
    if (changed || missing.length) {
      const warning = [
        changed && 'Drive-kopien er endret siden sist på denne maskinen.',
        missing.length && 'Kopien inneholder mer enn den lokale versjonen innen ' + missing.join(', ') + '.',
        'Hvis du fortsetter, erstattes hele Drive-kopien med dette oppsettet. Avbryt for å beholde kopien. Vil du erstatte den?'
      ].filter(Boolean).join('\n');
      if (!approve(warning)) throw Error('Eksport avbrutt. Drive-kopien er uendret.');
    }
  }
  const payload = await encryptKeys(bundle, password);
  // Check size and readability before replacing a usable backup.
  await decryptKeys(payload, password);
  await drive.saveEncryptedSetup(token, payload);
  const saved = await drive.loadEncryptedSetup(token);
  const restored = validateSetupBundle(await decryptKeys(saved, password));
  if (JSON.stringify(restored) !== JSON.stringify(bundle)) throw Error('Kontroll av samlet kopi mislyktes.');
  return saved.iv;
}

