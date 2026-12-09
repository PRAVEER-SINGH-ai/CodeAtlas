function effectiveRole(user) {
    return user && user.role === "admin" ? "admin" : "user";
}

function safeUser(user) {
    return {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        about: user.about || "",
        isEmailVerified: Boolean(user.isEmailVerified),
        role: effectiveRole(user)
    };
}

module.exports = { effectiveRole, safeUser };
