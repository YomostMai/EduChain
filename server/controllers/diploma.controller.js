const Diploma = require("../models/diploma.model");
const Exporter = require("../models/exporter.model");
const crypto = require("crypto");
const { uploadToIpfs } = require("../services/ipfs.service");

exports.handleIpfsUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "Không có file nào được tải lên." });
    }
    const hashFromBackend =
      "0x" + crypto.createHash("sha256").update(req.file.buffer).digest("hex");
    console.log("HASH TÍNH TẠI BACK-END:", hashFromBackend);

    const ipfsCid = await uploadToIpfs(req.file);

    res.status(200).json({
      message: "File uploaded to IPFS successfully!",
      ipfsCid: ipfsCid,
    });
  } catch (error) {
    console.error("❌ IPFS Upload Controller Error:", error.message);
    res.status(500).json({ message: "Server error during IPFS upload." });
  }
};

exports.saveMetadata = async (req, res) => {
  try {
    const {
      studentName,
      studentId,
      major,
      university,
      dob,
      gpa,
      fileType,
      fileHash,
      ipfsCid,
      transactionHash,
    } = req.body;

    if (!transactionHash || !fileHash || !ipfsCid) {
      return res
        .status(400)
        .json({
          message:
            "Thiếu thông tin transaction hash, file hash, hoặc IPFS CID.",
        });
    }

    const newDiploma = new Diploma({
      studentName,
      studentId,
      major,
      university,
      dob,
      gpa,
      fileType,
      fileHash,
      ipfsCid,
      transactionHash,
    });

    await newDiploma.save();

    res.status(201).json({
      message: "Metadata đã được lưu thành công!",
      data: newDiploma,
    });
  } catch (error) {
    if (error.code === 11000) {
      console.error("❌ Attempt to save duplicate diploma data.");
      return res
        .status(409)
        .json({ message: "Văn bằng này đã được lưu trữ trước đó." });
    }
    console.error("❌ Save Metadata Controller Error:", error.message);
    res.status(500).json({ message: "Lỗi server khi lưu thông tin." });
  }
};

exports.getAllExporters = async (req, res) => {
  try {
    const exporters = await Exporter.find({}).sort({ createdAt: -1 });
    res.status(200).json(exporters);
  } catch (error) {
    console.error("❌ Get Exporters Error:", error);
    res.status(500).json({ message: "Lỗi khi lấy danh sách Exporter." });
  }
};

exports.createOrUpdateExporter = async (req, res) => {
  try {
    const { address, info, isActive } = req.body;

    if (!address || !info) {
      return res
        .status(400)
        .json({ message: "Thiếu địa chỉ hoặc thông tin Exporter." });
    }

    const updatedExporter = await Exporter.findOneAndUpdate(
      { address: address.toLowerCase() },
      {
        info: info,
        isActive: isActive,
      },
      {
        upsert: true,
        new: true,
      }
    );

    res.status(200).json({
      message: "Exporter đã được cập nhật thành công trong DB!",
      data: updatedExporter,
    });
  } catch (error) {
    console.error("❌ Create/Update Exporter Error:", error);
    res.status(500).json({ message: "Lỗi khi cập nhật Exporter vào DB." });
  }
};

exports.getMetadataByCid = async (req, res) => {
  try {
    const { ipfsCid } = req.params;

    const diploma = await Diploma.findOne({ ipfsCid: ipfsCid });

    if (diploma) {
      return res.status(200).json(diploma);
    }

    return res
      .status(404)
      .json({ message: "Không tìm thấy thông tin văn bằng." });
  } catch (error) {
    console.error("Lỗi khi lấy metadata:", error);
    return res.status(500).json({ message: "Lỗi máy chủ nội bộ." });
  }
};

exports.getUniversities = async (req, res) => {
    try {
        const universities = await Diploma.distinct('university');
        res.status(200).json(universities);
    } catch (error) {
        res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
};

exports.searchPublic = async (req, res) => {
  try {
    const { studentId, university } = req.body;
    if (!studentId || !university) {
      return res.status(400).json({ message: 'Vui lòng cung cấp đủ thông tin.' });
    }

    const diplomas = await Diploma.find({ 
      studentId: { $regex: new RegExp(`^${studentId.trim()}$`, 'i') }, 
      university: { $regex: new RegExp(`^${university.trim()}$`, 'i') }
    });

    if (diplomas && diplomas.length > 0) {
      const summaries = diplomas.map(diploma => ({
        _id: diploma._id,
        studentName: diploma.studentName.replace(/(?<=.)./g, '*'),
        major: diploma.major,
        university: diploma.university
      }));
      return res.status(200).json(summaries);
    }
    
    return res.status(404).json({ message: 'Không tìm thấy văn bằng nào khớp.' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
  }
};

exports.unlockDetails = async (req, res) => {
  try {
    const { _id, studentName, dob } = req.body;
    if (!_id || !studentName || !dob) {
      return res.status(400).json({ message: 'Vui lòng cung cấp đủ thông tin.' });
    }
    console.log(_id, studentName, dob);
    const nameRegex = new RegExp(`^${studentName.trim()}$`, 'i');
    const diploma = await Diploma.findOne({ 
      _id: _id,
      studentName: { $regex: nameRegex },
      dob: dob
    });

    if (diploma) {
      return res.status(200).json(diploma);
    }
    
    return res.status(403).json({ message: 'Thông tin mở khóa không chính xác.' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
  }
};