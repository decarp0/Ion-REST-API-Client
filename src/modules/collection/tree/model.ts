import type { CollectionSection, RequestDefinition, RequestLocation } from "@/domain";

export interface CollectionTreeNode {
  children: Map<string, CollectionTreeNode>;
  requests: RequestDefinition[];
  section?: CollectionSection;
}

function addPath(
  root: CollectionTreeNode,
  segments: string[],
): CollectionTreeNode {
  let node = root;
  segments.forEach((segment) => {
    if (!node.children.has(segment)) {
      node.children.set(segment, { children: new Map(), requests: [] });
    }
    node = node.children.get(segment)!;
  });
  return node;
}

export function buildCollectionTree(
  requests: RequestDefinition[],
  sections: CollectionSection[] = [],
): CollectionTreeNode {
  const root: CollectionTreeNode = { children: new Map(), requests: [] };
  requests.forEach((request) => {
    const segments = [
      request.service,
      request.domain,
      request.resource,
      request.folder,
    ].filter((segment): segment is string => Boolean(segment));
    addPath(root, segments.length > 0 ? segments : ["Unclassified"]).requests.push(request);
  });
  sections.forEach((section) => {
    const node = addPath(
      root,
      [section.service, section.domain, section.resource, section.name]
        .filter((segment): segment is string => Boolean(segment)),
    );
    node.section = section;
  });
  return root;
}

export function getChildLocation(
  location: RequestLocation,
  label: string,
): RequestLocation {
  if (!location.service) return { service: label };
  if (!location.domain) return { ...location, domain: label };
  if (!location.resource) return { ...location, resource: label };
  return { ...location, folder: label };
}

export function sectionForBranch(
  location: RequestLocation,
  label: string,
  explicitSection?: CollectionSection,
): CollectionSection | undefined {
  if (explicitSection) return explicitSection;
  const fields: (keyof RequestLocation)[] = [
    "service",
    "domain",
    "resource",
    "folder",
  ];
  const lastField = [...fields].reverse().find((field) => location[field]);
  if (!lastField) return undefined;
  const { [lastField]: name, ...parent } = location;
  return { ...parent, name: name ?? label };
}

export function mapSectionsByPath(
  sections: CollectionSection[],
): Map<string, CollectionSection> {
  return new Map(
    sections.map((section) => [
      [section.service, section.domain, section.resource, section.name]
        .filter(Boolean)
        .join("/"),
      section,
    ]),
  );
}
