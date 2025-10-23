<script setup>
import { ref } from 'vue';
import { ethers } from 'ethers';
import axios from 'axios';
import CryptoJS from 'crypto-js';
import { translateWeb3Error } from '../utils/errorHandler.js';
import ABI from '../abi/abi.json';

const CONTRACT_ADDRESS = '0x684c452FDFd4D9449f50ab43ec04a0b0fa4B1e4F';
const BACKEND_BASE_URL = 'http://localhost:3000/api/diplomas';

const studentName = ref('');
const studentId = ref('');
const major = ref('');
const university = ref('');
const dob = ref('');
const gpa = ref('');
const degreeFile = ref(null);
const termsCheck = ref(false);

const isLoading = ref(false);
const statusMessage = ref('');
const txHash = ref('');
const messageType = ref('info');

const resetForm = () => {
  studentName.value = '';
  studentId.value = ''; 
  major.value = '';
  university.value = '';
  dob.value = '';
  gpa.value = '';
  degreeFile.value = null;
  termsCheck.value = false;
  txHash.value = '';

  const fileInput = document.getElementById('degreeFile');
  if (fileInput) {
    fileInput.value = '';
  }
};

const handleFileChange = (event) => {
  degreeFile.value = event.target.files[0];
  statusMessage.value = '';
};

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
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

const handleSubmit = async () => {
  if (!degreeFile.value || !termsCheck.value) {
    statusMessage.value = 'Vui lòng điền đủ thông tin, chọn file và đồng ý điều khoản.';
    messageType.value = 'danger';
    return;
  }

  const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg'];
  if (!allowedTypes.includes(degreeFile.value.type)) {
    statusMessage.value = 'Định dạng file không hợp lệ. Vui lòng chỉ chọn file PDF, PNG, JPEG, hoặc JPG.';
    messageType.value = 'danger';
    document.getElementById('degreeFile').value = '';
    degreeFile.value = null;
    return;
  }

  isLoading.value = true;
  statusMessage.value = 'Bắt đầu quy trình phát hành...';
  messageType.value = 'info';
  txHash.value = '';

  try {
    statusMessage.value = 'Bước 1/4: Đang tính toán hash của văn bằng...';
    const fileHash = await calculateFileHash(degreeFile.value);
    console.log('HASH TÍNH TẠI FRONT-END:', fileHash);
    statusMessage.value = 'Bước 2/4: Đang tải văn bằng lên hệ thống lưu trữ IPFS...';
    const fileFormData = new FormData();
    fileFormData.append('degreeFile', degreeFile.value);

    const uploadResponse = await axios.post(`${BACKEND_BASE_URL}/upload`, fileFormData);
    const { ipfsCid } = uploadResponse.data;
    if (!ipfsCid) throw new Error('Không nhận được IPFS CID từ server.');

    await publishAndSave(fileHash, ipfsCid);

  } catch (error) {
    const vietnameseMessage = translateWeb3Error(error);
    statusMessage.value = `Lỗi: ${vietnameseMessage}`;
    messageType.value = 'danger';
  } finally {
    isLoading.value = false;
  }
};

const publishAndSave = async (fileHash, ipfsCid) => {
  if (typeof window.ethereum === 'undefined') {
    throw new Error('Vui lòng cài đặt và kích hoạt ví MetaMask!');
  }

  statusMessage.value = 'Bước 3/4: Vui lòng xác nhận giao dịch trên ví MetaMask...';

  await window.ethereum.request({ method: 'eth_requestAccounts' });
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

  const tx = await contract.addDocument(fileHash, ipfsCid);
  txHash.value = tx.hash;

  statusMessage.value = `Giao dịch đang được xử lý... Hash: ${tx.hash.substring(0, 10)}...`;
  await tx.wait();

  statusMessage.value = 'Bước 4/4: Giao dịch thành công! Đang lưu thông tin...';

  const metadataToSave = {
    studentName: studentName.value,
    studentId: studentId.value,
    major: major.value,
    university: university.value,
    dob: dob.value,
    gpa: gpa.value,
    fileType: degreeFile.value.type,
    fileHash,
    ipfsCid,
    transactionHash: tx.hash,
  };

  await axios.post(`${BACKEND_BASE_URL}/save-metadata`, metadataToSave);

  statusMessage.value = 'Hoàn tất! Văn bằng đã được phát hành và lưu trữ thành công.';
  messageType.value = 'success';
  resetForm();
};
</script>

<template>
  <div id="upload-page">
    <section class="py-5 bg-light min-vh-100">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-lg-8">
            <div class="card shadow-lg p-4 p-md-5">
              <h2 class="text-center mb-4">Tải lên và Phát hành Văn bằng</h2>
              <p class="text-center text-muted mb-5">Vui lòng nhập thông tin chi tiết và tải lên văn bằng của sinh viên.
              </p>

              <form @submit.prevent="handleSubmit">
                <div class="row g-3">
                  <div class="col-md-6">
                    <label for="studentName" class="form-label">Tên sinh viên</label>
                    <input type="text" class="form-control" id="studentName" v-model="studentName" required>
                  </div>

                  <div class="col-md-6">
                    <label for="studentId" class="form-label">Mã sinh viên</label>
                    <input type="text" class="form-control" id="studentId" v-model="studentId" required>
                  </div>

                  <div class="col-md-6">
                    <label for="major" class="form-label">Ngành đào tạo</label>
                    <input type="text" class="form-control" id="major" v-model="major" required>
                  </div>

                  <div class="col-md-6">
                    <label for="university" class="form-label">Trường</label>
                    <input type="text" class="form-control" id="university" v-model="university" required>
                  </div>

                  <div class="col-md-6">
                    <label for="dob" class="form-label">Ngày sinh</label>
                    <input type="date" class="form-control" id="dob" v-model="dob" required>
                  </div>

                  <div class="col-md-6">
                    <label for="gpa" class="form-label">GPA (/4.0)</label>
                    <input type="number" class="form-control" id="gpa" step="0.01" min="0" max="4" v-model="gpa"
                      required>
                  </div>

                  <div class="col-12 mt-4">
                    <label for="degreeFile" class="form-label">Tải lên văn bằng</label>
                    <input type="file" class="form-control" id="degreeFile" @change="handleFileChange" required
                      accept=".pdf,.png,.jpeg,.jpg">
                    <div class="form-text">Hỗ trợ các định dạng: PDF, PNG, JPEG, JPG.</div>
                  </div>
                </div>

                <div class="form-check mt-4">
                  <input class="form-check-input" type="checkbox" id="termsCheck" v-model="termsCheck" required>
                  <label class="form-check-label" for="termsCheck">
                    Tôi cam đoan thông tin trên là chính xác. Tôi hiểu rằng một khi phát hành văn bằng là không thể thay
                    đổi.
                  </label>
                </div>

                <div v-if="statusMessage" class="alert mt-4" :class="`alert-${messageType}`" role="alert">
                  <div v-if="isLoading" class="spinner-border spinner-border-sm me-2" role="status">
                    <span class="visually-hidden">Loading...</span>
                  </div>
                  {{ statusMessage }}
                  <div v-if="txHash" class="mt-2 small">
                    <a :href="`https://amoy.polygonscan.com/tx/${txHash}`" target="_blank" rel="noopener noreferrer">Xem
                      giao dịch trên Explorer</a>
                  </div>
                </div>

                <div class="d-grid gap-2 mt-4">
                  <button type="submit" class="btn btn-primary btn-lg" :disabled="isLoading">
                    {{ isLoading ? 'Đang xử lý...' : 'Phát hành Văn bằng' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>

    <footer class="bg-dark text-white-50 py-4 mt-auto">
      <div class="container text-center">
        <p class="mb-0">&copy; 2025 EduChain. All rights reserved.</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
#upload-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.btn:disabled {
  cursor: not-allowed;
}
</style>