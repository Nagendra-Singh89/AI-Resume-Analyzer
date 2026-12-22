import mongoose from "mongoose";

const analysisSchema = new mongoose.Schema({
  fileName: String,
  email: String,
  phone: String,
  resumeSkills: [String],
  sections: [String],
  matched: [String],
  missing: [String],
  matchPercent: Number,
  atsScore: Number,
  jobDescription: String,
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Analysis", analysisSchema);