export interface User {
  id: string;
  phone?: string;
  email?: string;
  nickname?: string;
  avatar?: string;
  signature?: string;
  status?: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY';
  createdAt?: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'VIDEO';
  status: 'SENDING' | 'SENT' | 'DELIVERED' | 'READ';
  createdAt: string;
  sender?: User;
  receiver?: User;
}

export interface Group {
  id: string;
  name: string;
  avatar?: string;
  description?: string;
  creatorId: string;
  createdAt: string;
  creator?: User;
  members?: GroupMember[];
  role?: 'OWNER' | 'ADMIN' | 'MEMBER';
  _count?: { members: number };
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  joinedAt: string;
  user?: User;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'VIDEO';
  createdAt: string;
  sender?: User;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  message?: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'IGNORED';
  createdAt: string;
  fromUser?: User;
  toUser?: User;
}

export interface Conversation {
  user: User;
  lastMessage: Message;
  unreadCount: number;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}
