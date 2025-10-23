<script setup>
import { onMounted } from 'vue';
import NavBar from './components/NavBar.vue';
import useMetamask from './composables/useMetamask';

const { tryEagerConnect } = useMetamask();

onMounted(() => {
  tryEagerConnect();
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', (accounts) => {
      console.log('Tài khoản đã thay đổi, đang tải lại trang...');
      window.location.reload();
    });
  }
});

</script>

<template>
  <NavBar />
  <router-view />
</template>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
</style>
