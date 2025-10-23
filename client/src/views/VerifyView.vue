<script setup>
import { ref } from 'vue';
import { ethers } from 'ethers';
import CryptoJS from 'crypto-js';
import axios from 'axios';
import ABI from '../abi/abi.json';
import { translateWeb3Error } from '../utils/errorHandler.js';

const CONTRACT_ADDRESS = '0x684c452FDFd4D9449f50ab43ec04a0b0fa4B1e4F';
const BACKEND_BASE_URL = 'http://localhost:3000/api/diplomas';
const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/';

const INFURA_API_KEY = import.meta.env.VITE_INFURA_API_KEY; 
const RPC_URL = `https://polygon-amoy.infura.io/v3/${INFURA_API_KEY}`;

const isLoading = ref(false);
const verificationStatus = ref(null);
const errorMessage = ref('');
const diplomaDetails = ref(null);
const isDragOver = ref(false);

const calculateFileHash = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const fileData = event.target.result;
        const wordArray = CryptoJS.lib.WordArray.create(fileData);
        const hash = CryptoJS.SHA256(wordArray).toString(CryptoJS.enc.Hex);
        resolve('0x' + hash);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
};

const verifyOnBlockchain = async (fileHash) => {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
    
    const result = await contract.getDocument(fileHash);

    if (result && result.timestamp > 0n) { 
      return {
        blockNumber:  result.blockNumber.toString(),
        timestamp:    result.timestamp.toString(),
        exporterInfo: result.exporterInfo,
        ipfsCid:      result.ipfsCid,
      };
    }
    return null;
  } catch (error) {
    throw error;
  }
};

const handleFileSelect = async (event) => {
  event.preventDefault(); 
  const file = event.dataTransfer ? event.dataTransfer.files[0] : event.target.files[0];
  if (!file) return;

  isLoading.value = true;
  verificationStatus.value = null;
  diplomaDetails.value = null;
  errorMessage.value = '';

  try {
    const fileHash = await calculateFileHash(file);
    const blockchainData = await verifyOnBlockchain(fileHash);

    if (blockchainData) {
      const metadata = await fetchDiplomaMetadata(blockchainData.ipfsCid);
      
      diplomaDetails.value = { 
        ...metadata, 
        ...blockchainData,
        fileHash: fileHash.substring(2)
      };
      verificationStatus.value = 'success';
    } else {
      verificationStatus.value = 'failed';
    }
  } catch (error) {
    console.error("Lỗi trong quá trình xác thực:", error);
    errorMessage.value = translateWeb3Error(error);
    verificationStatus.value = 'failed';
  } finally {
    isLoading.value = false;
    if (event.target?.value) {
      event.target.value = '';
    }
  }
};

const fetchDiplomaMetadata = async (ipfsCid) => {
    try {
        const response = await axios.get(`${BACKEND_BASE_URL}/metadata/${ipfsCid}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy metadata từ backend:", error);
        return { studentName: 'Không tìm thấy', major: 'Không tìm thấy', university: 'Không tìm thấy' };
    }
};

const triggerFileInput = () => {
    document.getElementById('file-input').click();
};
</script>

<template>
  <div id="verify-page">
    <section class="py-5 bg-light min-vh-100 d-flex align-items-center">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-lg-8">
            <div class="card shadow-lg p-4 p-md-5">
              <h2 class="text-center mb-4">Xác thực Văn bằng</h2>
              <p class="text-center text-muted mb-5">
                Kéo và thả tệp văn bằng của bạn hoặc nhấp để tải lên. Hệ thống sẽ xác thực tính hợp lệ của văn bằng trên blockchain.
              </p>
              
              <div 
                class="border border-2 border-dashed rounded-3 p-5 text-center"
                :class="{ 'border-primary': !isDragOver, 'border-success bg-light': isDragOver }"
                style="min-height: 200px; cursor: pointer; transition: all 0.2s ease;"
                @dragover.prevent="isDragOver = true"
                @dragleave.prevent="isDragOver = false"
                @drop.prevent="handleFileSelect($event); isDragOver = false"
                @click="triggerFileInput"
              >
                <i class="bi bi-cloud-arrow-up-fill text-primary fs-1 mb-3"></i>
                <p class="fw-bold">Kéo và thả file của bạn vào đây</p>
                <p class="text-muted">hoặc <span class="text-primary text-decoration-underline">nhấp để chọn file</span></p>
                <input type="file" class="d-none" id="file-input" @change="handleFileSelect" accept=".pdf, .jpg, .jpeg, .png">
              </div>

              <div v-if="isLoading" class="progress mt-4">
                <div class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar" style="width: 100%"></div>
              </div>

              <div v-if="verificationStatus" class="mt-4">
                <div v-if="verificationStatus === 'success'" class="alert alert-success d-flex align-items-center" role="alert">
                  <i class="bi bi-patch-check-fill me-2 fs-4"></i>
                  <div><h5 class="alert-heading mb-0">Xác thực thành công!</h5>Văn bằng này hợp lệ và đã được ghi nhận trên Blockchain.</div>
                </div>
                <div v-if="verificationStatus === 'failed'" class="alert alert-danger d-flex align-items-center" role="alert">
                  <i class="bi bi-x-octagon-fill me-2 fs-4"></i>
                  <div><h5 class="alert-heading mb-0">Xác thực thất bại!</h5>{{ errorMessage || 'Văn bằng này không tồn tại hoặc không hợp lệ.' }}</div>
                </div>
              </div>

              <div v-if="verificationStatus === 'success' && diplomaDetails" class="mt-4">
                <div class="card">
                  <div class="card-header bg-primary text-white"><i class="bi bi-file-earmark-person-fill me-2"></i> Thông tin Văn bằng</div>
                  <ul class="list-group list-group-flush">
                    <li class="list-group-item"><strong>Trường:</strong> {{ diplomaDetails.university }}</li>
                    <li class="list-group-item"><strong>Mã sinh viên:</strong> {{ diplomaDetails.studentId }}</li>
                    <li class="list-group-item"><strong>Tên sinh viên:</strong> {{ diplomaDetails.studentName }}</li>
                    <li class="list-group-item"><strong>Ngày sinh:</strong> {{ new Date(diplomaDetails.dob).toLocaleDateString('vi-VN') }}</li>
                    <li class="list-group-item"><strong>Ngành đào tạo:</strong> {{ diplomaDetails.major }}</li>
                    <li class="list-group-item"><strong>GPA:</strong> {{ diplomaDetails.gpa }}</li>
                    <li class="list-group-item"><strong>Tổ chức phát hành văn bằng:</strong> {{ diplomaDetails.exporterInfo }}</li>
                    <li class="list-group-item"><strong>Ngày phát hành:</strong> {{ new Date(Number(diplomaDetails.timestamp) * 1000).toLocaleString('vi-VN') }}</li>
                    </ul>
                  <div class="card-footer text-center">
                    <a :href="`${IPFS_GATEWAY}${diplomaDetails.ipfsCid}`" target="_blank" class="btn btn-success">
                      <i class="bi bi-eye-fill me-2"></i> Xem văn bằng gốc
                    </a>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>