const express = require('express');
const multer = require('multer');
const diplomaController = require('../controllers/diploma.controller');

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post('/upload', upload.single('degreeFile'), diplomaController.handleIpfsUpload);
router.get('/metadata/:ipfsCid', diplomaController.getMetadataByCid);
router.post('/save-metadata', diplomaController.saveMetadata);

router.get('/exporters', diplomaController.getAllExporters);
router.post('/exporters', diplomaController.createOrUpdateExporter);

router.get('/universities', diplomaController.getUniversities);
router.post('/search-public', diplomaController.searchPublic);
router.post('/unlock', diplomaController.unlockDetails);

module.exports = router;