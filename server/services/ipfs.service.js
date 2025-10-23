const axios = require("axios");
const FormData = require("form-data");

const uploadToIpfs = async (file) => {
  try {
    const formData = new FormData();
    formData.append("file", file.buffer, { filename: file.originalname });
    const pinataOptions = JSON.stringify({
      cidVersion: 0,
      wrapWithDirectory: false,
    });
    formData.append("pinataOptions", pinataOptions);
    const pinataResponse = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          pinata_api_key: process.env.PINATA_API_KEY,
          pinata_secret_api_key: process.env.PINATA_API_SECRET,
        },
      }
    );

    return pinataResponse.data.IpfsHash;
  } catch (error) {
    console.error("Error calling Pinata API:", error.message);
    throw new Error("Failed to upload file to IPFS");
  }
};

module.exports = { uploadToIpfs };
