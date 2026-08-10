export function requestMethodColor(method: string) {
  switch (method.toUpperCase()) {
    case "GET":
      return "bg-emerald-500/15 text-emerald-400";
    case "POST":
      return "bg-sky-500/15 text-sky-400";
    case "PUT":
      return "bg-amber-500/15 text-amber-400";
    case "PATCH":
      return "bg-violet-500/15 text-violet-400";
    case "DELETE":
      return "bg-red-500/15 text-red-400";
    default:
      return "bg-slate-500/15 text-slate-400";
  }
}
