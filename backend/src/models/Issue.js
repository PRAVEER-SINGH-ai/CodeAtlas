const mongoose = require("mongoose");

const platforms = [
    "codeforces",
    "leetcode",
    "codechef",
    "atcoder",
    "geeksforgeeks",
    "other"
];

const issueSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 120
    },
    platform: {
        type: String,
        required: true,
        enum: platforms,
        lowercase: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 5000
    },
    status: {
        type: String,
        required: true,
        enum: ["pending", "accepted", "rejected", "resolved"],
        default: "pending"
    },
    adminNote: {
        type: String,
        default: "",
        trim: true,
        maxlength: 2000
    }
}, {
    timestamps: true
});

issueSchema.index({ user: 1, createdAt: -1 });
issueSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Issue", issueSchema);
