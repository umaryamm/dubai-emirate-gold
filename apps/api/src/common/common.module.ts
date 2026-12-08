import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { SettingsService } from './settings.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) throw new Error('JWT_SECRET is not set in apps/api/.env');
        return { secret, signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '7d' } };
      },
    }),
  ],
  providers: [SettingsService, JwtAuthGuard, RolesGuard],
  exports: [SettingsService, JwtAuthGuard, RolesGuard],
})
export class CommonModule {}
