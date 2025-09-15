export function isValidCoordinate(coord: string): boolean {
  // NMS coordinates are typically in format: 0123:0456:0789:0012
  const pattern = /^[0-9A-Fa-f]{4}:[0-9A-Fa-f]{4}:[0-9A-Fa-f]{4}:[0-9A-Fa-f]{4}$/;
  return pattern.test(coord);
}

export function isValidPrice(price: number): boolean {
  return typeof price === 'number' && price >= 0 && price <= 1000000000; // 1 billion max
}

export function isValidStackSize(stackSize: number): boolean {
  return typeof stackSize === 'number' && stackSize > 0 && stackSize <= 9999;
}

export function isValidEmail(email: string): boolean {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function validateItemName(name: string): string | null {
  if (!name || name.trim().length === 0) {
    return 'Item name is required';
  }

  if (name.length > 100) {
    return 'Item name must be less than 100 characters';
  }

  return null;
}

export function validateSystemName(name: string): string | null {
  if (!name || name.trim().length === 0) {
    return 'System name is required';
  }

  if (name.length > 100) {
    return 'System name must be less than 100 characters';
  }

  return null;
}

export function validateCoordinates(coordinates: string): string | null {
  if (!coordinates || coordinates.trim().length === 0) {
    return 'Coordinates are required';
  }

  if (!isValidCoordinate(coordinates)) {
    return 'Invalid coordinate format. Expected format: 0123:0456:0789:0012';
  }

  return null;
}

export function validatePrice(price: number | string): string | null {
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;

  if (isNaN(numPrice)) {
    return 'Price must be a valid number';
  }

  if (!isValidPrice(numPrice)) {
    return 'Price must be between 0 and 1,000,000,000';
  }

  return null;
}

export function validateStackSize(stackSize: number | string): string | null {
  const numStackSize = typeof stackSize === 'string' ? parseInt(stackSize, 10) : stackSize;

  if (isNaN(numStackSize)) {
    return 'Stack size must be a valid number';
  }

  if (!isValidStackSize(numStackSize)) {
    return 'Stack size must be between 1 and 9,999';
  }

  return null;
}