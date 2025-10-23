<script setup>
import { ref, onMounted } from 'vue';
import { ethers } from 'ethers';
import axios from 'axios';
import ABI from '../../abi/abi.json';
import { translateWeb3Error } from '../../utils/errorHandler.js';

const CONTRACT_ADDRESS = '0x684c452FDFd4D9449f50ab43ec04a0b0fa4B1e4F';
const BACKEND_API_URL = 'http://localhost:3000/api/diplomas';

const isOwner = ref(false);
const isLoading = ref(true);
const isSubmitting = ref(false);
const exportersList = ref([]);
const statusMessage = ref('');
const messageType = ref('');

const addAddress = ref('');
const addInfo = ref('');

let contract;
let signer;

onMounted(async () => {
  await connectAndVerifyOwner();
  if (isOwner.value) {
    await fetchExporters();
  }
});

const connectAndVerifyOwner = async () => {
  isLoading.value = true;
  try {
    if (typeof window.ethereum === 'undefined') throw new Error('Vui lòng cài đặt ví MetaMask!');
    
    const provider = new ethers.BrowserProvider(window.ethereum);
    signer = await provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    const currentUser = await signer.getAddress();
    const contractOwner = await contract.owner();
    isOwner.value = currentUser.toLowerCase() === contractOwner.toLowerCase();
    
  } catch (error) {
    handleError(error, 'Lỗi kết nối hoặc xác thực');
  } finally {
    isLoading.value = false;
  }
};

const fetchExporters = async () => {
  try {
    const response = await axios.get(`${BACKEND_API_URL}/exporters`);
    exportersList.value = response.data;
  } catch (error) {
    handleError(error, "Không thể tải danh sách Exporter");
  }
};

const syncExporterToBackend = async (exporterData) => {
    await axios.post(`${BACKEND_API_URL}/exporters`, exporterData);
};

const handleAddNewExporter = async () => {
  if (!addAddress.value || !addInfo.value) {
    setStatus('Vui lòng nhập địa chỉ và thông tin.', 'warning');
    return;
  }
  
  isSubmitting.value = true;
  setStatus('Bước 1/2: Gửi giao dịch lên Blockchain...', 'info');

  try {
    const tx = await contract.addExporter(addAddress.value, addInfo.value);
    const receipt = await tx.wait();
    
    setStatus('Bước 2/2: Giao dịch thành công! Đang đồng bộ với database...', 'info');
    await syncExporterToBackend({
      address: addAddress.value,
      info: addInfo.value,
      blockNumber: receipt.blockNumber,
      isActive: true
    });

    setStatus(`Thêm Exporter mới thành công!`, 'success');
    addAddress.value = '';
    addInfo.value = '';
    await fetchExporters();
  } catch (error) {
    handleError(error, 'Thêm mới thất bại');
  } finally {
    isSubmitting.value = false;
  }
};

const toggleExporterStatus = async (exporter) => {
  isSubmitting.value = true;
  const isDeactivating = exporter.isActive;
  const action = isDeactivating ? 'Thu hồi quyền' : 'Kích hoạt lại';
  setStatus(`Bước 1/2: Đang gửi giao dịch ${action} lên Blockchain...`, 'info');

  try {
    let tx;
    if (isDeactivating) {
      tx = await contract.removeExporter(exporter.address);
    } else {
      tx = await contract.reactivateExporter(exporter.address);
    }
    await tx.wait();

    setStatus(`Bước 2/2: Giao dịch thành công! Đang đồng bộ trạng thái...`, 'info');
    await syncExporterToBackend({
      address: exporter.address,
      info: exporter.info, 
      isActive: !isDeactivating
    });

    setStatus(`${action} thành công!`, 'success');
    await fetchExporters();
  } catch (error) {
    handleError(error, `${action} thất bại`);
  } finally {
    isSubmitting.value = false;
  }
};


const setStatus = (message, type) => {
    statusMessage.value = message;
    messageType.value = type;
};
const handleError = (error, prefix = 'Lỗi') => {
    const vietnameseMessage = translateWeb3Error(error);
    setStatus(`${prefix}: ${vietnameseMessage}`, 'danger');
    console.error(prefix, error);
};
</script>

<template>
  <div class="container">
    <h1 class="mb-4 mt-4">Quản lý Nhà phát hành (Exporter)</h1>

    <div v-if="isLoading" class="text-center my-5">
      <div class="spinner-border" role="status"><span class="visually-hidden">Loading...</span></div>
      <p class="mt-2">Đang kiểm tra quyền truy cập...</p>
    </div>

    <div v-if="!isLoading && isOwner">
      <div class="card mb-4">
        <div class="card-header">
          <h5 class="mb-0"><i class="bi bi-person-plus-fill me-2"></i> Thêm Exporter mới</h5>
        </div>
        <div class="card-body">
          <form @submit.prevent="handleAddNewExporter" class="row g-3 align-items-end">
            <div class="col-md-5">
              <label for="addAddress" class="form-label">Địa chỉ ví</label>
              <input type="text" class="form-control" id="addAddress" v-model="addAddress" required placeholder="0x..." pattern="^0x[a-fA-F0-9]{40}$" title="Vui lòng nhập một địa chỉ Ethereum hợp lệ bắt đầu bằng 0x.">
            </div>
            <div class="col-md-5">
              <label for="addInfo" class="form-label">Thông tin (Tên trường, tổ chức)</label>
              <input type="text" class="form-control" id="addInfo" v-model="addInfo" required>
            </div>
            <div class="col-md-2">
              <button type="submit" class="btn btn-primary w-100" :disabled="isSubmitting">Thêm mới</button>
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h5 class="mb-0"><i class="bi bi-list-ul me-2"></i> Danh sách toàn bộ Exporter</h5>
        </div>
        <div class="card-body">
          <div v-if="statusMessage" :class="['alert', `alert-${messageType}`]">{{ statusMessage }}</div>
          
          <div class="table-responsive">
            <table class="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Thông tin</th>
                  <th>Địa chỉ</th>
                  <th class="text-center">Trạng thái</th>
                  <th class="text-center">Hành động</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!exportersList || exportersList.length === 0">
                  <td colspan="4" class="text-center text-muted py-3">Chưa có Exporter nào.</td>
                </tr>
                <tr v-for="exporter in exportersList" :key="exporter.address">
                  <td><strong>{{ exporter.info }}</strong></td>
                  <td class="font-monospace small">{{ exporter.address }}</td>
                  <td class="text-center">
                    <span v-if="exporter.isActive" class="badge bg-success">Đang hoạt động</span>
                    <span v-else class="badge bg-secondary">Đã thu hồi</span>
                  </td>
                  <td class="text-center">
                    <button v-if="exporter.isActive" @click="toggleExporterStatus(exporter)" class="btn btn-danger btn-sm" :disabled="isSubmitting">
                      <i class="bi bi-x-circle me-1"></i> Thu hồi
                    </button>
                    <button v-else @click="toggleExporterStatus(exporter)" class="btn btn-success btn-sm" :disabled="isSubmitting">
                      <i class="bi bi-check-circle me-1"></i> Cấp lại quyền
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div v-if="!isLoading && !isOwner" class="alert alert-danger text-center">
      <h4><i class="bi bi-exclamation-triangle-fill me-2"></i> Truy cập bị từ chối</h4>
      <p>Chỉ có Owner của contract mới có thể truy cập chức năng này.</p>
    </div>
  </div>
</template>