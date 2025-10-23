async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const DiplomaVerification = await ethers.getContractFactory("DiplomaVerification");

  // Gửi giao dịch deploy
  console.log("Deploying DiplomaVerification...");
  const diplomaVerification = await DiplomaVerification.deploy();

  // Chờ cho đến khi contract được deploy thành công
  await diplomaVerification.waitForDeployment();
  
  // Lấy địa chỉ của contract vừa deploy
  const contractAddress = await diplomaVerification.getAddress();
  console.log("✅ DiplomaVerification deployed to:", contractAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });