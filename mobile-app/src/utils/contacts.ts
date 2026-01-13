import * as Contacts from 'expo-contacts';
import * as Crypto from 'expo-crypto';

/**
 * Normalize phone number to E.164-like format for consistent hashing
 * Removes all non-digit characters and handles common formats
 */
export function normalizePhoneNumber(phone: string): string {
  // Remove all non-digit characters
  let digits = phone.replace(/\D/g, '');

  // Handle US numbers
  if (digits.length === 10) {
    // Assume US number without country code
    digits = '1' + digits;
  } else if (digits.length === 11 && digits.startsWith('1')) {
    // Already has US country code
  } else if (digits.startsWith('00')) {
    // International format with 00 prefix
    digits = digits.slice(2);
  } else if (digits.startsWith('+')) {
    // Already normalized (but + removed above)
  }

  return digits;
}

/**
 * Hash a phone number using SHA-256
 */
export async function hashPhoneNumber(phone: string): Promise<string> {
  const normalized = normalizePhoneNumber(phone);
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    normalized
  );
  return hash;
}

/**
 * Hash multiple phone numbers
 */
export async function hashPhoneNumbers(phones: string[]): Promise<string[]> {
  const uniqueNormalized = [...new Set(phones.map(normalizePhoneNumber))];
  const hashes = await Promise.all(
    uniqueNormalized.map((phone) =>
      Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, phone)
    )
  );
  return hashes;
}

/**
 * Request contacts permission and get all phone numbers as hashes
 */
export async function getContactPhoneHashes(): Promise<{
  granted: boolean;
  hashes: string[];
  error?: string;
}> {
  try {
    // Request permission
    const { status } = await Contacts.requestPermissionsAsync();

    if (status !== 'granted') {
      return { granted: false, hashes: [], error: 'Permission denied' };
    }

    // Get all contacts with phone numbers
    const { data } = await Contacts.getContactsAsync({
      fields: [Contacts.Fields.PhoneNumbers],
    });

    // Extract all phone numbers
    const allPhoneNumbers: string[] = [];
    for (const contact of data) {
      if (contact.phoneNumbers) {
        for (const phoneEntry of contact.phoneNumbers) {
          if (phoneEntry.number) {
            allPhoneNumbers.push(phoneEntry.number);
          }
        }
      }
    }

    // Hash all phone numbers
    const hashes = await hashPhoneNumbers(allPhoneNumbers);

    return { granted: true, hashes };
  } catch (error) {
    console.error('Error getting contact phone hashes:', error);
    return {
      granted: false,
      hashes: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check if contacts permission is granted
 */
export async function checkContactsPermission(): Promise<boolean> {
  const { status } = await Contacts.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Get the user's own phone number hash (if available)
 * Note: This is typically not available on iOS and may require user input
 */
export async function getUserPhoneHash(userPhone: string): Promise<string | null> {
  if (!userPhone) return null;
  return hashPhoneNumber(userPhone);
}
