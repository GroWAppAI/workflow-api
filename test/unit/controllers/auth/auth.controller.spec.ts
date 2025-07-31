import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../../../../src/auth/auth.controller';
import { AuthService } from '../../../../src/auth/auth.service';
import { LoginDto } from '../../../../src/auth/dto/login.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
            validateToken: jest.fn(),
            logout: jest.fn(),
            refreshToken: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should return auth token on successful login', async () => {
      const loginDto: LoginDto = { 
        username: 'testuser', 
        password: 'password' 
      };
      const expectedResult = { 
        token: 'jwt-token', 
        user: { id: 1, username: 'testuser', email: 'test@example.com' } 
      };

      jest.spyOn(service, 'login').mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResult);
      expect(service.login).toHaveBeenCalledWith(loginDto);
    });

    it('should throw error on invalid credentials', async () => {
      const loginDto: LoginDto = { 
        username: 'testuser', 
        password: 'wrong' 
      };

      jest.spyOn(service, 'login').mockRejectedValue(new Error('Invalid credentials'));

      await expect(controller.login(loginDto)).rejects.toThrow('Invalid credentials');
    });

    it('should handle missing credentials', async () => {
      const loginDto: LoginDto = { 
        username: '', 
        password: '' 
      };

      jest.spyOn(service, 'login').mockRejectedValue(new Error('Missing credentials'));

      await expect(controller.login(loginDto)).rejects.toThrow('Missing credentials');
    });
  });

  describe('validateToken', () => {
    it('should validate token successfully', async () => {
      const token = 'valid-jwt-token';
      const expectedResult = { 
        valid: true, 
        user: { id: 1, username: 'testuser' } 
      };

      jest.spyOn(service, 'validateToken').mockResolvedValue(expectedResult);

      const result = await controller.validateToken(token);

      expect(result).toEqual(expectedResult);
      expect(service.validateToken).toHaveBeenCalledWith(token);
    });

    it('should reject invalid token', async () => {
      const token = 'invalid-jwt-token';

      jest.spyOn(service, 'validateToken').mockRejectedValue(new Error('Invalid token'));

      await expect(controller.validateToken(token)).rejects.toThrow('Invalid token');
    });
  });

  describe('logout', () => {
    it('should logout successfully', async () => {
      const token = 'valid-jwt-token';
      const expectedResult = { success: true, message: 'Logged out successfully' };

      jest.spyOn(service, 'logout').mockResolvedValue(expectedResult);

      const result = await controller.logout(token);

      expect(result).toEqual(expectedResult);
      expect(service.logout).toHaveBeenCalledWith(token);
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'valid-refresh-token';
      const expectedResult = { 
        token: 'new-jwt-token', 
        refreshToken: 'new-refresh-token' 
      };

      jest.spyOn(service, 'refreshToken').mockResolvedValue(expectedResult);

      const result = await controller.refreshToken(refreshToken);

      expect(result).toEqual(expectedResult);
      expect(service.refreshToken).toHaveBeenCalledWith(refreshToken);
    });

    it('should reject invalid refresh token', async () => {
      const refreshToken = 'invalid-refresh-token';

      jest.spyOn(service, 'refreshToken').mockRejectedValue(new Error('Invalid refresh token'));

      await expect(controller.refreshToken(refreshToken)).rejects.toThrow('Invalid refresh token');
    });
  });
}); 