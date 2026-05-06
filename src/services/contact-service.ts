import type { StoragePort } from '../lib/storage/port.js';
import type { Contact, CreateContactInput } from '../models/contact.js';
import { validatePhone } from '../models/contact.js';

export { Contact, CreateContactInput };

export class ContactExistsError extends Error {
  readonly existing: Contact;

  constructor(existing: Contact) {
    super(`Contact with phone ${existing.phone_e164} already exists: ${existing.display_name}`);
    this.name = 'ContactExistsError';
    this.existing = existing;
  }
}

export class ContactService {
  private readonly storage: StoragePort;

  constructor(storage: StoragePort) {
    this.storage = storage;
  }

  /**
   * Add a new contact.
   * Validates phone, checks for duplicate (throws ContactExistsError with existing contact),
   * normalizes, and inserts.
   */
  add(input: CreateContactInput): Contact {
    const normalizedPhone = validatePhone(input.phone_e164.replace(/[\s-]/g, ''));
    if (normalizedPhone === null) {
      throw new Error(`Invalid phone number: ${input.phone_e164}`);
    }

    const existing = this.storage.getContactByPhone(normalizedPhone);
    if (existing !== null) {
      throw new ContactExistsError(existing);
    }

    const trimmedName = input.display_name.trim();
    if (trimmedName.length === 0) {
      throw new Error('display_name cannot be empty');
    }

    return this.storage.createContact({
      ...input,
      phone_e164: normalizedPhone,
      display_name: trimmedName,
    });
  }

  /**
   * Find a contact by phone number.
   */
  findByPhone(phone: string): Contact | null {
    const normalized = phone.replace(/[\s-]/g, '');
    return this.storage.getContactByPhone(normalized);
  }

  /**
   * Find contacts by display name (case-insensitive LIKE search).
   * Returns multiple if ambiguous.
   */
  findByName(name: string): Contact[] {
    const all = this.storage.listContacts();
    const lower = name.toLowerCase();
    return all.filter((c) => c.display_name.toLowerCase().includes(lower));
  }

  /**
   * Update a contact by id.
   */
  update(id: number, patch: Partial<CreateContactInput>): Contact {
    const updated = this.storage.updateContact(id, patch);
    if (updated === null) {
      throw new Error(`Contact not found: ${id}`);
    }
    return updated;
  }

  /**
   * Delete a contact by id.
   */
  delete(id: number): void {
    const deleted = this.storage.deleteContact(id);
    if (!deleted) {
      throw new Error(`Contact not found: ${id}`);
    }
  }

  /**
   * List all contacts.
   */
  list(): Contact[] {
    return this.storage.listContacts();
  }
}
