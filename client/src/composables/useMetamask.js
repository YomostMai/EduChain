import { ref } from 'vue';
const isConnected = ref(false);
const accountAddress = ref('');
const errorMessage = ref('');

export default function useMetamask() {
  
  const connect = async () => {
    // Reset trạng thái lỗi
    errorMessage.value = '';
    
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        accountAddress.value = accounts[0];
        isConnected.value = true;

        // Bổ sung: Lắng nghe sự thay đổi tài khoản
        window.ethereum.on('accountsChanged', (newAccounts) => {
          if (newAccounts.length === 0) {
            isConnected.value = false;
            accountAddress.value = '';
            console.log('User disconnected from MetaMask.');
          } else {
            accountAddress.value = newAccounts[0];
            console.log('Account changed to:', accountAddress.value);
          }
        });

      } catch (error) {
        console.error("Connection error:", error);
        errorMessage.value = "User denied account access or another error occurred.";
      }
    } else {
      errorMessage.value = "MetaMask is not installed. Please install it to continue.";
    }
  };

  const disconnect = () => {
    isConnected.value = false;
    accountAddress.value = '';
    console.log('Manually disconnected.');
  };

  const tryEagerConnect = async () => {
        if (!window.ethereum) return;

        try {
            // Dùng eth_accounts để lấy tài khoản mà không cần pop-up
            const accounts = await window.ethereum.request({ method: 'eth_accounts' });

            if (accounts && accounts.length > 0) {
                accountAddress.value = accounts[0];
                isConnected.value = true;
            }
        } catch (error) {
            console.error("Failed to try eager connect:", error);
        }
    };

  return {
    isConnected,
    accountAddress,
    errorMessage,
    connect,
    disconnect,
    tryEagerConnect
  };
}