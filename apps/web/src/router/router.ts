export const routes = Object.freeze({
  home: "/",
  docs: "/docs",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyPending: "/verify-pending",
  verifyEmail: "/verify-email",
  terms: "/terms",
  dpa: "/dpa",
  console: "/console",
  meshes: "/console/meshes",
  mesh: "/console/meshes/$meshId",
  devices: "/console/devices",
  device: "/console/devices/$deviceUuid",
  alarms: "/console/alarms",
  blueprints: "/console/blueprints",
  blueprint: "/console/blueprints/$blueprintId",
  sources: "/console/sources",
  sinks: "/console/sinks",
  archive: "/console/archive",
  csvDownloads: "/console/csv-downloads",
  operatorRequests: "/console/operator-requests",
  operatorRequest: "/console/operator-requests/$requestId",
  planRequests: "/console/plan-requests",
  dataDeletions: "/console/data-deletions",
  profile: "/console/profile",
} as const);

/** A console page's path as its route declares it: relative to `routes.console`. */
export function consolePath<Path extends string>(route: `/console/${Path}`): Path {
  return route.slice(`${routes.console}/`.length) as Path;
}

export function href(path: string, params: Record<string, string>): string {
  return path.replaceAll(/\$([A-Za-z0-9_]+)/g, (_, name: string) => params[name] ?? `$${name}`);
}
