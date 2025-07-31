import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../../../../src/auth/auth.service';
import { LoginDto } from '../../../../src/auth/dto/login.dto';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
            verify: jest.fn(),
            decode: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should return token for valid credentials', async () => {
      const credentials: LoginDto = { 
        username: 'testuser', 
        password: 'password' 
      };
      const mockToken = 'jwt-token';
      const mockUser = { 
        id: 1, 
        username: 'testuser', 
        email: 'test@example.com' 
      };

      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);
      jest.spyOn(service as any, 'validateUser').mockResolvedValue(mockUser);

      const result = await service.login(credentials);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
      expect(result.token).toBe(mockToken);
      expect(result.user).toEqual(mockUser);
    });

    it('should throw error for invalid credentials', async () => {
      const credentials: LoginDto = { 
        username: 'testuser', 
        password: 'wrong' 
      };

      jest.spyOn(service as any, 'validateUser').mockResolvedValue(null);

      await expect(service.login(credentials)).rejects.toThrow('Invalid credentials');
    });

    it('should handle missing credentials', async () => {
      const credentials: LoginDto = { 
        username: '', 
        password: '' 
      };

      await expect(service.login(credentials)).rejects.toThrow('Missing credentials');
    });
  });

  describe('validateToken', () => {
    it('should validate token successfully', async () => {
      const token = 'valid-jwt-token';
      const mockPayload = { 
        sub: 1, 
        username: 'testuser',
        iat: Date.now(),
        exp: Date.now() + 3600000
      };

      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      const result = await service.validateToken(token);

      expect(result).toHaveProperty('valid', true);
      expect(result).toHaveProperty('user');
      expect(jwtService.verify).toHaveBeenCalledWith(token);
    });

    it('should reject invalid token', async () => {
      const token = 'invalid-jwt-token';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(service.validateToken(token)).rejects.toThrow('Invalid token');
    });

    it('should reject expired token', async () => {
      const token = 'expired-jwt-token';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Token expired');
      });

      await expect(service.validateToken(token)).rejects.toThrow('Token expired');
    });
  });

  describe('logout', () => {
    it('should logout successfully', async () => {
      const token = 'valid-jwt-token';

      const result = await service.logout(token);

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('message');
    });

    it('should handle logout with invalid token', async () => {
      const token = 'invalid-token';

      const result = await service.logout(token);

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'valid-refresh-token';
      const mockPayload = { 
        sub: 1, 
        username: 'testuser',
        type: 'refresh'
      };
      const newToken = 'new-jwt-token';
      const newRefreshToken = 'new-refresh-token';

      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);
      jest.spyOn(jwtService, 'sign').mockReturnValueOnce(newToken).mockReturnValueOnce(newRefreshToken);

      const result = await service.refreshToken(refreshToken);

      expect(result).toHaveProperty('token', newToken);
      expect(result).toHaveProperty('refreshToken', newRefreshToken);
    });

    it('should reject invalid refresh token', async () => {
      const refreshToken = 'invalid-refresh-token';

      jest.spyOn(jwtService, 'verify').mockImplementation(() => {
        throw new Error('Invalid refresh token');
      });

      await expect(service.refreshToken(refreshToken)).rejects.toThrow('Invalid refresh token');
    });

    it('should reject non-refresh token', async () => {
      const refreshToken = 'access-token';
      const mockPayload = { 
        sub: 1, 
        username: 'testuser',
        type: 'access'
      };

      jest.spyOn(jwtService, 'verify').mockReturnValue(mockPayload);

      await expect(service.refreshToken(refreshToken)).rejects.toThrow('Invalid token type');
    });
  });

  describe('validateUser', () => {
    it('should validate user successfully', async () => {
      const username = 'testuser';
      const password = 'password';
      const mockUser = { 
        id: 1, 
        username: 'testuser', 
        password: 'hashed-password' 
      };

      jest.spyOn(service as any, 'findUserByUsername').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'comparePassword').mockResolvedValue(true);

      const result = await (service as any).validateUser(username, password);

      expect(result).toEqual(mockUser);
    });

    it('should return null for invalid user', async () => {
      const username = 'nonexistent';
      const password = 'password';

      jest.spyOn(service as any, 'findUserByUsername').mockResolvedValue(null);

      const result = await (service as any).validateUser(username, password);

      expect(result).toBeNull();
    });

    it('should return null for invalid password', async () => {
      const username = 'testuser';
      const password = 'wrong';
      const mockUser = { 
        id: 1, 
        username: 'testuser', 
        password: 'hashed-password' 
      };

      jest.spyOn(service as any, 'findUserByUsername').mockResolvedValue(mockUser);
      jest.spyOn(service as any, 'comparePassword').mockResolvedValue(false);

      const result = await (service as any).validateUser(username, password);

      expect(result).toBeNull();
    });
  });
}); 