export type LoginRequest = {
  email: string;
  password: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: "bearer";
};

export type CurrentUserResponse = {
  email: string;
  role: string;
};
