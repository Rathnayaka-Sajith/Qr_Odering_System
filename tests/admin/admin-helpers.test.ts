import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MENU_CATEGORY,
  inferTypeIcon,
  mapDbMenuToUi,
  mapDbTableToUi,
  mapPrismaTableStatus,
  mapUiTableStatus,
  parseTableNumber,
} from '@/lib/admin-api';
import { nextOrderStatus, orderStatusLabels } from '@/lib/admin-orders';
import { parseMenuCsv } from '@/lib/menu-csv';
import { calculatePreview, initialDraft, validClassification, validTin } from '@/lib/restaurant-charges';

describe('admin-api helpers', () => {
  it('maps Prisma and UI table statuses consistently', () => {
    expect(mapPrismaTableStatus('AVAILABLE')).toBe('available');
    expect(mapPrismaTableStatus('OCCUPIED')).toBe('occupied');
    expect(mapPrismaTableStatus('RESERVED')).toBe('reserved');

    expect(mapUiTableStatus('occupied')).toBe('OCCUPIED');
    expect(mapUiTableStatus('RESERVED')).toBe('RESERVED');
    expect(mapUiTableStatus('inactive')).toBe('INACTIVE');
    expect(mapUiTableStatus(undefined)).toBe('AVAILABLE');
  });

  it('infers table icon types from location labels', () => {
    expect(inferTypeIcon('Outdoor Patio')).toBe('umbrella');
    expect(inferTypeIcon('Cocktail Bar')).toBe('glass');
    expect(inferTypeIcon('VIP Private Room')).toBe('door');
    expect(inferTypeIcon('Main Hall')).toBe('utensils');
  });

  it('parses positive table numbers from names', () => {
    expect(parseTableNumber('Table 12')).toBe(12);
    expect(parseTableNumber('P-04')).toBe(4);
    expect(parseTableNumber('No number')).toBeNull();
    expect(parseTableNumber('Table 0')).toBeNull();
  });

  it('maps DB table and menu records to UI shapes', () => {
    const table = mapDbTableToUi({
      TableID: 'tbl-1',
      TableNumber: 5,
      QRCodeString: 'https://example.com/r1/menu?table=5',
      Status: 'OCCUPIED',
      Seats: 6,
      Shape: 'Round',
      Location: 'Patio',
    });
    expect(table.name).toBe('Table 5');
    expect(table.status).toBe('occupied');
    expect(table.typeIcon).toBe('umbrella');

    const item = mapDbMenuToUi({
      ItemID: 'item-1',
      Name: 'Kottu',
      Description: null,
      Price: '1250.00',
      AvailabilityStatus: 'SOLD_OUT',
      Category: '',
      ImageURL: null,
    });
    expect(item.category).toBe(DEFAULT_MENU_CATEGORY);
    expect(item.price).toBe(1250);
    expect(item.soldOut).toBe(true);
  });
});

describe('admin-orders state machine', () => {
  it('advances active kitchen statuses in sequence and stops at terminal states', () => {
    expect(nextOrderStatus.PLACED).toBe('CONFIRMED');
    expect(nextOrderStatus.CONFIRMED).toBe('PREPARING');
    expect(nextOrderStatus.PREPARING).toBe('PREPARED');
    expect(nextOrderStatus.PREPARED).toBe('SERVED');
    expect(nextOrderStatus.SERVED).toBeUndefined();
    expect(nextOrderStatus.CANCELLED).toBeUndefined();
    expect(Object.keys(orderStatusLabels)).toContain('PREPARING');
  });
});

describe('menu-csv parser', () => {
  it('parses quoted CSV rows and headers', () => {
    const csv = 'Item Name,Price,Category\n"Chicken, Rice",1500,Main Course\nHoppers,250,Breakfast';
    const result = parseMenuCsv(csv);
    expect(result.headers).toEqual(['Item Name', 'Price', 'Category']);
    expect(result.rows).toEqual([
      { 'Item Name': 'Chicken, Rice', Price: '1500', Category: 'Main Course' },
      { 'Item Name': 'Hoppers', Price: '250', Category: 'Breakfast' },
    ]);
  });
});

describe('restaurant-charges calculator', () => {
  it('validates TIN and classification codes', () => {
    expect(validTin('123456789')).toBe(true);
    expect(validTin('12345')).toBe(false);
    expect(validClassification('AB12')).toBe(true);
    expect(validClassification('')).toBe(false);
  });

  it('calculates sample bill totals for unregistered and VAT restaurants', () => {
    const unregistered = calculatePreview({ ...initialDraft, registration: 'unregistered', serviceRate: '10' });
    expect(unregistered.vatActive).toBe(false);
    expect(unregistered.serviceCharge).toBe(20000);
    expect(unregistered.payable).toBe(220000);

    const vatBill = calculatePreview({
      ...initialDraft,
      registration: 'vat',
      tin: '123456789',
      legalName: 'Test Kitchen',
      legalAddress: 'Colombo',
      classification: 'REST1',
      pricing: 'exclusive',
      vatRate: '18',
      serviceRate: '0',
    });
    expect(vatBill.vatActive).toBe(true);
    expect(vatBill.totalVat).toBe(36000);
    expect(vatBill.payable).toBe(236000);
  });
});
