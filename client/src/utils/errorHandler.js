/**
 * Phân tích đối tượng lỗi từ ethers.js/axios và trả về một chuỗi tiếng Việt thân thiện.
 * @param {Error} error - Đối tượng lỗi cần phân tích.
 * @returns {string} - Chuỗi thông báo lỗi bằng tiếng Việt.
 */
export function translateWeb3Error(error) {
    console.error("Original Error:", error);

    if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
        return "Bạn đã từ chối giao dịch trên ví MetaMask.";
    }

    const message = error.reason || error.data?.message || error.message || "Đã có lỗi không xác định xảy ra.";
    const lowerCaseMessage = message.toLowerCase();

    if (lowerCaseMessage.includes("exporter already exists")) {
        return "Địa chỉ ví này đã được cấp quyền hoặc đã tồn tại.";
    }
    if (lowerCaseMessage.includes("exporter does not exist")) {
        return "Địa chỉ ví này không tồn tại trong danh sách Exporter.";
    }
    if (lowerCaseMessage.includes('could not coalesce error')) {
    return 'Giao dịch không thể gửi đi. Thử lại sau ít phút.';
    }
    if (lowerCaseMessage.includes("not an authorised exporter")) {
        return "Tài khoản của bạn không được cấp quyền thực hiện hành động này.";
    }
    if (lowerCaseMessage.includes("document already exists")) {
        return "Văn bằng này đã tồn tại trên hệ thống.";
    }
    if (lowerCaseMessage.includes("insufficient funds")) {
        return "Tài khoản không đủ gas để thực hiện giao dịch.";
    }
    if (lowerCaseMessage.includes("network error")) {
        return "Lỗi mạng. Vui lòng kiểm tra kết nối internet và thử lại.";
    }
    if (lowerCaseMessage.includes("status code 404")) {
        return "Lỗi: Không tìm thấy API. Vui lòng liên hệ quản trị viên.";
    }
    if (lowerCaseMessage.includes("rejected")) {
        return "Giao dịch đã bị từ chối.";
    }
    const cleanedMessage = message.split(' (')[0];
    return cleanedMessage;
}