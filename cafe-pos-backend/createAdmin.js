
require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcryptjs");
const sequelize = require("./config/db");
const User = require("./models/User");

// Load the application's other models before syncing the database.
require("./models");
require("./models/Cart");
require("./models/License");

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;

    if (!input.isTTY || typeof input.setRawMode !== "function") {
      const rl = readline.createInterface({
        input,
        output: process.stdout,
      });

      rl.question(question + " (input will be visible): ", (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    process.stdout.write(question);

    let password = "";

    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };

    const onData = (key) => {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Setup cancelled"));
        return;
      }

      if (key === "\r" || key === "\n") {
        cleanup();
        resolve(password);
        return;
      }

      if (key === "\u007f" || key === "\b") {
        password = password.slice(0, -1);
        process.stdout.write("\b \b");
        return;
      }

      if (key >= " ") {
        password += key;
        process.stdout.write("*");
      }
    };

    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    input.on("data", onData);
  });
}

async function createAdmin() {
  try {
    const name = await ask("Admin name: ");
    const username = await ask("Admin username: ");

    if (!name || !username) {
      throw new Error("Name and username are required.");
    }

    const password = await askHidden("Admin password: ");
    const confirmation = await askHidden("Confirm password: ");

    if (password.length < 9) {
      throw new Error("Password must contain at least 9 characters.");
    }

    if (password !== confirmation) {
      throw new Error("Passwords do not match.");
    }

    await sequelize.authenticate();
    console.log("MySQL connection successful.");

    await sequelize.sync({ alter: false });
    console.log("Database tables synchronized.");

    const existingAdmin = await User.findOne({
      where: { role: "admin" },
    });

    if (existingAdmin) {
      throw new Error("An administrator account already exists.");
    }

    const existingUser = await User.findOne({
      where: { username },
    });

    if (existingUser) {
      throw new Error("This username is already in use.");
    }

    const hashedPassword = await bcrypt.hash(password, 9);

    await User.create({
      name,
      username,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Administrator account created successfully.");
    console.log("You can now use your admin username to log in.");
  } catch (error) {
    console.error("Admin setup failed:", error.message);
  } finally {
    await sequelize.close();
  }
}

createAdmin();
