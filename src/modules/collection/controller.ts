import type {
  Collection,
  CollectionSection,
  RequestDefinition,
  RequestLocation,
} from "@/domain";

export function createRequest(
  collection: Collection,
  draft: RequestDefinition,
  location: RequestLocation = {},
): { request: RequestDefinition; collection: Collection } {
  const existingIds = new Set(collection.requests.map((request) => request.id));
  let suffix = collection.requests.length + 1;
  let id = `request-${suffix}`;
  while (existingIds.has(id)) {
    suffix += 1;
    id = `request-${suffix}`;
  }
  const hasLocation = Object.keys(location).length > 0;
  const request: RequestDefinition = {
    id,
    name: `New Request ${suffix}`,
    service:
      location.service ||
      (!hasLocation ? draft.service : undefined) ||
      "new-service",
    domain: location.domain || (!hasLocation ? draft.domain : undefined),
    resource: location.resource || (!hasLocation ? draft.resource : undefined),
    folder: location.folder,
    method: "GET",
    path: "https://example.com",
    body: { type: "none" },
    authentication: { mode: "none" },
  };
  return {
    request,
    collection: { ...collection, requests: [...collection.requests, request] },
  };
}

export function deleteRequest(collection: Collection, requestId: string): Collection {
  return {
    ...collection,
    requests: collection.requests.filter((request) => request.id !== requestId),
  };
}

function pathSegments(segments: (string | undefined)[]): string[] {
  return segments.filter((segment): segment is string => Boolean(segment));
}

export function isPathMember(
  parent: (string | undefined)[],
  candidate: (string | undefined)[],
): boolean {
  const parentPath = pathSegments(parent);
  const candidatePath = pathSegments(candidate);
  return parentPath.every((segment, index) => candidatePath[index] === segment);
}

export function deleteSection(
  collection: Collection,
  section: CollectionSection,
): { collection: Collection; removedRequests: RequestDefinition[] } {
  const sectionPath = [section.service, section.domain, section.resource, section.name];
  const inSection = (segments: (string | undefined)[]) =>
    isPathMember(sectionPath, segments);
  const removedRequests = collection.requests.filter((request) =>
    inSection([request.service, request.domain, request.resource, request.folder]),
  );
  return {
    removedRequests,
    collection: {
      ...collection,
      sections: (collection.sections ?? []).filter(
        (item) => !inSection([item.service, item.domain, item.resource, item.name]),
      ),
      requests: collection.requests.filter(
        (request) =>
          !inSection([request.service, request.domain, request.resource, request.folder]),
      ),
    },
  };
}

export function addSection(
  collection: Collection,
  location: RequestLocation,
  name: string,
): Collection {
  return {
    ...collection,
    sections: [
      ...(collection.sections ?? []),
      { name, service: location.service, domain: location.domain, resource: location.resource },
    ],
  };
}

export function renameSection(
  collection: Collection,
  section: CollectionSection,
  name: string,
): Collection {
  const sectionPath = [section.service, section.domain, section.resource]
    .filter((value): value is string => Boolean(value))
    .concat(section.name);
  const targetPathIndex = sectionPath.length - 1;
  const targetFieldIndex = (values: (string | undefined)[]) => {
    const path = values.filter((value) => Boolean(value));
    if (!sectionPath.every((segment, index) => path[index] === segment)) {
      return -1;
    }
    let pathIndex = 0;
    return values.findIndex((value) => {
      if (!value) return false;
      const isTarget = pathIndex === targetPathIndex;
      pathIndex += 1;
      return isTarget;
    });
  };
  const renameSectionItem = (item: CollectionSection): CollectionSection => {
    const index = targetFieldIndex([item.service, item.domain, item.resource, item.name]);
    switch (index) {
      case 0: return { ...item, service: name };
      case 1: return { ...item, domain: name };
      case 2: return { ...item, resource: name };
      case 3: return { ...item, name };
      default: return item;
    }
  };
  const renameRequestItem = (item: RequestDefinition): RequestDefinition => {
    const index = targetFieldIndex([item.service, item.domain, item.resource, item.folder]);
    switch (index) {
      case 0: return { ...item, service: name };
      case 1: return { ...item, domain: name };
      case 2: return { ...item, resource: name };
      case 3: return { ...item, folder: name };
      default: return item;
    }
  };

  return {
    ...collection,
    sections: (collection.sections ?? []).map((item) => {
      if (item === section) return { ...item, name };
      return renameSectionItem(item);
    }),
    requests: collection.requests.map(renameRequestItem),
  };
}
