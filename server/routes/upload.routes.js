const express = require('express');
const multer = require('multer');
const { processDocumentUpload } = require('../services/ipfs.service');

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

router.post('/upload', upload.single('degreeFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Không có file được tải lên' });
    }

    const metadata = {
      studentName: req.body.studentName,
      major: req.body.major,
      university: req.body.university,
      dob: req.body.dob,
      gpa: req.body.gpa,
    };

    const result = await processDocumentUpload(req.file, metadata);

    res.status(200).json({
      message: 'File uploaded, metadata saved, and transaction sent successfully',
      ...result,
    });
  } catch (err) {
    if (err.message === 'EXISTING_DOCUMENT') {
      console.error("❌ Document already exists in the system");
      return res.status(409).json({ message: err.message });
    }
    console.error('❌ Upload process failed:', err);
    res.status(500).json({ error: err.message || 'Upload failed' });
  }
});

module.exports = router;