import { IsString } from 'class-validator';

export class MaterialAccessoryDefect {
  Id?: number;

  @IsString()
  MaLoi: string;

  @IsString()
  TenLoi: string;

  TenLoiEN?: string | null;
  Nhe?: boolean;
  Nang?: boolean;
  NghiemTrong?: boolean;
  IsActive?: boolean;
  SoLanSuDung?: number;
}

export class MaterialInspectionAccessoryDefect {
  Id: number;
  CTPGDId: number;
  MaLoi: string;
  TenLoi: string;
  TenLoiEN?: string | null;
  Nhe?: boolean;
  Nang?: boolean;
  NghiemTrong?: boolean;
  SoLuongLoi: number;
  TenNguoiTao: string;
  ThoiGian: Date;
}
