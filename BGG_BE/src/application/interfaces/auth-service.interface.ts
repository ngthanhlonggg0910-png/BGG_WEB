import type { LoginRequestDTO } from '../dtos/login/login-request.dto.js';
import type { LoginResponseDTO } from '../dtos/login/login-response.dto.js';

export interface IAuthService {
  login(dto: LoginRequestDTO): Promise<LoginResponseDTO>;
}
