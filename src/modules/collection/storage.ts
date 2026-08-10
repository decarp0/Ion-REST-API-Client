import {
  mkdir,
  readDir,
  readTextFile,
  remove,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { Collection, CollectionSection, Environment } from "@/domain";
import { CollectionFile, collectionFiles, serializeEnvironment } from "@/application";

export async function loadNativeCollectionDirectory(
  directory: string,
): Promise<CollectionFile[]> {
  const files: CollectionFile[] = [];
  const visit = async (currentDirectory: string, relative = "") => {
    for (const entry of await readDir(currentDirectory)) {
      const path = `${currentDirectory}/${entry.name}`;
      const childRelative = relative
        ? `${relative}/${entry.name}`
        : entry.name;
      if (entry.isDirectory) await visit(path, childRelative);
      else if (entry.name.toLowerCase().endsWith(".json"))
        files.push({
          path: childRelative,
          content: await readTextFile(path),
        });
    }
  };
  await visit(directory);
  return files;
}

export async function writeNativeCollectionFile(
  directory: string,
  file: Pick<CollectionFile, "path" | "content">,
): Promise<void> {
  const fullPath = `${directory}/${file.path}`;
  const separator = fullPath.lastIndexOf("/");
  if (separator > 0) await mkdir(fullPath.slice(0, separator), { recursive: true });
  await writeTextFile(fullPath, file.content);
}

export async function saveNativeCollectionManifest(
  directory: string,
  collection: Collection,
): Promise<void> {
  const manifest = collectionFiles(collection).find(
    (file) => file.path === "collection.json",
  );
  if (manifest) await writeNativeCollectionFile(directory, manifest);
}

export async function saveNativeCollection(
  directory: string,
  collection: Collection,
): Promise<void> {
  const files = collectionFiles(collection);
  const currentPaths = new Set(files.map((file) => file.path));
  const existingFiles = await loadNativeCollectionDirectory(directory);
  for (const existingFile of existingFiles) {
    if (
      (existingFile.path.startsWith("requests/") ||
        existingFile.path.startsWith("environments/")) &&
      !currentPaths.has(existingFile.path)
    ) {
      try {
        await remove(`${directory}/${existingFile.path}`);
      } catch (error) {
        if (!String(error).includes("No such file or directory")) throw error;
      }
    }
  }
  for (const file of files) {
    await writeNativeCollectionFile(directory, file);
  }
}

function sectionPath(section: CollectionSection): string {
  const segments = [section.service, section.domain, section.resource, section.name]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.trim().replace(/[^A-Za-z0-9._-]+/g, "-") || "section");
  return ["requests", ...segments].join("/");
}

function environmentPath(environment: Environment): string {
  const fileName =
    environment.name.trim().replace(/[^A-Za-z0-9._-]+/g, "-") || "environment";
  return `environments/${fileName}.json`;
}

export async function saveNativeCollectionSection(
  directory: string,
  collection: Collection,
  section: CollectionSection,
  previousSection?: CollectionSection,
): Promise<void> {
  await mkdir(`${directory}/${sectionPath(section)}`, { recursive: true });
  if (previousSection) {
    const previousPath = sectionPath(previousSection);
    const nextPath = sectionPath(section);
    if (previousPath !== nextPath) {
      await remove(`${directory}/${previousPath}`, { recursive: true });
    }
  }
  await saveNativeCollectionManifest(directory, collection);
}

export async function saveNativeCollectionRequest(
  directory: string,
  collection: Collection,
  requestId: string,
  previousCollection?: Collection,
): Promise<string> {
  const files = collectionFiles(collection);
  const requestFile = files.find((file) => file.requestId === requestId);
  if (!requestFile)
    throw new Error(`Could not locate the saved Request file for ${requestId}`);
  await writeNativeCollectionFile(directory, requestFile);
  if (previousCollection) {
    const previousRequestFile = collectionFiles(previousCollection).find(
      (file) => file.requestId === requestId,
    );
    if (previousRequestFile && previousRequestFile.path !== requestFile.path)
      await remove(`${directory}/${previousRequestFile.path}`);
  }
  await saveNativeCollectionManifest(directory, collection);
  return requestFile.path;
}

export async function deleteNativeCollectionRequest(
  directory: string,
  collection: Collection,
  requestId: string,
  nextCollection: Collection,
): Promise<void> {
  await deleteNativeCollectionRequestFile(directory, collection, requestId);
  await saveNativeCollectionManifest(directory, nextCollection);
}

export async function deleteNativeCollectionRequestFile(
  directory: string,
  collection: Collection,
  requestId: string,
): Promise<void> {
  const requestFile = collectionFiles(collection).find(
    (file) => file.requestId === requestId,
  );
  if (requestFile) await remove(`${directory}/${requestFile.path}`);
}

export async function saveNativeCollectionEnvironment(
  directory: string,
  collection: Collection,
  environment: Environment,
  previousEnvironment?: Environment,
): Promise<void> {
  await mkdir(`${directory}/environments`, { recursive: true });
  await writeNativeCollectionFile(directory, {
    path: environmentPath(environment),
    content: JSON.stringify(serializeEnvironment(environment), null, 2),
  });
  if (previousEnvironment && previousEnvironment.name !== environment.name) {
    await remove(`${directory}/${environmentPath(previousEnvironment)}`);
  }
  await saveNativeCollectionManifest(directory, collection);
}

export async function deleteNativeCollectionEnvironment(
  directory: string,
  collection: Collection,
  environment: Environment,
): Promise<void> {
  const filePath = `${directory}/${environmentPath(environment)}`;
  try {
    await remove(filePath);
  } catch (error) {
    if (!String(error).includes("No such file or directory")) throw error;
  }
  await saveNativeCollectionManifest(directory, collection);
}
