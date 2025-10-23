<script setup>
import { ref, onMounted, watch } from 'vue';
import { ethers } from 'ethers';
import useMetamask from '../composables/useMetamask.js';
import BaseModal from '../components/BaseModal.vue';
import ABI from '../abi/abi.json';

const CONTRACT_ADDRESS = '0x684c452FDFd4D9449f50ab43ec04a0b0fa4B1e4F';

const { isConnected, accountAddress, errorMessage, connect, disconnect } = useMetamask();
const showMetaMaskModal = ref(false);
const isOwner = ref(false);

const checkOwnerStatus = async () => {
  if (!isConnected.value || !accountAddress.value) {
    isOwner.value = false;
    return;
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
    
    const ownerAddress = await contract.owner();

    isOwner.value = accountAddress.value.toLowerCase() === ownerAddress.toLowerCase();
  } catch (error) {
    console.error("Lỗi khi kiểm tra quyền Owner:", error);
    isOwner.value = false;
  }
};

onMounted(() => {
  checkOwnerStatus();
});

watch(accountAddress, () => {
  checkOwnerStatus();
});

const handleConnect = async () => {
  await connect();
  if (errorMessage.value) {
    showMetaMaskModal.value = true;
  }

  await checkOwnerStatus();
};

const closeModal = () => {
  showMetaMaskModal.value = false;
};
</script>

<template>
  <nav class="navbar navbar-expand-lg bg-info sticky-top" style="padding: 15px 0;">
    <div class="container">
      <router-link class="navbar-brand fw-bold" to="/">EduChain</router-link>
      
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon"></span>
      </button>
      
      <div class="collapse navbar-collapse" id="navbarNav">
        <ul class="navbar-nav me-auto mb-2 mb-lg-0">
          <li class="nav-item">
            <router-link class="nav-link" to="/verify">Verify</router-link>
          </li>
          <li class="nav-item">
            <router-link class="nav-link" to="/upload">Upload</router-link>
          </li>
          <li class="nav-item">
            <router-link class="nav-link" to="/search">Search</router-link>
          </li>
          <li class="nav-item" v-if="isOwner">
            <router-link class="nav-link fw-bold text-danger" to="/admin/exporters">Quản lý Exporter</router-link>
          </li>
        </ul>
        
        <div v-if="!isConnected">
          <button @click="handleConnect" class="btn btn-light" type="button">
            Log-in with MetaMask
          </button>
        </div>
        <div v-else class="text-black d-flex align-items-center">
          <span v-if="isOwner" class="badge bg-danger me-2">Owner</span>
          <span class="me-2">Connected: {{ accountAddress.substring(0, 6) }}...{{ accountAddress.substring(accountAddress.length - 4) }}</span>
          <button @click="disconnect" class="btn btn-danger btn-sm">
            Log-out
          </button>
        </div>
      </div>
    </div>
  </nav>

  <div class="modal fade" id="metamaskModal" tabindex="-1" aria-labelledby="metamaskModalLabel" aria-hidden="true" :class="{ 'show d-block': showMetaMaskModal }">
    </div>
  <div v-if="showMetaMaskModal" class="modal-backdrop fade show"></div>
</template>

<style scoped>
.edu-chain {
  font-weight: bold;
  font-size: 24px;
}
</style>
