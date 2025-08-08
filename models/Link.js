import mongoose from 'mongoose';

const linkSchema = new mongoose.Schema({
    originalUrl: {
        type: String,
        required: true,
        trim: true
    },
    shortCode: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        minlength: 3,
        maxlength: 20
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    clicks: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    expiresAt: {
        type: Date
    }
}, {
    timestamps: true
});

linkSchema.index({ shortCode: 1 });
linkSchema.index({ user: 1 });
linkSchema.index({ createdAt: -1 });

linkSchema.virtual('shortUrl').get(function () {
    return `${process.env.BASE_URL || 'http://localhost:3000'}/${this.shortCode}`;
});

linkSchema.set('toJSON', { virtuals: true });
linkSchema.set('toObject', { virtuals: true });

export const Link = mongoose.model('Link', linkSchema); 