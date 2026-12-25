import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy, VerifyCallback } from 'passport-google-oauth20';

export interface GoogleProfilePayload {
  googleId: string;
  email: string;
  name: string;
  givenName?: string;
  familyName?: string;
  avatarUrl?: string;
  locale?: string;
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  private readonly logger = new Logger(GoogleStrategy.name);

  constructor(private readonly config: ConfigService) {
    const clientID = config.get<string>('GOOGLE_CLIENT_ID') || '';
    const clientSecret = config.get<string>('GOOGLE_CLIENT_SECRET') || '';
    const callbackURL =
      config.get<string>('GOOGLE_CALLBACK_URL') ||
      'http://localhost:4000/v1/auth/google/callback';

    super({
      clientID: clientID || 'GOOGLE_CLIENT_ID_NOT_SET',
      clientSecret: clientSecret || 'GOOGLE_CLIENT_SECRET_NOT_SET',
      callbackURL,
      scope: ['email', 'profile'],
    });

    if (!clientID || !clientSecret) {
      this.logger.warn(
        'GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not configured yet. ' +
          'Add them to backend/.env to enable Google OAuth login.',
      );
    }
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    const primaryEmail = profile.emails?.[0]?.value;
    if (!primaryEmail) {
      return done(new Error('Google account did not return an email address'));
    }

    const payload: GoogleProfilePayload = {
      googleId: profile.id,
      email: primaryEmail,
      name: profile.displayName || primaryEmail.split('@')[0],
      givenName: profile.name?.givenName,
      familyName: profile.name?.familyName,
      avatarUrl: profile.photos?.[0]?.value,
      locale: (profile._json as { locale?: string } | undefined)?.locale,
    };

    done(null, payload);
  }
}
