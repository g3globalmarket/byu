import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class AdminTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const headerToken = request.headers['x-admin-token'];
    const expected = process.env.ADMIN_TOKEN;

    if (!expected || !headerToken || headerToken !== expected) {
      throw new UnauthorizedException('Invalid admin token');
    }

    return true;
  }
}
