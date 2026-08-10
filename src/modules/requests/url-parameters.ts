import type { Parameter } from "@/domain";

export interface InferredUrlParameters {
  path: string;
  pathParameters: Parameter[];
  queryParameters: Parameter[];
}

export function cleanupCompletedQuery(path: string): string {
  const queryStart = path.indexOf("?");
  if (queryStart < 0) return path;
  const basePath = path.slice(0, queryStart);
  const queryText = path.slice(queryStart + 1).split("#", 1)[0];
  const unfinished = queryText.split("&").filter((segment) => segment && !segment.includes("="));
  if (unfinished.length > 0) return `${basePath}?${unfinished.join("&")}`;
  return queryText.endsWith("&") ? `${basePath}?` : basePath;
}

function decodeQueryPart(value: string): string {
  const normalized = value.replace(/\+/g, " ");
  try {
    return decodeURIComponent(normalized);
  } catch (error) {
    if (error instanceof URIError) return normalized;
    throw error;
  }
}

export function inferUrlParameters(
  path: string,
  pathParameters: Parameter[] = [],
  queryParameters: Parameter[] = [],
  previousPath = "",
  activeQueryParameterIndexes: number[] = [],
  activePathParameterIndexes: number[] = [],
): InferredUrlParameters {
  const queryStart = path.indexOf("?");
  const basePath = queryStart >= 0 ? path.slice(0, queryStart) : path;
  const queryText = queryStart >= 0 ? path.slice(queryStart + 1).split("#", 1)[0] : "";
  const nextPathParameters = [...pathParameters];
  const nextQueryParameters = [...queryParameters];
  const previousPathBase =
    previousPath.includes("?") ? previousPath.slice(0, previousPath.indexOf("?")) : previousPath;
  const previousPathNames = [...previousPathBase.matchAll(/(?<!\{)\{([^{}]+)\}(?!\})/g)].map(
    (match) => match[1].trim(),
  );
  const previousQueryStart = previousPath.indexOf("?");
  const previousQueryText =
    previousQueryStart >= 0
      ? previousPath.slice(previousQueryStart + 1).split("#", 1)[0]
      : "";
  const previousQueryNames = previousQueryText
    ? previousQueryText.split("&").map((segment) => {
        const separator = segment.indexOf("=");
        return decodeQueryPart(separator >= 0 ? segment.slice(0, separator) : segment);
      })
    : [];

  for (const [pathParameterIndex, match] of Array.from(
    basePath.matchAll(/(?<!\{)\{([^{}]+)\}(?!\})/g),
  ).entries()) {
    const name = match[1].trim();
    if (!name || nextPathParameters.some((parameter) => parameter.name === name)) continue;
    const activeParameterIndex = activePathParameterIndexes[pathParameterIndex];
    if (
      activeParameterIndex !== undefined &&
      activeParameterIndex >= 0 &&
      activeParameterIndex < nextPathParameters.length
    ) {
      nextPathParameters[activeParameterIndex] = {
        ...nextPathParameters[activeParameterIndex],
        name,
      };
      continue;
    }
    const previousName = previousPathNames[pathParameterIndex];
    const previousParameter = previousName
      ? nextPathParameters.find((parameter) => parameter.name === previousName)
      : undefined;
    if (previousParameter) {
      previousParameter.name = name;
      continue;
    }
    const editableParameter = nextPathParameters.find(
      (parameter) =>
        parameter.value === "" &&
        (!previousPath || previousName !== undefined) &&
        (name.startsWith(parameter.name) || parameter.name.startsWith(name)),
    );
    if (editableParameter) {
      editableParameter.name = name;
    } else {
      nextPathParameters.push({ name, required: true, active: true, value: "" });
    }
  }

  if (queryText) {
    const usedParameterIndexes = new Set<number>();
    for (const [segmentIndex, segment] of queryText.split("&").entries()) {
      const separator = segment.indexOf("=");
      const name = decodeQueryPart(separator >= 0 ? segment.slice(0, separator) : segment);
      const value = separator >= 0 ? decodeQueryPart(segment.slice(separator + 1)) : "";
      if (!name) continue;
      const activeParameterIndex = activeQueryParameterIndexes[segmentIndex];
      if (
        activeParameterIndex !== undefined &&
        activeParameterIndex >= 0 &&
        activeParameterIndex < nextQueryParameters.length &&
        !usedParameterIndexes.has(activeParameterIndex)
      ) {
        nextQueryParameters[activeParameterIndex] = {
          ...nextQueryParameters[activeParameterIndex],
          name,
          value,
        };
        usedParameterIndexes.add(activeParameterIndex);
        continue;
      }
      const previousName = previousQueryNames[segmentIndex];
      const previousParameterIndex =
        previousName === undefined
          ? -1
          : nextQueryParameters.findIndex(
              (parameter, parameterIndex) =>
                !usedParameterIndexes.has(parameterIndex) &&
                parameter.name === previousName,
            );
      if (previousParameterIndex >= 0) {
        nextQueryParameters[previousParameterIndex] = {
          ...nextQueryParameters[previousParameterIndex],
          name,
          value,
        };
        usedParameterIndexes.add(previousParameterIndex);
        continue;
      }
      const editableParameterIndex = nextQueryParameters.findIndex(
        (parameter, parameterIndex) =>
          !usedParameterIndexes.has(parameterIndex) &&
          parameter.value === "" &&
          (!previousPath || previousParameterIndex >= 0) &&
          (name.startsWith(parameter.name) || parameter.name.startsWith(name)),
      );
      const editableParameter =
        editableParameterIndex >= 0
          ? nextQueryParameters[editableParameterIndex]
          : undefined;
      if (editableParameter) {
        editableParameter.name = name;
        editableParameter.value = value;
        usedParameterIndexes.add(editableParameterIndex);
        continue;
      }
      let existingParameterIndex = -1;
      for (let parameterIndex = nextQueryParameters.length - 1; parameterIndex >= 0; parameterIndex -= 1) {
        if (nextQueryParameters[parameterIndex].name === name) {
          existingParameterIndex = parameterIndex;
          break;
        }
      }
      if (
        existingParameterIndex >= 0 &&
        (!previousPath || previousParameterIndex >= 0) &&
        (nextQueryParameters[existingParameterIndex].value === "" || separator >= 0)
      ) {
        nextQueryParameters[existingParameterIndex].value = value;
        usedParameterIndexes.add(existingParameterIndex);
        continue;
      }
      nextQueryParameters.push({ name, required: false, active: true, value });
      usedParameterIndexes.add(nextQueryParameters.length - 1);
    }
  }

  return {
    path: basePath,
    pathParameters: nextPathParameters,
    queryParameters: nextQueryParameters,
  };
}
