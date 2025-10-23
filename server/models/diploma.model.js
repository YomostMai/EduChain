const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DiplomaSchema = new Schema(
  {
    studentName: { type: String, required: true },
    major: { type: String, required: true },
    university: { type: String, required: true },
    dob: { type: String, required: true },
    gpa: { type: Number, required: true },
    studentId: { type: String, required: true },
    fileType: { type: String, required: true },
    ipfsCid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    fileHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    transactionHash: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Diploma", DiplomaSchema);
