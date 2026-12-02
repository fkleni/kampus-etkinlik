import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

try {
  await connectDatabase();

  await Event.deleteMany({});
  await User.deleteMany({});

  // seed user: random password, stored only as a hash
  const randomPassword = crypto.randomBytes(16).toString("hex");
  const seedUser = await User.create({
    name: "Seed User",
    email: "seed@example.com",
    passwordHash: await bcrypt.hash(randomPassword, 10),
  });

  const created = await Event.insertMany(
    seedEvents.map((e) => ({ ...e, owner: seedUser._id }))
  );
  console.log(`${created.length} events added`);
} catch (err) {
  console.error(`Seed failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}