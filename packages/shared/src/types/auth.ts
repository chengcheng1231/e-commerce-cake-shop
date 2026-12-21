export interface GoogleLoginRequest {
  credential: string;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
}

export type LoginResponse = AdminUser;
export type MeResponse = AdminUser;
