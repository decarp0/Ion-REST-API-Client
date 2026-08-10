import type { Collection, Environment } from "@/domain";

export function replaceEnvironment(
  environments: Environment[],
  environment: Environment,
  previousName = environment.name,
): Environment[] {
  return environments.map((item) =>
    item.name === previousName ? environment : item,
  );
}

export function upsertEnvironment(
  environments: Environment[],
  environment: Environment,
): Environment[] {
  return [...environments.filter((item) => item.name !== environment.name), environment];
}

export function updateCollectionEnvironment(
  collection: Collection,
  environment: Environment,
  previousName = environment.name,
): Collection {
  return {
    ...collection,
    environments: [
      ...(collection.environments ?? []).filter(
        (item) => item.name !== previousName,
      ),
      environment,
    ],
  };
}

export function replaceCollectionEnvironment(
  collection: Collection,
  environment: Environment,
  previousName = environment.name,
): Collection {
  return {
    ...collection,
    environments: (collection.environments ?? []).map((item) =>
      item.name === previousName ? environment : item,
    ),
  };
}

export function removeEnvironment(
  environments: Environment[],
  name: string,
): Environment[] {
  return environments.filter((item) => item.name !== name);
}

export function nextEnvironmentName(environments: Environment[]): string {
  let suffix = 1;
  let name = `environment-${suffix}`;
  while (environments.some((item) => item.name === name)) {
    suffix += 1;
    name = `environment-${suffix}`;
  }
  return name;
}
