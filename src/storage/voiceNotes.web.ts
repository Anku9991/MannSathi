/** Web: voice notes are only in the Android and iPhone app (the check-in shows a note instead). */
export async function saveVoiceNote(_tmpUri: string): Promise<string> {
  throw new Error('Voice notes are not available in the web app');
}
export async function openVoiceNote(_id: string): Promise<{ uri: string; cleanup: () => void }> {
  throw new Error('Voice notes are not available in the web app');
}
export function deleteVoiceNote(_id: string) {}
export function discardTemp(_uri: string | null | undefined) {}
