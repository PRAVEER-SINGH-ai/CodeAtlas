const mongoose = require("mongoose");

const studyListItemSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    url: {
        type: String,
        default: null,
        trim: true,
        maxlength: 300
    },
    difficulty: {
        type: String,
        enum: ["Easy", "Medium", "Hard"],
        default: "Medium"
    },
    solved: {
        type: Boolean,
        default: false
    }
}, { _id: true });

const studyListSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PlatformAccount",
        required: true,
        index: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },
    description: {
        type: String,
        default: "",
        trim: true,
        maxlength: 240
    },
    externalUrl: {
        type: String,
        default: null,
        trim: true,
        maxlength: 300
    },
    items: {
        type: [studyListItemSchema],
        default: []
    }
}, { timestamps: true });

studyListSchema.index({ user: 1, account: 1, createdAt: -1 });

module.exports = mongoose.model("StudyList", studyListSchema);
