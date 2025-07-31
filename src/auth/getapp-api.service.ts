import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface GetAppCredentials {
  username: string;
  password: string;
}

export interface GetAppTokens {
  accessToken: string;
  expireAt: string;
  refreshToken: string;
  refreshExpireAt: string;
}

export interface GetAppProject {
  id: number;
  name: string;
  description?: string;
  projectType: 'product' | 'formation';
  status?: string;
  owner: string;
  platforms: string[];
  numMembers: number;
  versions: number;
}

export interface CreateGetAppProjectRequest {
  name: string;
  description?: string;
  platforms?: string[];
  projectType?: 'product' | 'formation';
}

export interface GetAppUser {
  id: number;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
  status: string;
}

export interface GetAppDeviceType {
  id: string;
  name: string;
  description?: string;
  platform: string;
  capabilities?: {
    features: string[];
    constraints?: Record<string, any>;
    supportedVersions?: string[];
  };
}

@Injectable()
export class GetAppApiService {
  private readonly logger = new Logger(GetAppApiService.name);
  private readonly httpClient: AxiosInstance;
  private readonly apiUrl: string;

  constructor(private configService: ConfigService) {
    this.apiUrl = this.configService.get<string>('GETAPP_API_URL', 'https://api-getapp-dev.apps.getapp.sh');
    
    this.httpClient = axios.create({
      baseURL: this.apiUrl,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    // Add response interceptor for error handling
    this.httpClient.interceptors.response.use(
      (response) => response,
      (error) => {
        this.logger.error(`GetApp API Error: ${error.response?.status} ${error.response?.statusText}`, error.response?.data);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get default GetApp API credentials
   */
  getDefaultCredentials(): GetAppCredentials {
    return {
      username: 'rony@example.com',
      password: 'rony123',
    };
  }

  /**
   * Authenticate with GetApp API using username/password
   */
  async login(credentials: GetAppCredentials): Promise<GetAppTokens> {
    try {
      const response = await this.httpClient.post('/api/v1/login', {
        username: credentials.username,
        password: credentials.password,
      });

      this.logger.log(`Successfully authenticated with GetApp API: ${credentials.username}`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to authenticate with GetApp API', error);
      throw new HttpException(
        'Failed to authenticate with GetApp API', 
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  /**
   * Refresh GetApp API access token
   */
  async refreshToken(refreshToken: string): Promise<GetAppTokens> {
    try {
      const response = await this.httpClient.post('/api/v1/refresh', {
        refreshToken,
      });

      this.logger.log('Successfully refreshed GetApp API token');
      return response.data;
    } catch (error) {
      this.logger.error('Failed to refresh GetApp API token', error);
      throw new HttpException(
        'Failed to refresh GetApp API token', 
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  /**
   * Get all projects from GetApp API
   */
  async getProjects(accessToken: string, options?: {
    query?: string;
    status?: string;
    type?: 'product' | 'formation';
    page?: number;
    perPage?: number;
  }): Promise<{ data: GetAppProject[]; total: number; page: number; perPage: number }> {
    try {
      const params = new URLSearchParams();
      if (options?.query) params.append('query', options.query);
      if (options?.status) params.append('status', options.status);
      if (options?.type) params.append('type', options.type);
      if (options?.page) params.append('page', options.page.toString());
      if (options?.perPage) params.append('perPage', options.perPage.toString());

      const response = await this.httpClient.get(`/api/v1/project?${params}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved ${response.data.data.length} projects from GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to retrieve projects from GetApp API', error);
      throw new HttpException(
        'Failed to retrieve projects from GetApp API', 
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get specific project by ID or name
   */
  async getProject(accessToken: string, projectIdentifier: string): Promise<GetAppProject> {
    try {
      const response = await this.httpClient.get(`/api/v1/project/${projectIdentifier}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved project ${projectIdentifier} from GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to retrieve project ${projectIdentifier} from GetApp API`, error);
      throw new HttpException(
        `Failed to retrieve project ${projectIdentifier} from GetApp API`, 
        HttpStatus.NOT_FOUND
      );
    }
  }

  /**
   * Create new project in GetApp API
   */
  async createProject(accessToken: string, projectData: CreateGetAppProjectRequest): Promise<GetAppProject> {
    try {
      const response = await this.httpClient.post('/api/v1/project', projectData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Successfully created project ${projectData.name} in GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to create project ${projectData.name} in GetApp API`, error);
      throw new HttpException(
        `Failed to create project ${projectData.name} in GetApp API`, 
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Update existing project in GetApp API
   */
  async updateProject(
    accessToken: string, 
    projectIdentifier: string, 
    updateData: Partial<CreateGetAppProjectRequest>
  ): Promise<GetAppProject> {
    try {
      const response = await this.httpClient.put(`/api/v1/project/${projectIdentifier}`, updateData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Successfully updated project ${projectIdentifier} in GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update project ${projectIdentifier} in GetApp API`, error);
      throw new HttpException(
        `Failed to update project ${projectIdentifier} in GetApp API`, 
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Delete project from GetApp API
   */
  async deleteProject(accessToken: string, projectIdentifier: string): Promise<void> {
    try {
      await this.httpClient.delete(`/api/v1/project/${projectIdentifier}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Successfully deleted project ${projectIdentifier} from GetApp API`);
    } catch (error) {
      this.logger.error(`Failed to delete project ${projectIdentifier} from GetApp API`, error);
      throw new HttpException(
        `Failed to delete project ${projectIdentifier} from GetApp API`, 
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Search users in GetApp API
   */
  async searchUsers(accessToken: string, searchCriteria: {
    email?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
  }): Promise<GetAppUser[]> {
    try {
      const response = await this.httpClient.post('/api/v1/users', searchCriteria, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Found ${response.data.length} users in GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to search users in GetApp API', error);
      throw new HttpException(
        'Failed to search users in GetApp API', 
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Add member to project in GetApp API
   */
  async addProjectMember(
    accessToken: string, 
    projectIdentifier: string, 
    memberData: {
      email: string;
      role: 'project-owner' | 'project-admin' | 'project-member';
    }
  ): Promise<any> {
    try {
      const response = await this.httpClient.post(
        `/api/v1/project/${projectIdentifier}/member`, 
        memberData, 
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      this.logger.log(`Successfully added member ${memberData.email} to project ${projectIdentifier}`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to add member to project ${projectIdentifier}`, error);
      throw new HttpException(
        `Failed to add member to project ${projectIdentifier}`, 
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Get available platforms from GetApp API
   */
  async getPlatforms(accessToken: string, query?: string): Promise<any[]> {
    try {
      const params = query ? `?query=${encodeURIComponent(query)}` : '';
      const response = await this.httpClient.get(`/api/v1/platforms${params}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved ${response.data.length} platforms from GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to retrieve platforms from GetApp API', error);
      throw new HttpException(
        'Failed to retrieve platforms from GetApp API', 
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Validate GetApp API token
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      // Try to make a simple API call to validate the token
      await this.httpClient.get('/api/v1/platforms', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      return true;
    } catch (error) {
      this.logger.debug('GetApp API token validation failed', error);
      return false;
    }
  }

  /**
   * Get API health status
   */
  async getHealthStatus(): Promise<any> {
    try {
      // Try multiple possible health endpoints
      const healthEndpoints = ['/health', '/api/v1/health', '/api/health', '/status'];
      
      for (const endpoint of healthEndpoints) {
        try {
          const response = await this.httpClient.get(endpoint);
          return { status: 'ok', endpoint, data: response.data };
        } catch (endpointError) {
          // Continue to next endpoint
        }
      }
      
      // If all endpoints fail, return unknown status
      return { status: 'unknown', error: 'No health endpoint found' };
    } catch (error: any) {
      this.logger.warn('Failed to get GetApp API health status', error);
      return { status: 'unknown', error: (error as any).message };
    }
  }

  /**
   * Get device types from GetApp API
   */
  async getDeviceTypes(accessToken: string): Promise<GetAppDeviceType[]> {
    try {
      const response = await this.httpClient.get('/api/v1/device-types', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved ${response.data.length} device types from GetApp API`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to retrieve device types from GetApp API', error);
      throw new HttpException(
        'Failed to retrieve device types from GetApp API', 
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
} 