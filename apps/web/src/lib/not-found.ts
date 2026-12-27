import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { readApiError } from "./api-errors.ts";

const uuid = z.uuid();

/** A detail route's `beforeLoad`: a param that can't be an id never reaches the API. It is the check the generated request validator runs on `{…_id}` path params. */
export function requireUuid(value: string): void {
  if (!uuid.safeParse(value).success) {
    throw notFound();
  }
}

export function isNotFoundError(error: unknown): boolean {
  return readApiError(error).status === 404;
}
