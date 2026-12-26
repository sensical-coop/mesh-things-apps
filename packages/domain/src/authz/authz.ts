/** `operator` is an owner who may also bridge remote brokers in as sources. */
export type Role = "owner" | "operator" | "staff" | "superuser";

/** What a permission check needs of the caller; the web's `me` fits. */
export type Principal = { id: string; role: Role; isActive: boolean };

export type Owned = { ownerId: string };

/** Inverse of the HTTP flags: a superuser outranks staff, which outranks the operator flag. */
export function roleFromFlags(flags: { isSuperuser: boolean; isStaff: boolean; role: "member" | "operator" }): Role {
  if (flags.isSuperuser) {
    return "superuser";
  }
  if (flags.isStaff) {
    return "staff";
  }
  return flags.role === "operator" ? "operator" : "owner";
}

export function canWriteMesh(actor: Principal, mesh: Owned): boolean {
  if (!actor.isActive) {
    return false;
  }
  return actor.role === "superuser" || mesh.ownerId === actor.id;
}

/** A blueprint as far as access is concerned: its owner (null once deleted while in use) and the public flag. */
export type Shareable = { ownerId: string | null; isPublic: boolean };

/** Its owner; a blueprint whose owner was deleted is left to superusers. */
export function canWriteBlueprint(actor: Principal, blueprint: Shareable): boolean {
  if (!actor.isActive) {
    return false;
  }
  return actor.role === "superuser" || (blueprint.ownerId !== null && blueprint.ownerId === actor.id);
}

export function canAttachBlueprint(actor: Principal, blueprint: Shareable, meshOwnerId: string): boolean {
  return actor.role === "superuser" || blueprint.isPublic || blueprint.ownerId === meshOwnerId;
}

/** Sources and sinks open connections from shared infrastructure: operators and superusers only. */
export function canManageSources(actor: Principal): boolean {
  return actor.isActive && (actor.role === "operator" || actor.role === "superuser");
}

/** The archive itself: superusers, or the mesh's owner while an operator. */
export function canReadArchive(actor: Principal, mesh: Owned): boolean {
  if (!actor.isActive) {
    return false;
  }
  return actor.role === "superuser" || (actor.role === "operator" && mesh.ownerId === actor.id);
}

/** Only a plain owner asks for the operator role; operators and superusers already have it. */
export function canRequestOperator(actor: Principal): boolean {
  return actor.isActive && actor.role === "owner";
}

export function canDecideOperatorRequests(actor: Principal): boolean {
  return actor.isActive && actor.role === "superuser";
}

/** Superusers are never held to a plan, so only the other roles ask for one. */
export function canRequestPlan(actor: Principal): boolean {
  return actor.isActive && actor.role !== "superuser";
}

export function canDecidePlanRequests(actor: Principal): boolean {
  return actor.isActive && actor.role === "superuser";
}

export function canSeeDataDeletions(actor: Principal): boolean {
  return actor.isActive && actor.role === "superuser";
}
