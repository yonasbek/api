import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from './entities/department.entity';

const DEPARTMENT_SEED: { code: string; name: string }[] = [
  { code: 'PFRD', name: 'PFRD - Pre-Facility & Referral Development' },
  { code: 'ECCD', name: 'ECCD - Emergency & Critical Care Development' },
  { code: 'HDD', name: 'HDD - Hospital Development Directorate' },
  { code: 'SRD', name: 'SRD - Specialty & Rehabilitative Services' },
  { code: 'LEO', name: 'LEO - Lead Executive Officer' },
];

@Controller('departments')
export class DepartmentsController {
  constructor(
    @InjectRepository(Department)
    private departmentsRepository: Repository<Department>,
  ) {}

  @Get()
  async findAll(): Promise<Department[]> {
    await this.ensureDepartmentSeed();
    return this.departmentsRepository.find({
      relations: ['users'],
    });
  }

  private async ensureDepartmentSeed(): Promise<void> {
    const existing = await this.departmentsRepository.findOne({ where: { code: 'PFRD' } });
    if (existing) return;
    for (const { code, name } of DEPARTMENT_SEED) {
      await this.departmentsRepository.save(
        this.departmentsRepository.create({ code, name }),
      );
    }
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Department | null> {
    return this.departmentsRepository.findOne({
      where: { id },
      relations: ['users'],
    });
  }

  @Post()
  async create(@Body() departmentData: Partial<Department>): Promise<Department> {
    const department = this.departmentsRepository.create(departmentData);
    return this.departmentsRepository.save(department);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() departmentData: Partial<Department>,
  ): Promise<Department | null> {
    await this.departmentsRepository.update(id, departmentData);
    return this.departmentsRepository.findOne({
      where: { id },
      relations: ['users'],
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    await this.departmentsRepository.delete(id);
  }
} 