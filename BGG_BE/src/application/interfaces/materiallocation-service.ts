import { MaterialLocationRequestDTO } from '../dtos/materiallocation/materiallocation-request.dto.js';
import { MaterialLocationResponseDTO } from '../dtos/materiallocation/materiallocation-response.dto.js';

export interface IMaterialLocationService {
  updateNPL(
    dto: MaterialLocationRequestDTO,
  ): Promise<MaterialLocationResponseDTO>;
}
