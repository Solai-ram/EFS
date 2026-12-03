/**
 * Make the departments in the database match the list in src/hospital.js.
 *
 *   npm run sync-departments              preview only, changes nothing
 *   npm run sync-departments -- --apply   add the missing ones and remove the ones not in the list
 *
 * Feedback stores the department as text, so removing a department never changes past submissions.
 * A department added by hand on the admin screen is removed too if it is not in the list.
 */
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { HOSPITAL } from "../src/hospital.js";
import { Department, mongoose } from "../src/models.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/feedbacksystem";
const apply = process.argv.includes("--apply");

async function main() {
  await mongoose.connect(MONGODB_URI);
  const wanted = HOSPITAL.departments.map((d) => d.name);
  const wantedSet = new Set(wanted);
  const existing = await Department.find().select("name").lean();
  const existingSet = new Set(existing.map((d) => d.name));

  const toAdd = wanted.filter((name) => !existingSet.has(name));
  const toRemove = existing.filter((d) => !wantedSet.has(d.name));

  console.log(`In database: ${existing.length}. In list: ${wanted.length}.`);
  console.log(`To add (${toAdd.length}): ${toAdd.join(", ") || "none"}`);
  console.log(`To remove (${toRemove.length}): ${toRemove.map((d) => d.name).join(", ") || "none"}`);

  if (!apply) {
    console.log("Preview only. Run again with --apply to make these changes.");
  } else {
    if (toRemove.length) await Department.deleteMany({ _id: { $in: toRemove.map((d) => d._id) } });
    if (toAdd.length) await Department.insertMany(toAdd.map((name) => ({ name })));
    console.log(`Done. Departments now: ${await Department.countDocuments()}.`);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
