const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: Number.isInteger
    },
    review: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 3000
    }
}, {
    timestamps: true
});

reviewSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
