const { Web3 } = require("web3");
const ABI = require("../abi/abi.json");
const contractAddress = process.env.CONTRACT_ADDRESS;
const privateKey = process.env.PRIVATE_KEY;

const web3 = new Web3(
  `https://polygon-amoy.infura.io/v3/${process.env.INFURA_API_KEY}`
);

const contract = new web3.eth.Contract(ABI, contractAddress);

async function addDocument(fileHash, ipfsCid) {
  const hashBytes32 = web3.utils.toHex(fileHash);
  const account = web3.eth.accounts.privateKeyToAccount(privateKey);
  web3.eth.accounts.wallet.add(account);

  const tx = contract.methods.addDocument(hashBytes32, ipfsCid);
  const gas = await tx.estimateGas({ from: account.address });
 const maxPriorityFeePerGas = await web3.eth.getMaxPriorityFeePerGas();
  const latestBlock = await web3.eth.getBlock('latest');
  const baseFeePerGas = latestBlock.baseFeePerGas;

  const maxFeePerGas = BigInt(baseFeePerGas) * 2n + BigInt(maxPriorityFeePerGas);
  
  const receipt = await tx.send({
    from: account.address,
    gas,
    maxPriorityFeePerGas,
    maxFeePerGas,
  });

  return receipt;
}

module.exports = { addDocument };
