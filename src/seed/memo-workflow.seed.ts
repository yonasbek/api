/**
 * Seed for Memo workflow: permissions and roles (Officer → Desk Head → LEO).
 * Flow: Officer creates memo → submits to Desk Head → Desk Head action → sends to LEO → LEO approves.
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../users/entities/permission.entity';
import { Role } from '../users/entities/role.entity';

const MEMO_MODULE = 'Memos';

/** Permissions for memo workflow - names must match exactly (menu + API checks). */
export const MEMO_PERMISSIONS = {
  VIEW_MEMOS: { name: 'View Memos', module: MEMO_MODULE, action: 'view', description: 'View memos list and details' },
  CREATE_MEMO: { name: 'Create Memo', module: MEMO_MODULE, action: 'create', description: 'Create and edit draft memos (Officer)' },
  SUBMIT_TO_DESK_HEAD: { name: 'Submit Memo to Desk Head', module: MEMO_MODULE, action: 'submit', description: 'Submit draft memo to desk head for review' },
  DESK_HEAD_REVIEW: { name: 'Desk Head Review Memos', module: MEMO_MODULE, action: 'review', description: 'Review memos as desk head; send to LEO or return/reject' },
  LEO_REVIEW: { name: 'LEO Review Memos', module: MEMO_MODULE, action: 'approve', description: 'Review memos as LEO; approve, return or reject' },
} as const;

/** Role names for memo workflow. */
export const MEMO_ROLES = {
  OFFICER: 'Officer',
  DESK_HEAD: 'Desk Head',
  LEO: 'LEO',
} as const;

/** Which permissions each role gets. */
const ROLE_PERMISSIONS: Record<string, (keyof typeof MEMO_PERMISSIONS)[]> = {
  [MEMO_ROLES.OFFICER]: ['VIEW_MEMOS', 'CREATE_MEMO', 'SUBMIT_TO_DESK_HEAD'],
  [MEMO_ROLES.DESK_HEAD]: ['VIEW_MEMOS', 'DESK_HEAD_REVIEW'],
  [MEMO_ROLES.LEO]: ['VIEW_MEMOS', 'LEO_REVIEW'],
};

@Injectable()
export class MemoWorkflowSeed {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async run(): Promise<void> {
    const permissionEntries = Object.entries(MEMO_PERMISSIONS);
    const permissionMap: Record<string, Permission> = {};

    for (const [key, dto] of permissionEntries) {
      let perm = await this.permissionRepo.findOne({ where: { name: dto.name } });
      if (!perm) {
        perm = this.permissionRepo.create(dto);
        perm = await this.permissionRepo.save(perm);
        console.log(`[Seed] Created permission: ${dto.name}`);
      }
      permissionMap[key] = perm;
    }

    for (const [roleName, permKeys] of Object.entries(ROLE_PERMISSIONS)) {
      let role = await this.roleRepo.findOne({
        where: { name: roleName },
        relations: ['permissions'],
      });
      if (!role) {
        role = this.roleRepo.create({
          name: roleName,
          description: roleName === MEMO_ROLES.OFFICER
            ? 'Creates memos and submits to desk head'
            : roleName === MEMO_ROLES.DESK_HEAD
              ? 'Reviews memos and forwards to LEO or returns/rejects'
              : 'Lead Executive Officer; final approval of memos',
        });
        role = await this.roleRepo.save(role);
        console.log(`[Seed] Created role: ${roleName}`);
      }

      const permissions = permKeys.map((k) => permissionMap[k]).filter(Boolean);
      const currentIds = (role.permissions || []).map((p) => p.id);
      const newIds = permissions.map((p) => p.id);
      const sortedCurrent = [...currentIds].sort();
      const sortedNew = [...newIds].sort();
      const same =
        sortedCurrent.length === sortedNew.length &&
        sortedCurrent.every((id, i) => id === sortedNew[i]);

      if (!same) {
        role.permissions = permissions;
        await this.roleRepo.save(role);
        console.log(`[Seed] Assigned ${permissions.length} permissions to role: ${roleName}`);
      }
    }
  }
}
