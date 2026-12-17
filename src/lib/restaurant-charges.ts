export type Registration = 'unregistered' | 'sscl' | 'vat';

export type ChargeDraft = {
  registration: Registration;
  tin: string;
  vatRegistration: string;
  legalName: string;
  legalAddress: string;
  classification: string;
  pricing: 'exclusive' | 'inclusive';
  vatRate: string;
  ssclTreatment: 'absorb' | 'pass';
  ssclBase: 'service' | 'retail';
  compoundVat: boolean;
  serviceRate: string;
};

export const initialDraft: ChargeDraft = {
  registration: 'unregistered', tin: '', vatRegistration: '', legalName: '', legalAddress: '',
  classification: 'BR01', pricing: 'exclusive', vatRate: '18.00',
  ssclTreatment: 'absorb', ssclBase: 'service', compoundVat: true, serviceRate: '10',
};

export const validTin = (value: string) => /^\d{9}$/.test(value);
export const validClassification = (value: string) => /^[A-Z0-9]{1,15}$/.test(value);
export const sampleDate = '12/07/2026';

export function profileReady(draft: ChargeDraft) {
  return Boolean(validTin(draft.tin) && draft.legalName.trim() && draft.legalAddress.trim() &&
    (draft.registration !== 'vat' || validClassification(draft.classification)));
}

const rate = (value: string) => Math.min(100, Math.max(0, Number(value) || 0)) / 100;

export function calculatePreview(draft: ChargeDraft) {
  const registered = draft.registration !== 'unregistered' && profileReady(draft);
  const vatActive = registered && draft.registration === 'vat';
  const vatRate = vatActive ? rate(draft.vatRate) : 0;
  const subtotal = 200000;
  const menuVat = draft.pricing === 'inclusive' ? Math.round(subtotal * vatRate / (1 + vatRate)) : 0;
  const netMenu = subtotal - menuVat;
  const serviceCharge = Math.round(netMenu * rate(draft.serviceRate));
  const sscl = registered ? Math.round((netMenu + serviceCharge) * (draft.ssclBase === 'service' ? 0.025 : 0.0125)) : 0;
  const passedSscl = draft.ssclTreatment === 'pass' ? sscl : 0;
  const charges = serviceCharge + passedSscl;
  const taxableCharges = draft.compoundVat ? charges : 0;
  const addedVat = Math.round(((draft.pricing === 'exclusive' ? netMenu : 0) + taxableCharges) * vatRate);
  const totalVat = menuVat + addedVat;
  const invoiceNet = netMenu + taxableCharges;
  return {
    subtotal, netMenu, serviceCharge, sscl, passedSscl, menuVat, totalVat, vatActive,
    invoiceNet, invoiceTotal: invoiceNet + totalVat,
    outsideInvoice: charges - taxableCharges,
    payable: subtotal + charges + addedVat,
  };
}

export function sampleSerial(classification: string) {
  return validClassification(classification) ? `26DEC_${classification}_00412` : '—';
}
