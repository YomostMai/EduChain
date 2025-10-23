import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import VerifyView from '@/views/VerifyView.vue'
import SearchView from '@/views/SearchView.vue'
import UploadView from '@/views/UploadView.vue'
import ExporterManager from '@/views/admin/ExporterManager.vue'

import { ethers } from 'ethers';
import ABI from '../abi/abi.json';

const CONTRACT_ADDRESS = '0xFef05b54Cf10312aE4a627DAD441A7ABB6c4Cc6e';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/verify',
      name: 'verify',
      component: VerifyView
    },
    {
      path: '/search',
      name: 'search',
      component: SearchView
    },
    {
      path: '/upload',
      name: 'upload',
      component: UploadView
    },
    {
      path: '/admin/exporters',
      name: 'exporter-manager',
      component: ExporterManager
    }
  ],
})

const getContractOwner = async () => {
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
    return await contract.owner();
  } catch (e) {
    console.error("Không thể lấy địa chỉ owner:", e);
    return null;
  }
};

router.beforeEach(async (to, from, next) => {
  if (to.matched.some(record => record.meta.requiresOwner)) {
    if (typeof window.ethereum === 'undefined') {
      alert("Vui lòng cài đặt ví MetaMask để truy cập khu vực này.");
      return next({ name: 'home' });
    }

    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const currentUser = accounts[0];
      const ownerAddress = await getContractOwner();

      if (currentUser && ownerAddress && currentUser.toLowerCase() === ownerAddress.toLowerCase()) {
        next();
      } else {
        alert("Truy cập bị từ chối! Chỉ có Owner mới có quyền vào khu vực này.");
        next({ name: 'home' });
      }
    } catch (error) {
      alert("Đã có lỗi xảy ra khi xác thực quyền truy cập.");
      next({ name: 'home' });
    }
  } else {
    next();
  }
});


export default router
