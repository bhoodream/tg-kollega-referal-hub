/**
 * Picks the value of a `PUBLIC_*` variable for a server-rendered page.
 *
 * `import.meta.env.PUBLIC_*` is inlined into the bundle at build time, and the
 * CI-built image has no such variables, so the baked value is empty in
 * production. The container receives the real values through the compose
 * environment at runtime, so the runtime value wins; the baked one stays as
 * the fallback for dev builds.
 */
export const resolvePublicVar = (
  runtimeValue: string | undefined,
  bakedValue: string | undefined,
): string | undefined => {
  const runtime = runtimeValue?.trim()
  if (runtime) return runtime

  const baked = bakedValue?.trim()
  if (baked) return baked

  return undefined
}
