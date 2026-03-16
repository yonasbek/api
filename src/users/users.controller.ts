import { Controller, Get, Post, Body, Param, Query, Delete, Put } from '@nestjs/common';
import { User } from './entities/user.entity';
import { Department } from './entities/department.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Controller('users')
export class UsersController {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Department)
    private departmentRepository: Repository<Department>,
  ) {}

  @Get('byRole')
  async findAllByRole(@Query('roleId') roleId?: string): Promise<User[]> {
    const queryBuilder = this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.role', 'role');

    if (roleId) {
      queryBuilder.where('role.id = :roleId', { roleId });
    }

    return queryBuilder.getMany();
  }

  @Get('')
  async findAll(): Promise<User[]> {
    const queryBuilder = this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.role', 'role');

    return queryBuilder.getMany();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { id },
      relations: ['role', 'department'],
    });
  }

  private static readonly DEPARTMENT_NAMES: Record<string, string> = {
    PFRD: 'PFRD - Pre-Facility & Referral Development',
    ECCD: 'ECCD - Emergency & Critical Care Development',
    HDD: 'HDD - Hospital Development Directorate',
    SRD: 'SRD - Specialty & Rehabilitative Services',
    LEO: 'LEO - Lead Executive Officer',
  };

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateData: Partial<User> & { department?: string },
  ): Promise<User | null> {
    const { department: departmentCode, ...rest } = updateData as Partial<User> & { department?: string };
    const payload: Partial<User> = { ...rest };
    if (departmentCode !== undefined) {
      let dept = await this.departmentRepository.findOne({ where: { code: departmentCode } });
      if (!dept && departmentCode) {
        const name = UsersController.DEPARTMENT_NAMES[departmentCode] ?? departmentCode;
        dept = this.departmentRepository.create({ code: departmentCode, name });
        dept = await this.departmentRepository.save(dept);
      }
      payload.departmentId = dept?.id ?? undefined;
    }
    await this.usersRepository.update(id, payload);
    return this.usersRepository.findOne({
      where: { id },
      relations: ['role', 'department'],
    });
  }

  @Delete(':id')
  async softDelete(@Param('id') id: string): Promise<void> {
    await this.usersRepository.update(id, { isActive: false });
  }
} 