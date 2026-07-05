/**
 * Import Service
 * Handles Excel (.xlsx) and CSV file parsing for lead bulk import
 */

import * as XLSX from 'xlsx';
import fs from 'fs';
import { CreateLeadDto, ImportResult, ImportError } from '../../shared/types';
import prisma from '../../shared/config/database';

// Column header mapping (flexible — handles different header names)
const COLUMN_MAP: Record<string, keyof CreateLeadDto> = {
  'doctor name': 'doctorName',
  'doctor': 'doctorName',
  'name': 'doctorName',
  'dr name': 'doctorName',
  'clinic name': 'clinicName',
  'clinic': 'clinicName',
  'hospital': 'clinicName',
  'hospital name': 'clinicName',
  'specialization': 'specialization',
  'specialty': 'specialization',
  'department': 'specialization',
  'email': 'email',
  'email id': 'email',
  'email address': 'email',
  'phone': 'phone',
  'phone number': 'phone',
  'mobile': 'phone',
  'contact': 'phone',
  'whatsapp': 'whatsapp',
  'whatsapp number': 'whatsapp',
  'city': 'city',
  'state': 'state',
  'website': 'website',
  'website url': 'website',
  'google rating': 'googleRating',
  'rating': 'googleRating',
  'google reviews': 'reviews',
  'reviews': 'reviews',
  'no of reviews': 'reviews',
  'instagram': 'instagram',
  'instagram handle': 'instagram',
  'notes': 'notes',
  'priority': 'priority',
};

/**
 * Parse an Excel or CSV file and extract lead data.
 */
export function parseFile(filePath: string): Record<string, string | number>[] {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const data = XLSX.utils.sheet_to_json<Record<string, string | number>>(
      sheet,
      { defval: '' }
    );

    return data;
  } finally {
    // Clean up uploaded file
    try {
      fs.unlinkSync(filePath);
    } catch { /* ignore cleanup errors */ }
  }
}

/**
 * Normalize column headers and map to CreateLeadDto fields.
 */
function normalizeRow(
  row: Record<string, string | number>
): Partial<CreateLeadDto> {
  const normalized: Partial<CreateLeadDto> = {};

  for (const [key, value] of Object.entries(row)) {
    const normalizedKey = key.toLowerCase().trim();
    const mappedField = COLUMN_MAP[normalizedKey];

    if (mappedField && value !== '' && value !== null && value !== undefined) {
      if (mappedField === 'googleRating' || mappedField === 'reviews') {
        const num = parseFloat(String(value));
        if (!isNaN(num)) {
          (normalized as Record<string, unknown>)[mappedField] = num;
        }
      } else {
        (normalized as Record<string, unknown>)[mappedField] = String(value).trim();
      }
    }
  }

  return normalized;
}

/**
 * Validate a normalized lead row.
 */
function validateRow(
  data: Partial<CreateLeadDto>,
  rowIndex: number
): ImportError[] {
  const errors: ImportError[] = [];

  if (!data.doctorName || data.doctorName.length < 2) {
    errors.push({
      row: rowIndex,
      field: 'doctorName',
      message: 'Doctor name is required (minimum 2 characters)',
    });
  }

  if (!data.email) {
    errors.push({
      row: rowIndex,
      field: 'email',
      message: 'Email address is required',
    });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push({
      row: rowIndex,
      field: 'email',
      message: `Invalid email address: ${data.email}`,
    });
  }

  if (data.googleRating !== undefined) {
    const rating = Number(data.googleRating);
    if (rating < 0 || rating > 5) {
      errors.push({
        row: rowIndex,
        field: 'googleRating',
        message: 'Google rating must be between 0 and 5',
        data: data.googleRating,
      });
    }
  }

  return errors;
}

/**
 * Import leads from a file into the database.
 */
export async function importLeads(
  filePath: string,
  createdById?: string
): Promise<ImportResult> {
  const rows = parseFile(filePath);

  const result: ImportResult = {
    total: rows.length,
    imported: 0,
    duplicates: 0,
    errors: [],
  };

  // Get existing emails for duplicate detection
  const existingEmails = new Set(
    (
      await prisma.lead.findMany({
        select: { email: true },
      })
    ).map((l) => l.email.toLowerCase())
  );

  const toCreate: CreateLeadDto[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const normalized = normalizeRow(row);
    const errors = validateRow(normalized, i + 2); // +2 for 1-indexed + header

    if (errors.length > 0) {
      result.errors.push(...errors);
      continue;
    }

    const leadData = normalized as CreateLeadDto;
    const emailLower = leadData.email.toLowerCase();

    if (existingEmails.has(emailLower)) {
      result.duplicates++;
      continue;
    }

    existingEmails.add(emailLower);
    toCreate.push({
      ...leadData,
      email: emailLower,
    });
  }

  // Batch insert valid leads
  if (toCreate.length > 0) {
    // Insert in chunks of 50
    const chunkSize = 50;
    for (let i = 0; i < toCreate.length; i += chunkSize) {
      const chunk = toCreate.slice(i, i + chunkSize);
      await prisma.$transaction(
        chunk.map((lead) =>
          prisma.lead.create({
            data: {
              ...lead,
              email: lead.email.toLowerCase(),
              tags: lead.tags ? lead.tags : undefined,
              createdById,
            },
          })
        )
      );
    }
    result.imported = toCreate.length;
  }

  return result;
}

export default { parseFile, importLeads };
