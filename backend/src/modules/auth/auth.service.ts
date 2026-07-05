/**
 * Auth Service
 * Handles user registration, login, and password management
 */

import prisma from '../../shared/config/database';
import { hashPassword, comparePassword } from '../../shared/utils/bcrypt';
import { signToken } from '../../shared/utils/jwt';
import { Role } from '@prisma/client';
import { JwtPayload } from '../../shared/types';

export interface LoginResult {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    avatar: string | null;
  };
}

/**
 * Authenticate a user with email and password.
 */
export async function login(
  email: string,
  password: string
): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user || !user.isActive) {
    throw new Error('Invalid email or password');
  }

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  // Update last login time
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };

  const token = signToken(payload);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
  };
}

/**
 * Create a new user (Admin only).
 */
export async function createUser(data: {
  name: string;
  email: string;
  password: string;
  role: Role;
  phone?: string;
}) {
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  });

  if (existingUser) {
    throw new Error('A user with this email already exists');
  }

  const hashedPassword = await hashPassword(data.password);

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email.toLowerCase(),
      password: hashedPassword,
      role: data.role,
      phone: data.phone,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatar: true,
      phone: true,
      isActive: true,
      createdAt: true,
    },
  });
}

/**
 * Change a user's password.
 */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error('User not found');

  const isValid = await comparePassword(currentPassword, user.password);
  if (!isValid) throw new Error('Current password is incorrect');

  const hashedPassword = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
}

/**
 * Get the current authenticated user profile.
 */
export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatar: true,
      phone: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      _count: {
        select: {
          assignedLeads: true,
          tasks: true,
        },
      },
    },
  });

  if (!user) throw new Error('User not found');
  return user;
}

/**
 * Seed the initial admin user if no users exist.
 */
export async function seedAdminUser(): Promise<void> {
  const userCount = await prisma.user.count();
  if (userCount === 0) {
    const hashedPassword = await hashPassword('Admin@123');
    await prisma.user.create({
      data: {
        name: 'Admin',
        email: 'admin@sociocraft.in',
        password: hashedPassword,
        role: Role.ADMIN,
      },
    });
    console.log('✅ Default admin user created: admin@sociocraft.in / Admin@123');
  }
}

export default { login, createUser, changePassword, getProfile, seedAdminUser };
