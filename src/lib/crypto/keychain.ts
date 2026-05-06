import keytar from 'keytar';

export const SERVICE_NAME = 'birthday-assistant';
export const ACCOUNT_NAME = 'db-key';

export async function saveKey(hexKey: string): Promise<void> {
  await keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, hexKey);
}

export async function loadKey(): Promise<string | null> {
  return keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME);
}

export async function deleteKey(): Promise<void> {
  await keytar.deletePassword(SERVICE_NAME, ACCOUNT_NAME);
}
