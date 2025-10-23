const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ExporterSchema = new Schema({
    address: { type: String, required: true, unique: true, lowercase: true, index: true },
    info: { type: String, required: true },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Exporter', ExporterSchema);