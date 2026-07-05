/**
 * Nodemailer SMTP Configuration Factory
 * Creates transporter instances from database SMTP config or environment variables
 */

import nodemailer, { Transporter } from 'nodemailer';
import prisma from './database';
import { SMTPEncryption } from '@prisma/client';

export interface SMTPTransportOptions {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  tls?: {
    rejectUnauthorized: boolean;
    ciphers?: string;
  };
}

/**
 * Create a Nodemailer transporter from a raw config object.
 */
export function createTransporter(options: SMTPTransportOptions): Transporter {
  return nodemailer.createTransport({
    host: options.host,
    port: options.port,
    secure: options.secure,
    auth: options.auth,
    tls: options.tls,
    // Disable pooling — Gmail drops persistent pooled connections (ECONNRESET)
    pool: false,
    // Timeouts to prevent hanging
    connectionTimeout: 10000,   // 10 seconds to establish connection
    socketTimeout: 30000,       // 30 seconds for socket activity
    greetingTimeout: 10000,     // 10 seconds for SMTP greeting
  });
}

/**
 * Get a configured SMTP transporter from database settings.
 * Falls back to environment variables if no DB config found.
 */
export async function getTransporter(smtpConfigId?: string): Promise<Transporter> {
  let config = null;

  if (smtpConfigId) {
    config = await prisma.sMTPConfig.findUnique({ where: { id: smtpConfigId } });
  } else {
    config = await prisma.sMTPConfig.findFirst({
      where: { isDefault: true, isActive: true },
    });
  }

  if (config) {
    const secure =
      config.encryption === SMTPEncryption.SSL ||
      config.port === 465;

    return createTransporter({
      host: config.host,
      port: config.port,
      secure,
      auth: {
        user: config.username,
        pass: config.password, // Should be decrypted before passing
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  // Fallback to environment variables
  const port = parseInt(process.env.SMTP_PORT || '587');
  const secure = port === 465;

  return createTransporter({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

/**
 * Test SMTP connection with the provided config
 */
export async function testSMTPConnection(
  options: SMTPTransportOptions
): Promise<boolean> {
  const transporter = createTransporter(options);
  try {
    await transporter.verify();
    return true;
  } catch {
    return false;
  } finally {
    transporter.close();
  }
}

export default { getTransporter, testSMTPConnection };
