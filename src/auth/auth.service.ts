import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { Department } from '../users/entities/department.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Department)
    private departmentRepository: Repository<Department>,
    private jwtService: JwtService,
  ) { }

  async register(registerDto: RegisterDto): Promise<{ token: string, fullName: string, email: string, role: string }> {
    const { email, password, fullName, phoneNumber, jobTitle, username, departmentId, department: departmentCode, roleId, supervisorName, comments } = registerDto;
    let resolvedDepartmentId: string | null = departmentId ?? null;
    if (!resolvedDepartmentId && departmentCode) {
      const dept = await this.findOrCreateDepartmentByCode(departmentCode);
      if (dept) resolvedDepartmentId = dept.id;
    }

    // Check if user exists
    const userExists = await this.userRepository.findOne({ where: { email } });
    if (userExists) {
      throw new UnauthorizedException('User already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = this.userRepository.create({
      email,
      password: hashedPassword,
      fullName,
      phoneNumber,
      jobTitle,
      username,
      departmentId: resolvedDepartmentId ?? undefined,
      roleId,
      supervisorName,
      comments,
    });

    await this.userRepository.save(user);

    // Generate JWT token
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return { token, fullName: user.fullName, email: user.email, role: user.jobTitle };
  }

  private static readonly DEPARTMENT_NAMES: Record<string, string> = {
    PFRD: 'PFRD - Pre-Facility & Referral Development',
    ECCD: 'ECCD - Emergency & Critical Care Development',
    HDD: 'HDD - Hospital Development Directorate',
    SRD: 'SRD - Specialty & Rehabilitative Services',
    LEO: 'LEO - Lead Executive Officer',
  };

  private async findOrCreateDepartmentByCode(code: string): Promise<Department | null> {
    let dept = await this.departmentRepository.findOne({ where: { code } });
    if (dept) return dept;
    const name = AuthService.DEPARTMENT_NAMES[code] ?? code;
    dept = this.departmentRepository.create({ code, name });
    return this.departmentRepository.save(dept);
  }

  async login(loginDto: LoginDto): Promise<{ token: string, id: string, fullName: string, email: string, role: any, roleId: string, permissions: string[], phoneNumber: string, jobTitle: string, supervisorName: string, comments: string, isActive: boolean, departmentId: string }> {
    const { email, password } = loginDto;

    // Find user with role and permissions
    const user = await this.userRepository.findOne({ 
      where: { email },
      relations: ['role', 'role.permissions']
    });
    if (!user) {
      throw new BadRequestException('user not found');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Invalid credentials');
    }

    // Generate JWT token
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    // Extract permission names
    const permissions = user.role?.permissions?.map(p => p.name) || [];

    return {
      token,
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role ? { id: user.role.id, name: user.role.name, description: user.role.description } : null,
      roleId: user.roleId,
      permissions,
      phoneNumber: user.phoneNumber,
      jobTitle: user.jobTitle,
      supervisorName: user.supervisorName,
      comments: user.comments,
      isActive: user.isActive,
      departmentId: user.departmentId,
    };
  }
} 