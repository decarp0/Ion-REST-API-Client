import JSZip from "jszip";
import {
  Collection,
  Environment,
  Result,
} from "@/domain";
import {
  importCollection,
  importCollectionArchive,
  importCollectionFiles,
  importEnvironment,
} from "@/application";
import type { CollectionFile } from "@/application";

type BrowserFile = Pick<File, "name" | "text" | "arrayBuffer"> & {
  webkitRelativePath?: string;
};

export function normalizeBrowserCollectionPaths(
  files: ReadonlyArray<Pick<BrowserFile, "name" | "webkitRelativePath">>,
): string[] {
  const paths = files.map((file) => file.webkitRelativePath || file.name);
  const manifestPath = paths.find(
    (path) =>
      path.toLowerCase().endsWith("/collection.json") ||
      path.toLowerCase() === "collection.json",
  );
  const rootPrefix = manifestPath?.includes("/")
    ? manifestPath.slice(0, manifestPath.lastIndexOf("/") + 1)
    : "";
  return paths.map((path) =>
    path.startsWith(rootPrefix) ? path.slice(rootPrefix.length) : path,
  );
}

async function readResource(file: BrowserFile): Promise<string> {
  if (file.name.toLowerCase().endsWith(".zip")) {
    const archive = await JSZip.loadAsync(await file.arrayBuffer());
    const entry =
      Object.values(archive.files).find(
        (item) =>
          !item.dir && /(^|\/)(collection|environment)\.json$/i.test(item.name),
      ) ??
      Object.values(archive.files).find(
        (item) => !item.dir && item.name.toLowerCase().endsWith(".json"),
      );
    if (!entry) throw new Error("ZIP does not contain a JSON resource");
    return entry.async("text");
  }
  return file.text();
}

export function parseCollectionFiles(files: CollectionFile[]): Result<Collection> {
  return importCollectionFiles(files);
}

export function parseEnvironment(text: string): Result<Environment> {
  return importEnvironment(text);
}

export async function importCollectionResource(
  source: File | File[],
): Promise<Result<Collection>> {
  const files = Array.isArray(source) ? source : [source];
  if (files.length > 1) {
    const paths = normalizeBrowserCollectionPaths(files);
    return importCollectionFiles(
      await Promise.all(
        files.map(async (file, index) => ({
          path: paths[index],
          content: await file.text(),
        })),
      ),
    );
  }
  const file = files[0];
  return !Array.isArray(source) && file.name.toLowerCase().endsWith(".zip")
    ? importCollectionArchive(await file.arrayBuffer())
    : importCollection(await readResource(file));
}

export async function importEnvironmentResource(
  source: File | File[],
): Promise<Result<Environment>> {
  const file = Array.isArray(source) ? source[0] : source;
  return importEnvironment(await readResource(file));
}
