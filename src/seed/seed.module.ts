import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Permission } from '../users/entities/permission.entity';
import { Role } from '../users/entities/role.entity';
import { MemoWorkflowSeed } from './memo-workflow.seed';

@Module({
  imports: [TypeOrmModule.forFeature([Permission, Role])],
  providers: [MemoWorkflowSeed],
  exports: [MemoWorkflowSeed],
})
export class SeedModule {}
