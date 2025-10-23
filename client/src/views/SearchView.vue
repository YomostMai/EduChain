<script setup>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';

const BACKEND_BASE_URL = 'http://localhost:3000/api/diplomas';
const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/';

const universities = ref([]);
const searchStudentId = ref('');
const searchUniversity = ref('');

const unlockName = ref('');
const unlockDob = ref('');

const summaryResults = ref([]); 
const selectedDiplomaForUnlock = ref(null);
const fullResult = ref(null);
const isLoading = ref(false);
const statusMessage = ref('');
const messageType = ref('info');

onMounted(async () => {
  try {
    const response = await axios.get(`${BACKEND_BASE_URL}/universities`);
    universities.value = response.data;
  } catch (error) {
    setStatus('Không thể tải danh sách các trường đại học.', 'danger');
  }
});

const handleInitialSearch = async () => {
  isLoading.value = true;
  summaryResults.value = [];
  selectedDiplomaForUnlock.value = null;
  fullResult.value = null;
  setStatus('Đang tìm kiếm...', 'info');

  try {
    const response = await axios.post(`${BACKEND_BASE_URL}/search-public`, {
      studentId: searchStudentId.value,
      university: searchUniversity.value,
    });
    summaryResults.value = response.data;
    setStatus('', '');
  } catch (error) {
    const defaultMessage = 'Không tìm thấy văn bằng nào khớp với thông tin bạn cung cấp.';
    handleError(error, defaultMessage);
  } finally {
    isLoading.value = false;
  }
};

const handleUnlockDetails = async () => {
  isLoading.value = true;
  fullResult.value = null;
  setStatus('Đang xác thực thông tin mở khóa...', 'info');

  try {
    const response = await axios.post(`${BACKEND_BASE_URL}/unlock`, {
      _id: selectedDiplomaForUnlock.value._id, 
      studentName: unlockName.value,
      dob: unlockDob.value,
    });
    fullResult.value = response.data;
    selectedDiplomaForUnlock.value = null;
    summaryResults.value = [];
    setStatus('Mở khóa thành công!', 'success');
  } catch (error) {
    const defaultMessage = 'Thông tin mở khóa không chính xác. Vui lòng thử lại.';
    handleError(error, defaultMessage);
  } finally {
    isLoading.value = false;
  }
};

const startUnlockProcess = (diploma) => {
    selectedDiplomaForUnlock.value = diploma;
    fullResult.value = null;
    setStatus('', '');
};

const setStatus = (message, type) => {
  statusMessage.value = message;
  messageType.value = type;
};

const handleError = (error, defaultMessage) => {
  const message = error.response?.data?.message || defaultMessage;
  setStatus(message, 'danger');
};

const ipfsLink = computed(() => {
    if (fullResult.value && fullResult.value.ipfsCid) {
        return `${IPFS_GATEWAY}${fullResult.value.ipfsCid}`;
    }
    return '#';
});

// const suggestedFilename = computed(() => {
//     if (fullResult.value) {
//         const name = fullResult.value.studentName.replace(/\s+/g, '');
//         let extension = '.dat';
//         const fileType = fullResult.value.fileType;

//         if (fileType === 'application/pdf') {
//             extension = '.pdf';
//         } else if (fileType === 'image/png') {
//             extension = '.png';
//         } else if (fileType === 'image/jpeg') {
//             extension = '.jpg';
//         }
        
//         return `VanBang_${fullResult.value.studentId}_${name}${extension}`;
//     }
//     return 'van-bang.dat';
// });

// const handleDownload = async () => {
//     if (!fullResult.value) return;

//     isDownloading.value = true;
//     setStatus('Đang chuẩn bị tệp để tải về...', 'info');

//     try {
//         const response = await axios.get(ipfsLink.value, {
//             responseType: 'blob'
//         });
        
//         const url = window.URL.createObjectURL(new Blob([response.data]));

//         const link = document.createElement('a');
//         link.href = url;
//         link.setAttribute('download', suggestedFilename.value);
        
//         document.body.appendChild(link);
//         link.click();
//         document.body.removeChild(link);

//         window.URL.revokeObjectURL(url);
        
//         setStatus('Tệp đã sẵn sàng để tải về!', 'success');

//     } catch (error) {
//         console.error("Lỗi khi tải file:", error);
//         setStatus('Tải file thất bại. Vui lòng thử lại.', 'danger');
//     } finally {
//         isDownloading.value = false;
//     }
// };

</script>

<template>
  <div class="container my-5">
    <div class="row justify-content-center">
      <div class="col-lg-8">
        <div class="card shadow-lg p-4 p-md-5">

          <h2 class="text-center mb-4">Tra cứu Văn bằng</h2>
          <p class="text-center text-muted mb-5" v-if="!summaryResult && !fullResult">
            Vui lòng chọn trường và nhập mã sinh viên để bắt đầu tra cứu.
          </p>

          <!-- Form 1 -->
          <form @submit.prevent="handleInitialSearch" v-if="!summaryResult && !fullResult">
            <div class="mb-3">
              <label for="searchUniversity" class="form-label">Trường / Tổ chức phát hành</label>
              <select class="form-select" id="searchUniversity" v-model="searchUniversity" required>
                <option disabled value="">Vui lòng chọn trường</option>
                <option v-for="uni in universities" :key="uni" :value="uni">{{ uni }}</option>
              </select>
            </div>
            <div class="mb-3">
              <label for="searchStudentId" class="form-label">Mã sinh viên</label>
              <input type="text" class="form-control" id="searchStudentId" v-model="searchStudentId" required>
            </div>
            <div class="d-grid">
              <button type="submit" class="btn btn-primary" :disabled="isLoading">
                <span v-if="isLoading" class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                {{ isLoading ? 'Đang tìm...' : 'Tìm kiếm' }}
              </button>
            </div>
          </form>

 <div v-if="summaryResults.length > 0 && !selectedDiplomaForUnlock" class="mt-4">
            <h4>Kết quả tìm kiếm</h4>
            <p>Đã tìm thấy {{ summaryResults.length }} văn bằng khớp với thông tin. Vui lòng chọn văn bằng bạn muốn xem:</p>
            <div class="list-group">
              <a href="#" v-for="diploma in summaryResults" :key="diploma._id" 
                 @click.prevent="startUnlockProcess(diploma)"
                 class="list-group-item list-group-item-action">
                <div class="d-flex w-100 justify-content-between">
                  <h5 class="mb-1">{{ diploma.major }}</h5>
                  <small>{{ diploma.university }}</small>
                </div>
                <p class="mb-1">Sinh viên: {{ diploma.studentName }}</p>
              </a>
            </div>
          </div>

          <!-- Form unlock -->
          <div v-if="selectedDiplomaForUnlock" class="mt-4">
            <hr>
            <h5>Mở khóa văn bằng ngành "{{ selectedDiplomaForUnlock.major }}"</h5>
            <form @submit.prevent="handleUnlockDetails">
               <div class="mb-3">
                 <label>Tên đầy đủ của sinh viên</label>
                 <input type="text" class="form-control" v-model="unlockName" required>
               </div>
               <div class="mb-3">
                 <label>Ngày sinh</label>
                 <input type="date" class="form-control" v-model="unlockDob" required>
               </div>
               <button type="submit" class="btn btn-success" :disabled="isLoading">Xem chi tiết</button>
            </form>
          </div>
          
          <div v-if="fullResult" class="mt-4">
            <div class="card">
              <div class="card-header bg-primary text-white"><i class="bi bi-file-earmark-person-fill me-2"></i> Thông tin chi tiết Văn bằng</div>
              <ul class="list-group list-group-flush">
                <li class="list-group-item"><strong>Sinh viên:</strong> {{ fullResult.studentName }}</li>
                <li class="list-group-item"><strong>Mã sinh viên:</strong> {{ fullResult.studentId }}</li>
                <li class="list-group-item"><strong>Trường:</strong> {{ fullResult.university }}</li>
                <li class="list-group-item"><strong>Ngành đào tạo:</strong> {{ fullResult.major }}</li>
                <li class="list-group-item"><strong>Ngày sinh:</strong> {{ new Date(fullResult.dob).toLocaleDateString('vi-VN') }}</li>
                <li class="list-group-item"><strong>GPA:</strong> {{ fullResult.gpa }}</li>
                <li class="list-group-item"><strong>CID IPFS:</strong> {{ fullResult.ipfsCid }}</li>
              </ul>
              <div class="card-footer text-center d-flex justify-content-center gap-2">
                <a :href="ipfsLink" target="_blank" class="btn btn-info">
                  <i class="bi bi-eye-fill me-2"></i> Xem văn bằng
                </a>
                <!-- <button @click="handleDownload" class="btn btn-success" :disabled="isDownloading">
                  <span v-if="isDownloading" class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  <i v-else class="bi bi-download me-2"></i>
                  {{ isDownloading ? 'Đang tải...' : 'Tải về văn bằng' }}
                </button> -->
              </div>
            </div>
          </div>
          
          <div v-if="statusMessage && !fullResult" class="alert mt-4" :class="`alert-${messageType}`">
            {{ statusMessage }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>