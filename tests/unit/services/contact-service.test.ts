import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { ContactService, ContactExistsError } from '../../../src/services/contact-service.js';
import type { CreateContactInput } from '../../../src/services/contact-service.js';

function makeInput(overrides: Partial<CreateContactInput> = {}): CreateContactInput {
  return {
    phone_e164: '+41791112233',
    display_name: 'Alice',
    relationship: 'friend',
    tone_override: null,
    language_override: null,
    ...overrides,
  };
}

describe('ContactService', () => {
  let storage: InMemoryStorageAdapter;
  let service: ContactService;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    service = new ContactService(storage);
  });

  describe('add()', () => {
    it('creates a contact and returns it with an id', () => {
      const contact = service.add(makeInput());
      expect(contact.id).toBeGreaterThan(0);
      expect(contact.display_name).toBe('Alice');
      expect(contact.phone_e164).toBe('+41791112233');
    });

    it('trims whitespace from display_name', () => {
      const contact = service.add(makeInput({ display_name: '  Bob  ' }));
      expect(contact.display_name).toBe('Bob');
    });

    it('throws ContactExistsError when adding a duplicate phone', () => {
      service.add(makeInput());
      expect(() => service.add(makeInput({ display_name: 'Alice2' }))).toThrow(ContactExistsError);
    });

    it('ContactExistsError contains the existing contact', () => {
      const first = service.add(makeInput());
      try {
        service.add(makeInput({ display_name: 'Alice2' }));
        expect.fail('Should have thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ContactExistsError);
        const cee = err as ContactExistsError;
        expect(cee.existing.id).toBe(first.id);
      }
    });

    it('throws on invalid phone number', () => {
      expect(() => service.add(makeInput({ phone_e164: 'not-a-phone' }))).toThrow('Invalid phone number');
    });

    it('throws on empty display_name', () => {
      expect(() => service.add(makeInput({ display_name: '   ' }))).toThrow('display_name cannot be empty');
    });

    it('normalizes phone by stripping spaces before saving', () => {
      const contact = service.add(makeInput({ phone_e164: '+41 79 111 22 33' }));
      expect(contact.phone_e164).toBe('+41791112233');
    });
  });

  describe('findByPhone()', () => {
    it('returns the contact for a known phone', () => {
      service.add(makeInput());
      const found = service.findByPhone('+41791112233');
      expect(found).not.toBeNull();
      expect(found?.display_name).toBe('Alice');
    });

    it('returns null for an unknown phone', () => {
      expect(service.findByPhone('+41799999999')).toBeNull();
    });

    it('strips spaces from the phone before looking up', () => {
      service.add(makeInput());
      const found = service.findByPhone('+41 79 111 22 33');
      expect(found).not.toBeNull();
    });
  });

  describe('findByName()', () => {
    it('finds a contact by exact name', () => {
      service.add(makeInput());
      const results = service.findByName('Alice');
      expect(results).toHaveLength(1);
    });

    it('performs case-insensitive search', () => {
      service.add(makeInput());
      const results = service.findByName('alice');
      expect(results).toHaveLength(1);
      expect(results[0]?.display_name).toBe('Alice');
    });

    it('performs partial name matching', () => {
      service.add(makeInput({ display_name: 'Alice Johnson' }));
      const results = service.findByName('Johnson');
      expect(results).toHaveLength(1);
    });

    it('returns multiple contacts for ambiguous name', () => {
      service.add(makeInput({ phone_e164: '+41791112233', display_name: 'Alice Smith' }));
      service.add(makeInput({ phone_e164: '+41791112244', display_name: 'Alice Jones' }));
      const results = service.findByName('alice');
      expect(results).toHaveLength(2);
    });

    it('returns empty array when no match', () => {
      service.add(makeInput());
      const results = service.findByName('Charlie');
      expect(results).toHaveLength(0);
    });
  });

  describe('update()', () => {
    it('updates the display_name of an existing contact', () => {
      const contact = service.add(makeInput());
      const updated = service.update(contact.id, { display_name: 'Alicia' });
      expect(updated.display_name).toBe('Alicia');
      expect(updated.id).toBe(contact.id);
    });

    it('throws when updating a non-existent contact', () => {
      expect(() => service.update(9999, { display_name: 'Ghost' })).toThrow('Contact not found');
    });

    it('can update relationship', () => {
      const contact = service.add(makeInput());
      const updated = service.update(contact.id, { relationship: 'family' });
      expect(updated.relationship).toBe('family');
    });
  });

  describe('delete()', () => {
    it('removes an existing contact', () => {
      const contact = service.add(makeInput());
      service.delete(contact.id);
      expect(service.findByPhone('+41791112233')).toBeNull();
    });

    it('throws when deleting a non-existent contact', () => {
      expect(() => service.delete(9999)).toThrow('Contact not found');
    });
  });

  describe('list()', () => {
    it('returns all contacts', () => {
      service.add(makeInput({ phone_e164: '+41791112233', display_name: 'Alice' }));
      service.add(makeInput({ phone_e164: '+41791112244', display_name: 'Bob' }));
      const all = service.list();
      expect(all).toHaveLength(2);
    });

    it('returns empty array when no contacts exist', () => {
      expect(service.list()).toHaveLength(0);
    });

    it('returns contacts sorted alphabetically by name', () => {
      service.add(makeInput({ phone_e164: '+41791112244', display_name: 'Charlie' }));
      service.add(makeInput({ phone_e164: '+41791112233', display_name: 'Alice' }));
      const all = service.list();
      expect(all[0]?.display_name).toBe('Alice');
      expect(all[1]?.display_name).toBe('Charlie');
    });
  });
});
