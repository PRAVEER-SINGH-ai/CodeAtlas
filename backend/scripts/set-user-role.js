const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const User = require("../src/models/User");

async function main() {
    const [identifier, role] = process.argv.slice(2);
    const normalizedIdentifier = typeof identifier === "string"
        ? identifier.trim().toLowerCase()
        : "";

    if (!normalizedIdentifier || !["user", "admin"].includes(role)) {
        throw new Error(
            "Usage: npm run user:set-role -- <email-or-username> <user|admin>"
        );
    }

    const uri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB_NAME || "codeatlas";

    if (!uri || !uri.trim()) {
        throw new Error("MONGODB_URI is missing. Configure it in backend/.env.");
    }
    if (dbName !== "codeatlas") {
        throw new Error(`Expected MONGODB_DB_NAME=codeatlas, received '${dbName}'.`);
    }

    await mongoose.connect(uri, {
        dbName,
        serverSelectionTimeoutMS: Number(
            process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS || 10000
        )
    });

    if (mongoose.connection.name !== "codeatlas") {
        throw new Error(
            `Connected to unexpected database '${mongoose.connection.name}'.`
        );
    }

    const user = await User.findOne({
        $or: [
            { email: normalizedIdentifier },
            { username: normalizedIdentifier }
        ]
    }).select("_id name username email role isEmailVerified");

    if (!user) {
        throw new Error("No account matches that email or username.");
    }
    if (role === "admin" && !user.isEmailVerified) {
        throw new Error("Only a verified account can be promoted to admin.");
    }

    if (user.role !== role) {
        user.role = role;
        await user.save();
    }

    console.log(
        `Role is now '${user.role}' for ${user.name} (@${user.username}, ${user.email}).`
    );
}

async function run() {
    try {
        await main();
    } catch (error) {
        console.error(error.message || "Could not update user role.");
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            try {
                await mongoose.disconnect();
            } catch (error) {
                console.error(`Database disconnect failed: ${error.message}`);
                process.exitCode = 1;
            }
        }
    }
}

run();
