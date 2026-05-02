import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Stable composite key so we can round-trip to the JSON catalog without mutating it.
    questionKey: { type: String, required: true, index: true },
    topic: { type: String, required: true },
    pattern: { type: String, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
    name: { type: String, required: true },
    link: { type: String },

    solved: { type: Boolean, default: false },
    solvedAt: { type: Date },
    starred: { type: Boolean, default: false },
    note: { type: String, default: '' },

    // Time-to-solve tracking. `openedAt` is set when the user first opens the
    // question link; `timeTakenMs` is the elapsed time from that moment to the
    // mark-solved action.
    openedAt: { type: Date, default: null },
    timeTakenMs: { type: Number, default: null },

    lastRevisedAt: { type: Date },
    revisionCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

progressSchema.index({ user: 1, questionKey: 1 }, { unique: true });

export default mongoose.model('Progress', progressSchema);
