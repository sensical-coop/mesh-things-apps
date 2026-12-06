import { describe, expect, it } from "vitest";
import {
  canAttachBlueprint,
  canDecideOperatorRequests,
  canManageSources,
  canReadArchive,
  canRequestOperator,
  canSeeDataDeletions,
  canWriteBlueprint,
  canWriteMesh,
  roleFromFlags,
} from "../../src/authz/authz.ts";
import type { Principal, Role } from "../../src/authz/authz.ts";

const actor = (role: Role, id = "ada"): Principal => ({ id, role, isActive: true });
const hill = { ownerId: "ada" };

describe("authz", () => {
  it("lets an owner and a superuser write a mesh, nobody else, nobody inactive", () => {
    expect(canWriteMesh(actor("owner"), hill)).toBe(true);
    expect(canWriteMesh(actor("superuser", "admin"), hill)).toBe(true);
    expect(canWriteMesh(actor("staff", "pat"), hill)).toBe(false);
    expect(canWriteMesh(actor("owner", "bo"), hill)).toBe(false);
    expect(canWriteMesh({ ...actor("owner"), isActive: false }, hill)).toBe(false);
  });

  it("lets an operator and a superuser manage sources", () => {
    expect(canManageSources(actor("operator", "op"))).toBe(true);
    expect(canManageSources(actor("superuser", "admin"))).toBe(true);
    expect(canManageSources(actor("owner"))).toBe(false);
    expect(canManageSources(actor("staff", "pat"))).toBe(false);
    expect(canManageSources({ ...actor("operator", "op"), isActive: false })).toBe(false);
  });

  it("lets only a plain owner request the operator role, and only a superuser decide", () => {
    expect(canRequestOperator(actor("owner"))).toBe(true);
    expect(canRequestOperator(actor("operator", "op"))).toBe(false);
    expect(canRequestOperator(actor("superuser", "admin"))).toBe(false);
    expect(canDecideOperatorRequests(actor("superuser", "admin"))).toBe(true);
    expect(canDecideOperatorRequests(actor("staff", "pat"))).toBe(false);
  });

  it("shows the deletion schedule to superusers only", () => {
    expect(canSeeDataDeletions(actor("superuser", "admin"))).toBe(true);
    expect(canSeeDataDeletions(actor("staff", "pat"))).toBe(false);
    expect(canSeeDataDeletions(actor("operator", "op"))).toBe(false);
  });

  it("reads the archive as the mesh's operator owner or a superuser", () => {
    const opMesh = { ownerId: "op" };
    expect(canReadArchive(actor("operator", "op"), opMesh)).toBe(true);
    expect(canReadArchive(actor("operator", "other"), opMesh)).toBe(false);
    expect(canReadArchive(actor("superuser", "admin"), opMesh)).toBe(true);
    expect(canReadArchive(actor("staff", "pat"), opMesh)).toBe(false);
    expect(canReadArchive(actor("owner"), hill)).toBe(false);
    expect(canReadArchive({ ...actor("operator", "op"), isActive: false }, opMesh)).toBe(false);
  });

  it("writes a blueprint as its owner, or a superuser when the owner is gone", () => {
    expect(canWriteBlueprint(actor("owner"), { ownerId: "ada", isPublic: false })).toBe(true);
    expect(canWriteBlueprint(actor("owner"), { ownerId: "bo", isPublic: true })).toBe(false);
    expect(canWriteBlueprint(actor("owner"), { ownerId: null, isPublic: true })).toBe(false);
    expect(canWriteBlueprint(actor("superuser", "admin"), { ownerId: null, isPublic: false })).toBe(true);
  });

  it("attaches a public blueprint, or the mesh owner's", () => {
    expect(canAttachBlueprint(actor("owner"), { ownerId: "bo", isPublic: true }, "ada")).toBe(true);
    expect(canAttachBlueprint(actor("owner"), { ownerId: "ada", isPublic: false }, "ada")).toBe(true);
    expect(canAttachBlueprint(actor("owner"), { ownerId: "bo", isPublic: false }, "ada")).toBe(false);
  });

  it("reads a role from the HTTP flags: superuser over staff over operator", () => {
    expect(roleFromFlags({ isSuperuser: true, isStaff: true, role: "operator" })).toBe("superuser");
    expect(roleFromFlags({ isSuperuser: false, isStaff: true, role: "operator" })).toBe("staff");
    expect(roleFromFlags({ isSuperuser: false, isStaff: false, role: "operator" })).toBe("operator");
    expect(roleFromFlags({ isSuperuser: false, isStaff: false, role: "member" })).toBe("owner");
  });
});
