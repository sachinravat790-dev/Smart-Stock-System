import { createInterface } from "node:readline";
import bcrypt from "bcryptjs";
import { databasePool } from "./database.js";

function question(prompt) {
  return new Promise((resolve) => {
    const reader = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    reader.question(prompt, (answer) => {
      reader.close();
      resolve(answer.trim());
    });
  });
}

function hiddenQuestion(prompt) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Run this command from an interactive terminal.");
  }

  return new Promise((resolve, reject) => {
    const input = process.stdin;
    const output = process.stdout;
    let answer = "";
    output.write(prompt);
    input.setRawMode(true);
    input.resume();

    const finish = (error) => {
      input.setRawMode(false);
      input.pause();
      input.off("data", onData);
      output.write("\n");
      if (error) reject(error);
      else resolve(answer);
    };

    const onData = (buffer) => {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("User creation cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          answer = answer.slice(0, -1);
          continue;
        }
        answer += character;
      }
    };

    input.on("data", onData);
  });
}

async function createUser() {
  if (!databasePool) {
    throw new Error("SUPABASE_DB_URL is not configured.");
  }

  const shopId = await selectShop();
  const name = await question("Name: ");
  const email = (await question("Email: ")).toLowerCase();
  const role = (await question("Role (owner/staff): ")).toLowerCase();

  if (!name || name.length > 120) {
    throw new Error("Name must contain between 1 and 120 characters.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error("Enter a valid email address.");
  }
  if (role !== "owner" && role !== "staff") {
    throw new Error("Role must be owner or staff.");
  }

  const password = await hiddenQuestion("Password (hidden): ");
  const confirmation = await hiddenQuestion("Confirm password (hidden): ");
  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error("Password must be at least 12 characters and at most 72 bytes.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await databasePool.query(
    `INSERT INTO public.users (shop_id, name, email, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)`,
    [shopId, name, email, passwordHash, role],
  );
  console.log(`Created ${role} account in the Supabase users table.`);
}

async function resetStaffPassword() {
  if (!databasePool) {
    throw new Error("SUPABASE_DB_URL is not configured.");
  }

  const password = await hiddenQuestion("New Staff password (hidden): ");
  const confirmation = await hiddenQuestion("Confirm new password (hidden): ");
  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error("Password must be at least 12 characters and at most 72 bytes.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const email = (await question("Staff email: ")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error("Enter a valid Staff email address.");
  }
  const result = await databasePool.query(
    `UPDATE public.users
     SET password_hash = $1, updated_at = now()
     WHERE email = $2 AND role = 'staff'
     RETURNING id`,
    [passwordHash, email],
  );
  if (result.rowCount !== 1) {
    throw new Error("No Staff account with that email was changed.");
  }
  console.log("Reset the password hash for the Staff account.");
}

async function selectShop() {
  const result = await databasePool.query(
    "SELECT shop_id, shop_name FROM public.shops ORDER BY shop_name, shop_id",
  );
  if (!result.rowCount) {
    throw new Error("No shop workspaces exist. Create a Shop Account first.");
  }

  console.log("Shop workspaces:");
  result.rows.forEach((shop, index) => {
    console.log(`${index + 1}. ${shop.shop_name}`);
  });
  const selection = Number(await question("Select shop number: "));
  if (!Number.isInteger(selection) || selection < 1 || selection > result.rowCount) {
    throw new Error("Select a valid shop number.");
  }
  return result.rows[selection - 1].shop_id;
}

try {
  const command = process.argv[2];
  if (!command) {
    await createUser();
  } else if (command === "--reset-staff") {
    await resetStaffPassword();
  } else {
    throw new Error("Usage: npm run user:create or npm run user:create -- --reset-staff");
  }
} catch (error) {
  if (error.code === "23505") {
    console.error("An account with this email already exists.");
  } else if (error.code) {
    console.error("Account creation failed with database error:", error.code);
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
} finally {
  await databasePool?.end();
}
