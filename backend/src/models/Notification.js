const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    type: {
        type: String,
        enum: [
            "contest_reminder",
            "account_sync",
            "system",
            "achievement",
            "feedback_update"
        ],
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    message: {
        type: String,
        required: true,
        maxlength: 1000
    },
    data: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    readAt: {
        type: Date,
        default: null
    },
    dedupeKey: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });

// Dedupe keys are unique per user, not globally.
notificationSchema.index(
    { user: 1, dedupeKey: 1 },
    {
        unique: true,
        partialFilterExpression: {
            dedupeKey: { $type: "string" }
        }
    }
);

module.exports = mongoose.model("Notification", notificationSchema);
