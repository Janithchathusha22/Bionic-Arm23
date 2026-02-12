import { apiRequest } from '../api';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // optional for creation
  role?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const getUser = async (id: string): Promise<User> => {
  return apiRequest(`/api/users/${id}`);
};

export const getUsers = async (): Promise<User[]> => {
  return apiRequest('/api/users');
};

export const createUser = async (userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> => {
  return apiRequest('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
};

export const updateUser = async (id: string, userData: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>): Promise<User> => {
  return apiRequest(`/api/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
};

export const deleteUser = async (id: string): Promise<void> => {
  return apiRequest(`/api/users/${id}`, {
    method: 'DELETE',
  });
};
