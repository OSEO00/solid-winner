import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authService = {
  register: (data: { phone?: string; email?: string; password: string; nickname?: string }) =>
    api.post('/auth/register', data),

  login: (data: { phone?: string; email?: string; password: string }) =>
    api.post('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  getProfile: () => api.get('/auth/me'),

  refreshToken: () => api.post('/auth/refresh'),
};

export const userService = {
  searchUsers: (keyword: string) => api.get(`/users/search?keyword=${keyword}`),

  getUserById: (id: string) => api.get(`/users/${id}`),

  updateProfile: (data: { nickname?: string; avatar?: string; signature?: string }) =>
    api.put('/users/profile', data),

  updateStatus: (status: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY') =>
    api.put('/users/status', { status }),

  getOnlineUsers: (ids: string[]) => api.get(`/users?ids=${ids.join(',')}`),
};

export const chatService = {
  getConversations: () => api.get('/chat/conversations'),

  getMessages: (userId: string, page = 1, pageSize = 50) =>
    api.get(`/chat/messages/${userId}?page=${page}&pageSize=${pageSize}`),

  markAsRead: (messageIds: string[]) =>
    api.post('/chat/messages/read', { messageIds }),

  recallMessage: (messageId: string) =>
    api.put(`/chat/messages/${messageId}/recall`),
};

export const friendService = {
  getFriends: () => api.get('/friends'),

  getPendingRequests: () => api.get('/friends/requests/pending'),

  sendRequest: (toUserId: string, message?: string) =>
    api.post('/friends/requests', { toUserId, message }),

  acceptRequest: (requestId: string) =>
    api.put(`/friends/requests/${requestId}/accept`),

  rejectRequest: (requestId: string) =>
    api.put(`/friends/requests/${requestId}/reject`),

  ignoreRequest: (requestId: string) =>
    api.put(`/friends/requests/${requestId}/ignore`),

  deleteFriend: (friendId: string) => api.delete(`/friends/${friendId}`),

  getBlacklist: () => api.get('/friends/blacklist'),

  addToBlacklist: (userId: string) => api.post(`/friends/blacklist/${userId}`),

  removeFromBlacklist: (userId: string) => api.delete(`/friends/blacklist/${userId}`),
};

export const groupService = {
  getMyGroups: () => api.get('/groups/my'),

  getGroupById: (groupId: string) => api.get(`/groups/${groupId}`),

  createGroup: (data: { name: string; description?: string; avatar?: string }) =>
    api.post('/groups', data),

  updateGroup: (groupId: string, data: { name?: string; description?: string; avatar?: string }) =>
    api.put(`/groups/${groupId}`, data),

  addMember: (groupId: string, userId: string) =>
    api.post(`/groups/${groupId}/members`, { userId }),

  removeMember: (groupId: string, userId: string) =>
    api.delete(`/groups/${groupId}/members/${userId}`),

  setMemberRole: (groupId: string, userId: string, role: 'ADMIN' | 'MEMBER') =>
    api.put(`/groups/${groupId}/members/${userId}/role`, { role }),

  leaveGroup: (groupId: string) => api.post(`/groups/${groupId}/leave`),

  getMessages: (groupId: string, page = 1, pageSize = 50) =>
    api.get(`/groups/${groupId}/messages?page=${page}&pageSize=${pageSize}`),

  sendMessage: (groupId: string, content: string, type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'VIDEO' = 'TEXT') =>
    api.post(`/groups/${groupId}/messages`, { content, type }),
};
