const { verifyAccessToken } = require("../utils/token");
const User = require("../models/User");
const { effectiveRole } = require("../utils/userAccess");

async function protect(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = verifyAccessToken(token);

        const user = await User.findById(decoded.sub)
            .select("_id name username email role isEmailVerified createdAt updatedAt")
            .lean();

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User no longer exists"
            });
        }

        req.user = { ...user, role: effectiveRole(user) };
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token"
        });
    }
}

module.exports = protect;
