import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VersionApproval } from '../entities/version-approval.entity';
import { CreateApprovalDto, ApproveVersionDto, RejectVersionDto, VersionApprovalResponseDto, ApprovalStatus } from '../dto/version-approval.dto';
import { AuthContextService } from '../../auth/auth-context.service';
import { StructuredLogger } from '../../common/logging/logger.service';

@Injectable()
export class VersionApprovalService {
  private readonly logger: StructuredLogger;

  constructor(
    @InjectRepository(VersionApproval)
    private readonly versionApprovalRepository: Repository<VersionApproval>,
    private readonly authContext: AuthContextService,
    structuredLogger: StructuredLogger,
  ) {
    this.logger = structuredLogger;
    this.logger.setContext('VersionApprovalService');
  }

  /**
   * Create a new approval request
   */
  async createApprovalRequest(approvalData: CreateApprovalDto): Promise<VersionApprovalResponseDto> {
    try {
      // Check if approval already exists for this project and version
      const existingApproval = await this.versionApprovalRepository.findOne({
        where: { 
          projectId: approvalData.projectId,
          version: approvalData.version,
          deviceTypeId: approvalData.deviceTypeId
        }
      });

      if (existingApproval) {
        throw new BadRequestException(`Approval request already exists for project ${approvalData.projectId} version ${approvalData.version}`);
      }

      const approval = this.versionApprovalRepository.create({
        ...approvalData,
        approvalStatus: ApprovalStatus.PENDING,
        requiredApprovals: approvalData.requiredApprovals || [],
        completedApprovals: [],
        createdBy: this.authContext.getCurrentUserId(),
      });

      const savedApproval = await this.versionApprovalRepository.save(approval);
      
      this.logger.log(`Created approval request: ${savedApproval.id} for project ${savedApproval.projectId} version ${savedApproval.version}`);
      
      return savedApproval.toDTO();
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating approval request: ${error.message}`);
      throw new BadRequestException('Failed to create approval request');
    }
  }

  /**
   * Approve a version
   */
  async approveVersion(approvalId: string, userId: string, role: string, approvalData: ApproveVersionDto): Promise<void> {
    try {
      const approval = await this.versionApprovalRepository.findOne({
        where: { id: approvalId }
      });

      if (!approval) {
        throw new NotFoundException(`Approval with ID '${approvalId}' not found`);
      }

      if (approval.approvalStatus !== ApprovalStatus.PENDING) {
        throw new BadRequestException(`Approval is not in pending status. Current status: ${approval.approvalStatus}`);
      }

      // Check if user has already approved
      const existingApproval = approval.completedApprovals?.find(
        completed => completed.roleId === role && completed.userId === userId
      );

      if (existingApproval) {
        throw new BadRequestException(`User has already approved this version with role ${role}`);
      }

      // Add approval to completed approvals
      const completedApproval = {
        roleId: role,
        roleName: role,
        userId,
        userName: userId, // This should be the actual user name
        approvedAt: new Date(),
        comments: approvalData.comments,
      };

      approval.completedApprovals = approval.completedApprovals || [];
      approval.completedApprovals.push(completedApproval);

      // Check if all required approvals are completed
      const allRequiredApprovalsCompleted = this.checkAllApprovalsCompleted(approval);

      if (allRequiredApprovalsCompleted) {
        approval.approvalStatus = ApprovalStatus.APPROVED;
      }

      await this.versionApprovalRepository.save(approval);
      
      this.logger.log(`Approved version: ${approval.version} for project ${approval.projectId} by user ${userId} with role ${role}`);
    } catch (error: any) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error approving version: ${error.message}`);
      throw new BadRequestException('Failed to approve version');
    }
  }

  /**
   * Reject a version
   */
  async rejectVersion(approvalId: string, userId: string, role: string, rejectionData: RejectVersionDto): Promise<void> {
    try {
      const approval = await this.versionApprovalRepository.findOne({
        where: { id: approvalId }
      });

      if (!approval) {
        throw new NotFoundException(`Approval with ID '${approvalId}' not found`);
      }

      if (approval.approvalStatus !== ApprovalStatus.PENDING) {
        throw new BadRequestException(`Approval is not in pending status. Current status: ${approval.approvalStatus}`);
      }

      // Add rejection to completed approvals
      const completedApproval = {
        roleId: role,
        roleName: role,
        userId,
        userName: userId, // This should be the actual user name
        approvedAt: new Date(),
        comments: `REJECTED: ${rejectionData.reason}`,
      };

      approval.completedApprovals = approval.completedApprovals || [];
      approval.completedApprovals.push(completedApproval);

      // Set status to rejected
      approval.approvalStatus = ApprovalStatus.REJECTED;

      await this.versionApprovalRepository.save(approval);
      
      this.logger.log(`Rejected version: ${approval.version} for project ${approval.projectId} by user ${userId} with role ${role}`);
    } catch (error: any) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error rejecting version: ${error.message}`);
      throw new BadRequestException('Failed to reject version');
    }
  }

  /**
   * Get pending approvals for a user
   */
  async getPendingApprovals(userId: string): Promise<VersionApprovalResponseDto[]> {
    try {
      const approvals = await this.versionApprovalRepository.find({
        where: { approvalStatus: ApprovalStatus.PENDING },
        order: { createdAt: 'DESC' }
      });

      // Filter approvals where user has required roles
      const userApprovals = approvals.filter(approval => {
        const userRoles = this.getUserRoles(userId); // This should get user roles from auth context
        return approval.requiredApprovals?.some(required => 
          userRoles.includes(required.roleId)
        );
      });

      return userApprovals.map(approval => approval.toDTO());
    } catch (error: any) {
      this.logger.error(`Error getting pending approvals: ${error.message}`);
      throw new BadRequestException('Failed to get pending approvals');
    }
  }

  /**
   * Get approval details
   */
  async getApprovalDetails(approvalId: string): Promise<VersionApprovalResponseDto> {
    try {
      const approval = await this.versionApprovalRepository.findOne({
        where: { id: approvalId }
      });

      if (!approval) {
        throw new NotFoundException(`Approval with ID '${approvalId}' not found`);
      }

      return approval.toDTO();
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error getting approval details: ${(error as any).message}`);
      throw new BadRequestException('Failed to get approval details');
    }
  }

  /**
   * Get all approvals for a project
   */
  async getProjectApprovals(projectId: string): Promise<VersionApprovalResponseDto[]> {
    try {
      const approvals = await this.versionApprovalRepository.find({
        where: { projectId },
        order: { createdAt: 'DESC' }
      });

      return approvals.map(approval => approval.toDTO());
    } catch (error) {
      this.logger.error(`Error getting project approvals: ${(error as any).message}`);
      throw new BadRequestException('Failed to get project approvals');
    }
  }

  /**
   * Cancel an approval request
   */
  async cancelApproval(approvalId: string, userId: string): Promise<void> {
    try {
      const approval = await this.versionApprovalRepository.findOne({
        where: { id: approvalId }
      });

      if (!approval) {
        throw new NotFoundException(`Approval with ID '${approvalId}' not found`);
      }

      if (approval.approvalStatus !== ApprovalStatus.PENDING) {
        throw new BadRequestException(`Approval is not in pending status. Current status: ${approval.approvalStatus}`);
      }

      // Only the creator can cancel the approval
      if (approval.createdBy !== userId) {
        throw new BadRequestException('Only the creator can cancel the approval request');
      }

      approval.approvalStatus = ApprovalStatus.CANCELLED;
      await this.versionApprovalRepository.save(approval);
      
      this.logger.log(`Cancelled approval: ${approvalId} by user ${userId}`);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error cancelling approval: ${(error as any).message}`);
      throw new BadRequestException('Failed to cancel approval');
    }
  }

  /**
   * Check if all required approvals are completed
   */
  private checkAllApprovalsCompleted(approval: VersionApproval): boolean {
    if (!approval.requiredApprovals || approval.requiredApprovals.length === 0) {
      return true;
    }

    const completedRoleIds = approval.completedApprovals?.map(completed => completed.roleId) || [];
    
    return approval.requiredApprovals.every(required => 
      completedRoleIds.includes(required.roleId)
    );
  }

  /**
   * Get user roles (placeholder - implement based on your auth system)
   */
  private getUserRoles(userId: string): string[] {
    // This should be implemented based on your authentication system
    // For now, return a placeholder
    return ['senior-developer', 'qa-lead'];
  }
} 