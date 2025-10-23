// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract DiplomaVerification is Ownable {
    uint256 public exporterCount;
    uint256 public documentCount;

    struct Document {
        uint256 blockNumber;
        uint256 timestamp;
        string exporterInfo;
        string ipfsCid;
    }

    struct Exporter {
        uint256 blockNumber;
        string info;
        bool isActive;
    }

    mapping(bytes32 => Document) private documents;
    mapping(address => Exporter) private exporters;

    event ExporterAdded(address indexed exporter, string info);
    event ExporterRemoved(address indexed exporter);
    event ExporterUpdated(address indexed exporter, string newInfo);
    event ExporterReactivated(address indexed exporter);
    event DocumentAdded(address indexed exporter, string ipfsCid, string fileHash);

    constructor() Ownable(msg.sender) {}

    modifier onlyExporter() {
        require(exporters[msg.sender].isActive, "Not an authorised exporter");
        _;
    }

    function addExporter(address _addr, string calldata _info) external onlyOwner {
        require(exporters[_addr].blockNumber == 0, "Exporter address already exists");

        exporters[_addr] = Exporter(block.number, _info, true);
        exporterCount++;

        emit ExporterAdded(_addr, _info);
    }

    function removeExporter(address _addr) external onlyOwner {
        require(exporters[_addr].isActive, "Exporter is not active");

        exporters[_addr].isActive = false;
        exporterCount--;

        emit ExporterRemoved(_addr);
    }

    function reactivateExporter(address _addr) external onlyOwner {
        require(exporters[_addr].blockNumber != 0, "Exporter does not exist");
        require(!exporters[_addr].isActive, "Exporter is already active");

        exporters[_addr].isActive = true;
        exporterCount++;

        emit ExporterReactivated(_addr);
    }

    function updateExporter(address _addr, string calldata _newInfo) external onlyOwner {
        require(exporters[_addr].isActive, "Exporter is not active");
        
        exporters[_addr].info = _newInfo;
        
        emit ExporterUpdated(_addr, _newInfo);
    }

    function getExporterInfo(address _addr) external view returns (string memory info, bool isActive) {
        return (exporters[_addr].info, exporters[_addr].isActive);
    }

    function addDocument(bytes32 fileHash, string calldata ipfsCid) external onlyExporter {
        require(documents[fileHash].timestamp == 0, "Document already exists");

        documents[fileHash] = Document(
            block.number,
            block.timestamp,
            exporters[msg.sender].info,
            ipfsCid
        );
        
        documentCount++;
        
        emit DocumentAdded(msg.sender, ipfsCid, toHexString(fileHash));
    }

    function getDocument(bytes32 fileHash)
        external
        view
        returns (
            uint256 blockNumber,
            uint256 timestamp,
            string memory exporterInfo,
            string memory ipfsCid
        )
    {
        Document memory doc = documents[fileHash];
        return (
            doc.blockNumber,
            doc.timestamp,
            doc.exporterInfo,
            doc.ipfsCid
        );
    }

    function toHexString(bytes32 data) internal pure returns (string memory) {
        bytes16 hexAlphabet = "0123456789abcdef";
        bytes memory str = new bytes(64);

        for (uint256 i = 0; i < 32; i++) {
            str[i * 2] = hexAlphabet[uint8(data[i] >> 4)];
            str[1 + i * 2] = hexAlphabet[uint8(data[i] & 0x0f)];
        }
        return string(str);
    }
}