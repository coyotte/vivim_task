import type { WithId } from "mongodb";

export const ACCOUNT_STATUSES = ["active", "inactive", "pending", "archived"] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export type AccountRecord = {
  name: string;
  email: string;
  phone?: string;
  status: AccountStatus;
  companyName?: string;
  notes?: string;
  createdAt: Date;
  updatedAt?: Date;
};

export type AccountDocument = WithId<AccountRecord>;

export type AccountDto = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: AccountStatus;
  companyName?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

export function toAccountDto(document: AccountDocument): AccountDto {
  const dto: AccountDto = {
    id: document._id.toHexString(),
    name: document.name,
    email: document.email,
    status: document.status,
    createdAt: document.createdAt.toISOString()
  };

  if (document.phone !== undefined) {
    dto.phone = document.phone;
  }

  if (document.companyName !== undefined) {
    dto.companyName = document.companyName;
  }

  if (document.notes !== undefined) {
    dto.notes = document.notes;
  }

  if (document.updatedAt !== undefined) {
    dto.updatedAt = document.updatedAt.toISOString();
  }

  return dto;
}
