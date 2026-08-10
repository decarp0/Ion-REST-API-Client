import { invoke } from "@tauri-apps/api/core";

const sessionSecrets = new Map<string, string>();

export async function getSecret(scope: string): Promise<string | undefined> {
  try {
    return (await invoke<string | null>("secret_get", { scope })) ?? sessionSecrets.get(scope);
  } catch {
    return sessionSecrets.get(scope);
  }
}

export async function setSecret(scope: string, value: string): Promise<void> {
  sessionSecrets.set(scope, value);
  try {
    await invoke("secret_set", { scope, value });
  } catch {
    // Browser mode has no native credential store; retain the session-only fallback.
  }
}

export async function deleteSecret(scope: string): Promise<void> {
  sessionSecrets.delete(scope);
  try {
    await invoke("secret_delete", { scope });
  } catch {
    // Browser mode has no native credential store.
  }
}

export function secretScope(collectionId: string, environmentName: string, variableName: string): string {
  return `${collectionId}:${environmentName}:${variableName}`;
}
