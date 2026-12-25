import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  givenName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  familyName?: string;
}
