// Stops a production build from any branch other than main, so an old or side
// branch cannot replace the live site and bury newer work.
const { VERCEL_ENV, VERCEL_GIT_COMMIT_REF: branch } = process.env;
if (VERCEL_ENV === "production" && branch !== "main") {
  console.error(`Refusing production build from "${branch || "an unknown branch"}". Merge into main and push instead.`);
  process.exit(1);
}
