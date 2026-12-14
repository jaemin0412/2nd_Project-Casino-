import api from './index';

export const adminApi = {
  getUsers(params) {
    return api.get('/admin/users', { params });
  },
  updateUserStatus(userId, status) {
    return api.patch(`/admin/users/${userId}/status`, { status });
  },
  adjustUserChips(userId, payload) {
    return api.post(`/admin/users/${userId}/chips`, payload);
  },
  getSalesSummary() {
    return api.get('/admin/sales/summary');
  },
  getAuditLogs(params) {
    return api.get('/admin/logs', { params });
  },
  getChipTransactions(params) {
    return api.get('/admin/chip-transactions', { params });
  },
  getInquiries(params) {
    return api.get('/admin/inquiries', { params });
  },
  replyInquiry(inquiryId, payload) {
    return api.post(`/admin/inquiries/${inquiryId}/reply`, payload);
  },
  getOperationsOverview() {
    return api.get('/admin/operations/overview');
  },
  updateRoomStatus(roomId, status) {
    return api.patch(`/admin/rooms/${roomId}/status`, { status });
  },
  updateGameConfig(gameId, payload) {
    return api.patch(`/admin/games/${gameId}/config`, payload);
  },
  saveNotice(payload) {
    return api.put('/admin/notice', payload);
  },
  getLayout() {
    return api.get('/admin/layout');
  },
  createPlacement(payload) {
    return api.post('/admin/layout/placements', payload);
  },
  savePlacements(placements) {
    return api.put('/admin/layout/placements', placements);
  },
  deletePlacement(placementId) {
    return api.delete(`/admin/layout/placements/${placementId}`);
  },
};

export default adminApi;